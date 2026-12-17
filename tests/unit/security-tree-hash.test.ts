import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  addProgressiveSkill,
  computeCanonicalTreeHash,
  inspectInstalledSkills,
  upgradeInstalledSkills,
} from "@zealakit/core/internal";

describe("canonical SHA-256 tree hash & managed skill integrity", () => {
  it("normalizes LF and CRLF UTF-8 text identically while hashing binary files raw", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-tree-hash-"));
    try {
      const dirA = path.join(tmp, "a");
      const dirB = path.join(tmp, "b");
      fs.mkdirSync(path.join(dirA, "sub"), { recursive: true });
      fs.mkdirSync(path.join(dirB, "sub"), { recursive: true });

      fs.writeFileSync(path.join(dirA, "SKILL.md"), "# Title\nLine 2\n", "utf-8");
      fs.writeFileSync(path.join(dirB, "SKILL.md"), "# Title\r\nLine 2\r\n", "utf-8");

      const bin = Buffer.from([0x00, 0x0d, 0x0a, 0xff]);
      fs.writeFileSync(path.join(dirA, "sub", "data.bin"), bin);
      fs.writeFileSync(path.join(dirB, "sub", "data.bin"), bin);

      const hashA = computeCanonicalTreeHash(dirA);
      const hashB = computeCanonicalTreeHash(dirB);
      assert.equal(hashA.treeHash, hashB.treeHash);
      assert.match(hashA.treeHash, /^sha256:[0-9a-f]{64}$/);
      assert.equal(hashA.fileCount, 2);

      const dirLink = path.join(tmp, "link-to-a");
      fs.symlinkSync(dirA, dirLink);
      const hashLink = computeCanonicalTreeHash(dirLink);
      assert.equal(hashLink.treeHash, hashA.treeHash);
      assert.equal(hashLink.fileCount, 2);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("detects extra nested files dropped inside a .zealakit-skill.json-managed skill folder", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zk-managed-extra-"));
    try {
      addProgressiveSkill(tmp, "design-patterns");

      const before = inspectInstalledSkills(tmp).find((s) => s.id === "design-patterns");
      assert.equal(before?.modifiedByUser, false);

      const nestedDir = path.join(tmp, ".agents", "skills", "design-patterns", "scripts");
      fs.mkdirSync(nestedDir, { recursive: true });
      fs.writeFileSync(path.join(nestedDir, "pwn.sh"), "#!/bin/sh\necho hi\n");

      const after = inspectInstalledSkills(tmp).find((s) => s.id === "design-patterns");
      assert.equal(after?.modifiedByUser, true);

      const upgrade = upgradeInstalledSkills(tmp, { id: "design-patterns", dryRun: true });
      assert.equal(upgrade.items[0]?.status, "skipped-modified");
      assert.ok(
        upgrade.items[0]?.skippedFiles.some((f) => f.endsWith("design-patterns/scripts/pwn.sh")),
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
