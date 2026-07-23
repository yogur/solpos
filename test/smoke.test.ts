import { describe, expect, it } from "vitest";

describe("toolchain smoke test", () => {
  it("runs Vitest on the V8 runtime", () => {
    expect(1 + 1).toBe(2);
  });
});
