import { VersioningType } from "@nestjs/common";
import { NodeAdapter, type NestNodeApplication } from "@nestjs/platform-node";
import { Test, type TestingModule } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/bootstrap/app.module.js";

describe("Health (e2e)", () => {
  let app: NestNodeApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestNodeApplication>(new NodeAdapter());
    app.enableVersioning({ type: VersioningType.URI });
    app.setGlobalPrefix("api");
    await app.init();
  });

  it("GET /api/health returns 200 ok", async () => {
    const response = await request(app.getHttpServer()).get("/api/health").expect(200);

    expect(response.body).toEqual({ status: "ok" });
  });

  afterEach(async () => {
    await app.close();
  });
});
