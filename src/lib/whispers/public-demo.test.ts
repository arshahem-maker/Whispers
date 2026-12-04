import { describe, it, expect } from "vitest";
import { productionDemoOnly } from "./public-demo";

describe("productionDemoOnly", () => {
  it("stays closed in production unless the real-intake flag is set", () => {
    expect(productionDemoOnly("production", undefined)).toBe(true);
    expect(productionDemoOnly("production", "false")).toBe(true);
    expect(productionDemoOnly("production", "")).toBe(true);
  });

  it("opens only in production with the explicit flag", () => {
    expect(productionDemoOnly("production", "true")).toBe(false);
  });

  it("never applies to other modes", () => {
    expect(productionDemoOnly("staging", undefined)).toBe(false);
    expect(productionDemoOnly("development", undefined)).toBe(false);
  });
});
