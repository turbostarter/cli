import { randomBytes, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import { join } from "node:path";
import { Node, Project, SyntaxKind } from "ts-morph";

import { edgeEnv } from "~/commands/new/edge/config";
import { logger } from "~/utils/logger";

import type { NewProject } from "../common";
import type { CallExpression, SourceFile } from "ts-morph";

const CONFIG_FILE = "cloudflare.config.ts";
const LOCAL_URL = "http://localhost:3000";
const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";

const textKeys = new Set([
  edgeEnv.productName,
  edgeEnv.contactEmail,
  edgeEnv.emailFrom,
  edgeEnv.turnstile.siteKey,
  edgeEnv.analytics.webAnalyticsToken,
]);
const booleanKeys = new Set([edgeEnv.auth.password, edgeEnv.auth.anonymous]);

class ShapeError extends Error {}

const findCalls = (file: SourceFile, name: string, callee: string) => {
  const calls = file
    .getDescendantsOfKind(SyntaxKind.PropertyAssignment)
    .filter((property) => property.getName() === name)
    .map((property) => property.getInitializer())
    .filter(
      (node): node is CallExpression =>
        Node.isCallExpression(node) &&
        node.getExpression().getText() === callee,
    );
  if (calls.length === 0) throw new ShapeError(`${name}: missing ${callee}()`);
  return calls;
};

const getOption = (call: CallExpression, option: string) => {
  const options = call.getArguments().at(0);
  const property = Node.isObjectLiteralExpression(options)
    ? options.getProperty(option)
    : undefined;
  if (!Node.isPropertyAssignment(property)) {
    throw new ShapeError(
      `${call.getExpression().getText()}: missing ${option}`,
    );
  }
  return property.getInitializerOrThrow();
};

const setBinding = (
  file: SourceFile,
  name: string,
  callee: string,
  argument: string,
) => {
  for (const call of findCalls(file, name, callee)) {
    call.replaceWithText(`${callee}(${argument})`);
  }
};

const setOption = (
  file: SourceFile,
  name: string,
  callee: string,
  option: string,
  value: string,
) => {
  let previous: string | undefined;
  for (const call of findCalls(file, name, callee)) {
    let node = getOption(call, option);
    if (Node.isIdentifier(node)) {
      node =
        file.getVariableDeclaration(node.getText())?.getInitializer() ?? node;
    }
    if (!Node.isStringLiteral(node)) {
      throw new ShapeError(`${name}.${option}: expected a string`);
    }
    previous = node.getLiteralValue();
    node.replaceWithText(JSON.stringify(value));
  }
  return previous;
};

const configureWorker = (file: SourceFile, name: string) => {
  const worker = file
    .getDescendantsOfKind(SyntaxKind.PropertyAssignment)
    .find((property) => property.getName() === "worker")
    ?.getInitializer();
  if (!Node.isObjectLiteralExpression(worker)) {
    throw new ShapeError("worker: expected an object literal");
  }

  const workerName = worker.getProperty("name");
  if (!Node.isPropertyAssignment(workerName)) {
    throw new ShapeError("worker.name: missing");
  }
  workerName.getInitializerOrThrow().replaceWithText(JSON.stringify(name));

  const domains = worker.getProperty("domains");
  if (Node.isPropertyAssignment(domains)) {
    domains.getInitializerOrThrow().replaceWithText("[]");
  }

  const queueTriggers = file
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .filter((call) => call.getExpression().getText() === "triggers.queue");
  if (queueTriggers.length === 0) {
    throw new ShapeError("triggers: missing triggers.queue()");
  }
  for (const trigger of queueTriggers) {
    getOption(trigger, "name").replaceWithText(JSON.stringify(`${name}-jobs`));
  }
};

const configureFile = (
  file: SourceFile,
  project: NewProject,
  values: Record<string, string>,
  databaseId: string,
) => {
  configureWorker(file, project.name);

  const text = (value: string) => JSON.stringify(value);
  setBinding(file, "BETTER_AUTH_URL", "bindings.text", text(LOCAL_URL));
  setBinding(file, "VITE_URL", "bindings.text", text(LOCAL_URL));
  setBinding(
    file,
    edgeEnv.turnstile.siteKey,
    "bindings.text",
    text(TURNSTILE_TEST_SITE_KEY),
  );
  setBinding(file, edgeEnv.analytics.webAnalyticsToken, "bindings.text", '""');

  for (const [key, value] of Object.entries(values)) {
    if (textKeys.has(key)) setBinding(file, key, "bindings.text", text(value));
    if (booleanKeys.has(key)) {
      setBinding(file, key, "bindings.json", String(value === "true"));
    }
  }

  const sender = values[edgeEnv.emailFrom] ?? "";
  const senderAddress = /<([^<>]+)>$/.exec(sender)?.[1] ?? sender;
  for (const call of findCalls(file, "EMAIL", "bindings.sendEmail")) {
    getOption(call, "allowedSenderAddresses").replaceWithText(
      JSON.stringify([senderAddress]),
    );
  }

  setOption(file, "DB", "bindings.d1", "name", project.name);
  setOption(file, "UPLOADS", "bindings.r2", "name", project.name);
  setOption(file, "QUEUE", "bindings.queue", "name", `${project.name}-jobs`);
  setOption(file, "KV", "bindings.kv", "id", randomBytes(16).toString("hex"));
  setOption(file, "FLAGS", "bindings.flagship", "id", randomUUID());
  return setOption(file, "DB", "bindings.d1", "id", databaseId);
};

export const configureCloudflare = async (
  project: NewProject,
  cwd: string,
  values: Record<string, string>,
) => {
  const path = join(cwd, CONFIG_FILE);
  const file = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    CONFIG_FILE,
    await fs.readFile(path, "utf8"),
  );

  const databaseId = randomUUID();
  let previousDatabaseId: string | undefined;
  try {
    previousDatabaseId = configureFile(file, project, values, databaseId);
  } catch (error) {
    if (!(error instanceof ShapeError)) throw error;
    logger.info(
      `Skipping ${CONFIG_FILE} configuration: template does not match the expected shape (${error.message}). Review this file after setup.`,
    );
    return false;
  }

  await fs.writeFile(path, file.getFullText());

  if (previousDatabaseId) {
    const packagePath = join(cwd, "package.json");
    const scripts = await fs.readFile(packagePath, "utf8");
    await fs.writeFile(
      packagePath,
      scripts.replaceAll(previousDatabaseId, databaseId),
    );
  }
  return true;
};
