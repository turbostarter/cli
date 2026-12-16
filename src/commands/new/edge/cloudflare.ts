import { randomBytes, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import { join } from "node:path";
import { Node, Project, SyntaxKind } from "ts-morph";

import { edgeEnv } from "~/commands/new/edge/config";
import { logger } from "~/utils/logger";

import type { NewProject } from "../common";
import type {
  CallExpression,
  Expression,
  ObjectLiteralExpression,
  SourceFile,
} from "ts-morph";

const CONFIG_FILE = "cloudflare.config.ts";
const PACKAGE_FILE = "package.json";

const LOCAL_URL = "http://localhost:3000";
const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";

/** Config text values the CLI may take from the provider answers. */
const textKeys = new Set([
  edgeEnv.productName,
  edgeEnv.contactEmail,
  edgeEnv.emailFrom,
  edgeEnv.turnstile.siteKey,
  edgeEnv.analytics.webAnalyticsToken,
]);

/** Config JSON values the CLI may take from the provider answers. */
const booleanKeys = new Set([edgeEnv.auth.password, edgeEnv.auth.anonymous]);

class ShapeError extends Error {}

const getCallee = (call: CallExpression) => call.getExpression().getText();

const asObject = (node: Node | undefined, label: string) => {
  if (!node || !Node.isObjectLiteralExpression(node)) {
    throw new ShapeError(`${label}: expected an object literal`);
  }
  return node;
};

const getProperty = (object: ObjectLiteralExpression, name: string) => {
  const property = object.getProperty(name);
  if (!property || !Node.isPropertyAssignment(property)) {
    throw new ShapeError(`${name}: missing`);
  }
  return property;
};

const setString = (node: Expression, value: string) => {
  node.replaceWithText(JSON.stringify(value));
};

/**
 * Every `NAME: bindings.<builder>(...)` assignment in the file. A name can
 * appear more than once, for example in both the production and local
 * variable sets.
 */
const findBindings = (file: SourceFile, name: string, builder: string) =>
  file
    .getDescendantsOfKind(SyntaxKind.PropertyAssignment)
    .filter((property) => property.getName() === name)
    .map((property) => property.getInitializer())
    .filter(
      (initializer): initializer is CallExpression =>
        Node.isCallExpression(initializer) &&
        getCallee(initializer) === `bindings.${builder}`,
    );

const requireBindings = (file: SourceFile, name: string, builder: string) => {
  const calls = findBindings(file, name, builder);
  if (calls.length === 0) {
    throw new ShapeError(`${name}: missing bindings.${builder}()`);
  }
  return calls;
};

/** Rewrites the whole call, so a value that wrapped over lines collapses. */
const setTextBinding = (file: SourceFile, name: string, value: string) => {
  for (const call of requireBindings(file, name, "text")) {
    call.replaceWithText(`bindings.text(${JSON.stringify(value)})`);
  }
};

const setJsonBinding = (file: SourceFile, name: string, value: boolean) => {
  for (const call of requireBindings(file, name, "json")) {
    call.replaceWithText(`bindings.json(${String(value)})`);
  }
};

const getBindingOptions = (file: SourceFile, name: string, builder: string) =>
  requireBindings(file, name, builder).map((call) =>
    asObject(call.getArguments()[0], `${name} options`),
  );

/**
 * Sets a string option such as a resource `id`. When the option references a
 * module constant (`id: D1_DATABASE_ID`), the constant is updated instead.
 * Returns the previous value.
 */
const setBindingOption = (
  file: SourceFile,
  name: string,
  builder: string,
  option: string,
  value: string,
) => {
  let previous: string | undefined;
  for (const options of getBindingOptions(file, name, builder)) {
    const initializer = getProperty(options, option).getInitializerOrThrow();

    if (Node.isIdentifier(initializer)) {
      const declaration = file.getVariableDeclaration(initializer.getText());
      const constant = declaration?.getInitializer();
      if (!constant || !Node.isStringLiteral(constant)) {
        throw new ShapeError(`${name}.${option}: expected a string constant`);
      }
      previous = constant.getLiteralValue();
      setString(constant, value);
      continue;
    }

    if (!Node.isStringLiteral(initializer)) {
      throw new ShapeError(`${name}.${option}: expected a string`);
    }
    previous = initializer.getLiteralValue();
    setString(initializer, value);
  }
  return previous;
};

const getWorker = (file: SourceFile) => {
  const worker = file
    .getDescendantsOfKind(SyntaxKind.PropertyAssignment)
    .find(
      (property) =>
        property.getName() === "worker" &&
        Node.isObjectLiteralExpression(property.getInitializer()),
    );
  return asObject(worker?.getInitializer(), "worker");
};

const configureWorker = (worker: ObjectLiteralExpression, name: string) => {
  setString(getProperty(worker, "name").getInitializerOrThrow(), name);

  // Local projects start on workers.dev; the template's domain is the demo's.
  const domains = worker.getProperty("domains");
  if (domains && Node.isPropertyAssignment(domains)) {
    domains.getInitializerOrThrow().replaceWithText("[]");
  }

  const triggers = getProperty(worker, "triggers")
    .getInitializerOrThrow()
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .filter((call) => getCallee(call) === "triggers.queue");
  if (triggers.length === 0) {
    throw new ShapeError("triggers: missing triggers.queue()");
  }
  for (const trigger of triggers) {
    const options = asObject(trigger.getArguments()[0], "triggers.queue");
    setString(
      getProperty(options, "name").getInitializerOrThrow(),
      `${name}-jobs`,
    );
  }
};

const getSenderAddress = (sender: string) =>
  /<([^<>]+)>$/.exec(sender)?.[1] ?? sender;

/**
 * Applies the project name, fresh local resource IDs and the provider answers
 * to the template's config. Returns the previous and new D1 database IDs, since
 * package scripts repeat the ID.
 */
const configureFile = (
  file: SourceFile,
  project: NewProject,
  values: Record<string, string>,
) => {
  configureWorker(getWorker(file), project.name);

  setTextBinding(file, "BETTER_AUTH_URL", LOCAL_URL);
  setTextBinding(file, "VITE_URL", LOCAL_URL);
  setTextBinding(file, edgeEnv.turnstile.siteKey, TURNSTILE_TEST_SITE_KEY);
  setTextBinding(file, edgeEnv.analytics.webAnalyticsToken, "");

  for (const [key, value] of Object.entries(values)) {
    if (textKeys.has(key)) setTextBinding(file, key, value);
    if (booleanKeys.has(key)) setJsonBinding(file, key, value === "true");
  }

  for (const options of getBindingOptions(file, "EMAIL", "sendEmail")) {
    getProperty(options, "allowedSenderAddresses")
      .getInitializerOrThrow()
      .replaceWithText(
        JSON.stringify([getSenderAddress(values[edgeEnv.emailFrom] ?? "")]),
      );
  }

  setBindingOption(file, "DB", "d1", "name", project.name);
  const databaseId = randomUUID();
  const previousDatabaseId = setBindingOption(
    file,
    "DB",
    "d1",
    "id",
    databaseId,
  );
  setBindingOption(file, "KV", "kv", "id", randomBytes(16).toString("hex"));
  setBindingOption(file, "UPLOADS", "r2", "name", project.name);
  setBindingOption(file, "QUEUE", "queue", "name", `${project.name}-jobs`);
  setBindingOption(file, "FLAGS", "flagship", "id", randomUUID());

  return { previousDatabaseId, databaseId };
};

/**
 * `cf d1` commands take the database ID, so package scripts such as
 * `db:migrate` repeat it. Point them at the new local ID.
 */
const replaceDatabaseIdInScripts = async (
  cwd: string,
  previousId: string,
  nextId: string,
) => {
  const path = join(cwd, PACKAGE_FILE);
  const source = await fs.readFile(path, "utf8");
  if (!source.includes(previousId)) return;
  await fs.writeFile(path, source.replaceAll(previousId, nextId));
};

export const configureCloudflare = async (
  project: NewProject,
  cwd: string,
  values: Record<string, string>,
) => {
  const path = join(cwd, CONFIG_FILE);
  const source = await fs.readFile(path, "utf8");

  const file = new Project({
    useInMemoryFileSystem: true,
  }).createSourceFile(CONFIG_FILE, source);

  let databaseIds: ReturnType<typeof configureFile>;
  try {
    databaseIds = configureFile(file, project, values);
  } catch (error) {
    if (!(error instanceof ShapeError)) throw error;
    logger.info(
      `Skipping ${CONFIG_FILE} configuration: template does not match the expected shape (${error.message}). Review this file after setup.`,
    );
    return false;
  }

  if (databaseIds.previousDatabaseId) {
    await replaceDatabaseIdInScripts(
      cwd,
      databaseIds.previousDatabaseId,
      databaseIds.databaseId,
    );
  }

  await fs.writeFile(path, file.getFullText());
  return true;
};
