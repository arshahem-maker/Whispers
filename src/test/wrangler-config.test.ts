import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = path.resolve(__dirname, "../..");

function loadWranglerConfigs() {
  return readdirSync(root)
    .filter((name) => /^wrangler.*\.jsonc$/.test(name))
    .map((name) => {
      const text = readFileSync(path.join(root, name), "utf8");
      const parsed = ts.parseConfigFileTextToJson(name, text);
      if (parsed.error) throw new Error(`${name} is not valid JSONC: ${ts.flattenDiagnosticMessageText(parsed.error.messageText, "\n")}`);
      return { name, config: parsed.config as { triggers?: { crons?: unknown[] } } };
    });
}

describe("wrangler configs", () => {
  const configs = loadWranglerConfigs();

  it("finds the production, preview and demo configs", () => {
    expect(configs.map((c) => c.name)).toEqual(expect.arrayContaining([
      "wrangler.production.jsonc",
      "wrangler.preview.jsonc",
      "wrangler.demo.jsonc",
    ]));
  });

  it("keeps production crons empty, because the Worker has no scheduled handler", () => {
    const production = configs.find((c) => c.name === "wrangler.production.jsonc");
    expect(production?.config.triggers?.crons).toEqual([]);
  });

  it("declares no cron schedule in any wrangler config", () => {
    for (const { name, config } of configs) {
      expect(config.triggers?.crons ?? [], `${name} must not declare cron schedules`).toEqual([]);
    }
  });
});
