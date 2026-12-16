import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { configureCloudflare } from "~/commands/new/edge/cloudflare";
import { logger } from "~/utils/logger";

const project = {
  cwd: tmpdir(),
  name: "example-app",
  projectName: "Example App",
};

const TEMPLATE_DATABASE_ID = "4d6ce88e-5aaf-46e5-88fd-592dab4b6b8d";

// Mirrors cloudflare.config.ts from turbostarter/edge.
const config = `import { bindings, defineConfig, triggers } from "cf/config";

export const D1_DATABASE_ID = "${TEMPLATE_DATABASE_ID}";
export const COMPATIBILITY_DATE = "2025-09-02";

// Keep this production note.
const productionVars = {
  BETTER_AUTH_URL: bindings.text("https://edge.turbostarter.dev"),
  EMAIL_FROM: bindings.text("TurboEdge <noreply@edge.turbostarter.dev>"),
  CONTACT_EMAIL: bindings.text("hello@turbostarter.dev"),
};

const localVars = {
  BETTER_AUTH_URL: bindings.secret(),
  EMAIL_FROM: bindings.secret(),
  CONTACT_EMAIL: bindings.secret(),
  TURNSTILE_SECRET_KEY: bindings.secret(),
};

export default defineConfig(({ mode }) => ({
  worker: {
    name: "edge",
    compatibilityDate: COMPATIBILITY_DATE,
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "src/server.ts",
    workersDev: true,
    domains: ["edge.turbostarter.dev"],
    triggers: [triggers.queue({ name: "edge-jobs-production" })],
    env: {
      ...(mode === "production" ? productionVars : localVars),
      BETTER_AUTH_SECRET: bindings.secret(),
      VITE_PRODUCT_NAME: bindings.text("TurboEdge"),
      VITE_URL: bindings.text("https://edge.turbostarter.dev"),
      VITE_AUTH_PASSWORD: bindings.json(true),
      VITE_AUTH_ANONYMOUS: bindings.json(true),
      VITE_TURNSTILE_SITE_KEY: bindings.text("0x4AAAAAAEYpVLQUopBuGSWy"),
      VITE_CF_WEB_ANALYTICS_TOKEN: bindings.text(
        "69c319992bab46bf86d4a063e1dae7c2",
      ),
      DB: bindings.d1({ name: "edge-production", id: D1_DATABASE_ID }),
      FLAGS: bindings.flagship({
        id: "316a1aeb-9613-4a48-8881-eb2dfc321a5d",
        dev: { remote: true },
      }),
      KV: bindings.kv({ id: "65b4b65801134a9798aba3ea8cc04c1a" }),
      UPLOADS: bindings.r2({ name: "edge" }),
      EMAIL: bindings.sendEmail({
        allowedSenderAddresses: ["noreply@edge.turbostarter.dev"],
      }),
      QUEUE: bindings.queue({ name: "edge-jobs-production" }),
      AI: bindings.ai({ dev: { remote: true } }),
    },
  },
}));
`;

const packageJson = `{
  "scripts": {
    "db:migrate": "cf d1 migrations apply ${TEMPLATE_DATABASE_ID} --dir drizzle",
    "db:setup": "pnpm db:migrate --local && pnpm db:seed"
  }
}
`;

const withProject = async (
  source: string,
  run: (cwd: string) => Promise<void>,
) => {
  const cwd = await fs.mkdtemp(join(tmpdir(), "cloudflare-config-"));
  try {
    await fs.writeFile(join(cwd, "cloudflare.config.ts"), source);
    await fs.writeFile(join(cwd, "package.json"), packageJson);
    await run(cwd);
  } finally {
    await fs.rm(cwd, { recursive: true, force: true });
  }
};

const read = (cwd: string, path: string) =>
  fs.readFile(join(cwd, path), "utf8");

const captureInfo = async (run: () => Promise<boolean>) => {
  const messages: string[] = [];
  const originalInfo = logger.info.bind(logger);
  logger.info = (message) => messages.push(String(message));
  try {
    return { configured: await run(), messages };
  } finally {
    logger.info = originalInfo;
  }
};

void test("configures the Edge cloudflare.config.ts for a new local project", () =>
  withProject(config, async (cwd) => {
    const configured = await configureCloudflare(project, cwd, {
      EMAIL_FROM: "TurboStarter <noreply@example.com>",
      CONTACT_EMAIL: "hello@example.com",
      VITE_PRODUCT_NAME: "Example App",
      VITE_AUTH_PASSWORD: "false",
      VITE_TURNSTILE_SITE_KEY: "0xMY-SITE-KEY",
      GOOGLE_CLIENT_SECRET: "never-written-to-config",
    });
    assert.equal(configured, true);

    const updated = await read(cwd, "cloudflare.config.ts");

    // Untouched structure and comments.
    assert.match(updated, /\/\/ Keep this production note\./);
    assert.match(updated, /compatibilityDate: COMPATIBILITY_DATE/);
    assert.match(updated, /id: D1_DATABASE_ID/);
    assert.match(updated, /BETTER_AUTH_URL: bindings\.secret\(\)/);
    assert.match(updated, /EMAIL_FROM: bindings\.secret\(\)/);
    assert.doesNotMatch(updated, /never-written-to-config/);

    // Worker identity and demo resources replaced.
    assert.match(updated, /name: "example-app",\n\s+compatibilityDate/);
    assert.match(updated, /domains: \[\]/);
    assert.match(updated, /triggers\.queue\(\{ name: "example-app-jobs" \}\)/);
    assert.match(
      updated,
      /QUEUE: bindings\.queue\(\{ name: "example-app-jobs" \}\)/,
    );
    assert.match(
      updated,
      /bindings\.d1\(\{ name: "example-app", id: D1_DATABASE_ID \}\)/,
    );
    assert.match(updated, /UPLOADS: bindings\.r2\(\{ name: "example-app" \}\)/);
    assert.doesNotMatch(updated, /edge\.turbostarter\.dev|edge-production/);
    assert.doesNotMatch(updated, /65b4b65801134a9798aba3ea8cc04c1a/);
    assert.doesNotMatch(updated, /316a1aeb-9613-4a48-8881-eb2dfc321a5d/);

    // Local values and provider answers.
    assert.match(
      updated,
      /BETTER_AUTH_URL: bindings\.text\("http:\/\/localhost:3000"\)/,
    );
    assert.match(
      updated,
      /VITE_URL: bindings\.text\("http:\/\/localhost:3000"\)/,
    );
    assert.match(
      updated,
      /EMAIL_FROM: bindings\.text\("TurboStarter <noreply@example\.com>"\)/,
    );
    assert.match(
      updated,
      /CONTACT_EMAIL: bindings\.text\("hello@example\.com"\)/,
    );
    assert.match(updated, /VITE_PRODUCT_NAME: bindings\.text\("Example App"\)/);
    assert.match(updated, /VITE_AUTH_PASSWORD: bindings\.json\(false\)/);
    assert.match(updated, /VITE_AUTH_ANONYMOUS: bindings\.json\(true\)/);
    assert.match(
      updated,
      /VITE_TURNSTILE_SITE_KEY: bindings\.text\("0xMY-SITE-KEY"\)/,
    );
    assert.match(updated, /VITE_CF_WEB_ANALYTICS_TOKEN: bindings\.text\(""\)/);
    assert.match(updated, /allowedSenderAddresses: \["noreply@example\.com"\]/);

    // The D1 ID moved, and package scripts follow it.
    const databaseId = /D1_DATABASE_ID = "([^"]+)"/.exec(updated)?.[1];
    assert.ok(databaseId);
    assert.notEqual(databaseId, TEMPLATE_DATABASE_ID);
    const scripts = await read(cwd, "package.json");
    assert.ok(
      scripts.includes(`cf d1 migrations apply ${databaseId} --dir drizzle`),
    );
    assert.ok(!scripts.includes(TEMPLATE_DATABASE_ID));
  }));

void test("uses the Turnstile test key when no site key is provided", () =>
  withProject(config, async (cwd) => {
    await configureCloudflare(project, cwd, {
      EMAIL_FROM: "noreply@example.com",
    });
    const updated = await read(cwd, "cloudflare.config.ts");
    assert.match(
      updated,
      /VITE_TURNSTILE_SITE_KEY: bindings\.text\("1x00000000000000000000AA"\)/,
    );
    assert.match(updated, /allowedSenderAddresses: \["noreply@example\.com"\]/);
  }));

void test("logs a changed template shape and leaves the files untouched", () => {
  const changed = config.replace(
    /\s+FLAGS: bindings\.flagship\(\{[\s\S]*?\}\),/,
    "",
  );
  assert.notEqual(changed, config);

  return withProject(changed, async (cwd) => {
    const { configured, messages } = await captureInfo(() =>
      configureCloudflare(project, cwd, { EMAIL_FROM: "noreply@example.com" }),
    );
    assert.equal(configured, false);
    assert.ok(
      messages.some((message) => /expected shape.*FLAGS/.test(message)),
    );
    assert.equal(await read(cwd, "cloudflare.config.ts"), changed);
    assert.equal(await read(cwd, "package.json"), packageJson);
  });
});
