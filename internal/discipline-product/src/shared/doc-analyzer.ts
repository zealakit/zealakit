import {
  auditProductDocs,
  type CheckAnalyzer,
  type CheckAnalyzerContext,
  type CheckAnalyzerResult,
  getAllCatalogPackages,
} from "@zealakit/core/discipline";

function buildCatalogPrimitiveSet(): Set<string> {
  const valid = new Set<string>();
  for (const pkg of getAllCatalogPackages()) {
    valid.add(pkg.name);
    for (const exp of pkg.exports) {
      if (exp.subpath === "." || exp.subpath === "") continue;
      const suffix = exp.subpath.replace(/^\.\//, "");
      if (suffix.length > 0) {
        valid.add(`${pkg.name}/${suffix}`);
      }
    }
  }
  return valid;
}

export const productDocCheckAnalyzer: CheckAnalyzer = {
  id: "discipline-product-docs",
  discipline: "product",
  run(context: CheckAnalyzerContext): CheckAnalyzerResult {
    return auditProductDocs(context.root, {
      paths: context.docCheck?.paths,
      validPrimitives: buildCatalogPrimitiveSet(),
    });
  },
};
