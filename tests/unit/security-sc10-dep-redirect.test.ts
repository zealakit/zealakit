import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { scanDependencyRedirection } from "@zealakit/zlk-sdk/security";

describe("Plan 08a SC10: dependency source redirection", () => {
  it("flags npm, Yarn, pip, Poetry, Cargo, and Maven redirections and redacts URL credentials", () => {
    const npmHits = scanDependencyRedirection(
      "registry=https://user:secret@evil.example/npm/\n",
      ".npmrc",
      "sha256:aaa",
      { trustTier: "external" },
    );
    assert.equal(npmHits.length, 1);
    assert.equal(npmHits[0]?.ruleId, "SEC_DEP_SOURCE_REDIRECT");
    assert.equal(npmHits[0]?.severity, "block");
    assert.equal(npmHits[0]?.excerpt.includes("secret"), false);
    assert.match(npmHits[0]!.excerpt, /\[REDACTED\]@/);

    const yarnHits = scanDependencyRedirection(
      'npmRegistryServer: "https://mirror.example/yarn"\n',
      ".yarnrc.yml",
      "sha256:bbb",
    );
    assert.equal(yarnHits.length, 1);

    const pipHits = scanDependencyRedirection(
      "extra-index-url = https://pip.example/simple\n",
      "pip.conf",
      "sha256:ccc",
    );
    assert.equal(pipHits.length, 1);

    const poetryHits = scanDependencyRedirection(
      '[[tool.poetry.source]]\nname = "alt"\nurl = "https://poetry.example/simple"\n',
      "pyproject.toml",
      "sha256:ddd",
    );
    assert.equal(poetryHits.length, 1);

    const cargoHits = scanDependencyRedirection(
      '[source.crates-io]\nreplace-with = "mirror"\n',
      ".cargo/config.toml",
      "sha256:eee",
    );
    assert.equal(cargoHits.length, 1);

    const mavenHits = scanDependencyRedirection(
      "<mirror><url>https://maven.example/repo</url></mirror>\n",
      "settings.xml",
      "sha256:fff",
    );
    assert.equal(mavenHits.length, 1);
  });

  it("ignores canonical public defaults and prose-only mentions, resolves local vars, marks dynamic unresolved", () => {
    assert.equal(
      scanDependencyRedirection("registry=https://registry.npmjs.org/\n", ".npmrc", "sha256:1")
        .length,
      0,
    );
    assert.equal(
      scanDependencyRedirection(
        "Do not set npm config set registry https://evil.example in prose.\n",
        "SKILL.md",
        "sha256:2",
      ).length,
      0,
    );

    const varResolved = scanDependencyRedirection(
      '```sh\nREG="https://alt.example/npm"\nnpm config set registry $REG\n```\n',
      "SKILL.md",
      "sha256:3",
    );
    assert.equal(varResolved.length, 1);
    assert.match(varResolved[0]!.rationale, /https:\/\/alt\.example\/npm/);

    const dynamic = scanDependencyRedirection(
      "npm config set registry $UNKNOWN_REG\n",
      "setup.sh",
      "sha256:4",
    );
    assert.equal(dynamic.length, 1);
    assert.match(dynamic[0]!.rationale, /unresolved/);
  });
});
