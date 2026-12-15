import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { checkProjectStructure, scaffoldProject } from "@zealakit/core/internal";

describe("polyglot architecture boundary checker (zealakit check)", () => {
  it("flags domain->outer and framework SDK leaks across TS, Go, Python, and Rust as warn (error on --strict)", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-bounds-"));
    try {
      // 1. NestJS: allows @nestjs/common in application/, flags in domain/, flags presentation in application/
      const nestDir = path.join(tmp, "nest-app");
      await scaffoldProject(
        { projectName: "nest-app", templateId: "nest", recipeIds: [] },
        nestDir,
      );
      fs.mkdirSync(path.join(nestDir, "src", "domain", "orders"), { recursive: true });
      fs.mkdirSync(path.join(nestDir, "src", "application", "orders"), { recursive: true });
      fs.writeFileSync(
        path.join(nestDir, "src", "application", "orders", "create-order.usecase.ts"),
        'import { Injectable } from "@nestjs/common";\nexport class CreateOrderUseCase {}\n',
      );
      fs.writeFileSync(
        path.join(nestDir, "src", "domain", "orders", "order.entity.ts"),
        'import { Injectable } from "@nestjs/common";\nimport { X } from "../../infrastructure/persistence/x.js";\n',
      );
      const nestReport = checkProjectStructure(nestDir);
      const nestArch = nestReport.diagnostics.filter((d) => d.category === "architecture");
      assert.equal(nestReport.ok, true, "architecture diagnostics default to warn");
      assert.ok(
        nestArch.some(
          (d) => d.code === "ARCH_CORE_IMPORTS_FRAMEWORK_SDK" && d.path?.includes("domain/"),
        ),
      );
      assert.ok(nestArch.some((d) => d.code === "ARCH_DOMAIN_IMPORTS_OUTER"));
      assert.ok(
        !nestArch.some((d) => d.path?.includes("application/")),
        "@nestjs/common allowed in Nest application/",
      );

      const nestStrict = checkProjectStructure(nestDir, { strict: true });
      assert.equal(nestStrict.ok, false);

      // 2. Go: flags internal/domain importing gin-gonic or internal/infrastructure
      const goDir = path.join(tmp, "go-app");
      await scaffoldProject({ projectName: "go-app", templateId: "gin-api", recipeIds: [] }, goDir);
      fs.mkdirSync(path.join(goDir, "internal", "domain", "billing"), { recursive: true });
      fs.writeFileSync(
        path.join(goDir, "internal", "domain", "billing", "invoice.go"),
        'package billing\nimport (\n\t"github.com/gin-gonic/gin"\n)\n',
      );
      const goReport = checkProjectStructure(goDir);
      assert.ok(
        goReport.diagnostics.some(
          (d) => d.category === "architecture" && d.code === "ARCH_CORE_IMPORTS_FRAMEWORK_SDK",
        ),
      );

      // 3. Python: flags src/app/domain importing fastapi
      const pyDir = path.join(tmp, "py-app");
      await scaffoldProject(
        { projectName: "py-app", templateId: "fastapi-api", recipeIds: [] },
        pyDir,
      );
      fs.mkdirSync(path.join(pyDir, "src", "app", "domain", "users"), { recursive: true });
      fs.writeFileSync(
        path.join(pyDir, "src", "app", "domain", "users", "entity.py"),
        "from fastapi import HTTPException\n",
      );
      const pyReport = checkProjectStructure(pyDir);
      assert.ok(
        pyReport.diagnostics.some(
          (d) => d.category === "architecture" && d.code === "ARCH_CORE_IMPORTS_FRAMEWORK_SDK",
        ),
      );

      // 4. Rust: flags src/domain importing axum or crate::infrastructure
      const rsDir = path.join(tmp, "rs-app");
      await scaffoldProject(
        { projectName: "rs-app", templateId: "rust-axum-api", recipeIds: [] },
        rsDir,
      );
      fs.writeFileSync(
        path.join(rsDir, "src", "domain", "mod.rs"),
        "use axum::Router;\nuse crate::infrastructure::MemoryHealthRepository;\n",
      );
      const rsReport = checkProjectStructure(rsDir);
      const rsArch = rsReport.diagnostics.filter((d) => d.category === "architecture");
      assert.ok(rsArch.some((d) => d.code === "ARCH_CORE_IMPORTS_FRAMEWORK_SDK"));
      assert.ok(rsArch.some((d) => d.code === "ARCH_DOMAIN_IMPORTS_OUTER"));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
