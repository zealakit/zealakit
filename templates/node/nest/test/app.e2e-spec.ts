import { VersioningType } from "@nestjs/common";
import { NodeAdapter, type NestNodeApplication } from "@nestjs/platform-node";
import { Test, type TestingModule } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/bootstrap/app.module.js";
import { securityHeaders } from "../src/presentation/http/middleware/security-headers.js";

describe("Health (e2e)", () => {
  let app: NestNodeApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestNodeApplication>(new NodeAdapter());
    app.use(securityHeaders());
    app.enableVersioning({ type: VersioningType.URI });
    app.setGlobalPrefix("api");
    await app.init();
  });

  it("GET /api/health returns 200 ok with security headers", async () => {
    const response = await request(app.getHttpServer()).get("/api/health").expect(200);

    expect(response.body).toEqual({ status: "ok" });
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBe("DENY");
    expect(response.headers["referrer-policy"]).toBe("no-referrer");
    expect(response.headers["cross-origin-opener-policy"]).toBe("same-origin");
    expect(response.headers["content-security-policy"]).toContain("default-src 'self'");
    expect(response.headers["x-powered-by"]).toBeUndefined();
    expect(response.headers["server"]).toBeUndefined();
  });

  afterEach(async () => {
    await app.close();
  });
});
