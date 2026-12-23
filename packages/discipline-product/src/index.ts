import {
  type DisciplineMetadataInput,
  type DisciplineRegistration,
  registerCheckAnalyzer,
  registerDiscipline,
  registerProgressiveSkill,
} from "@zealakit/core/discipline";

import { BA_SKILL } from "./ba/index.js";
import {
  DEFAULT_PRODUCT_SPEC_DIRS,
  PRODUCT_DOC_TYPES,
  productDocCheckAnalyzer,
} from "./shared/index.js";
import { UXUI_SKILL } from "./uxui/index.js";

export { BA_SKILL } from "./ba/index.js";
export {
  DEFAULT_PRODUCT_SPEC_DIRS,
  PRODUCT_DOC_TYPES,
  type ProductDocStatus,
  type ProductDocType,
  UX_SURFACE_MODES,
  type UxSurfaceMode,
} from "./shared/index.js";
export { UXUI_SKILL } from "./uxui/index.js";

export const PRODUCT_DISCIPLINE_META: DisciplineMetadataInput = {
  id: "product",
  name: "Product Craftsmanship (BA & UX/UI)",
  summary:
    "Non-code product craftsmanship specialists (`ba` and code-oriented `uxui`) with zero management or orchestration skills.",
  skills: [BA_SKILL.id, UXUI_SKILL.id],
  docTypes: [...PRODUCT_DOC_TYPES],
  defaultSpecDirs: [...DEFAULT_PRODUCT_SPEC_DIRS],
};

export function registerProductDiscipline(): void {
  registerDiscipline(PRODUCT_DISCIPLINE_META);
  registerProgressiveSkill(BA_SKILL);
  registerProgressiveSkill(UXUI_SKILL);
  registerCheckAnalyzer(productDocCheckAnalyzer);
}

export const productDiscipline: DisciplineRegistration = {
  id: "product",
  register: registerProductDiscipline,
};
