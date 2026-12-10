import { createApp } from "../src/bootstrap/create-app.js";

describe("Health (e2e)", () => {
  it("GET /health returns 200 ok", async () => {
    const app = createApp();
    const response = await app.request("/health");

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });

  it("GET /health/ with trailing slash returns 200 ok", async () => {
    const app = createApp();
    const response = await app.request("/health/");

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });
});
