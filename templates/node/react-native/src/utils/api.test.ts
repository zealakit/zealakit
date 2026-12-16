import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildApiUrl } from "./api.ts";

describe("buildApiUrl", () => {
  it("joins base URL and endpoint without double slashes", () => {
    assert.equal(buildApiUrl("https://api.example.com/", "health"), "https://api.example.com/health");
    assert.equal(buildApiUrl("", "/health"), "/health");
  });
});
