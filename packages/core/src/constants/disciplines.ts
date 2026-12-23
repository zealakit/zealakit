export const DISCIPLINES = ["product"] as const;
export type DisciplineId = (typeof DISCIPLINES)[number];

export const DISCIPLINE_LABELS: Record<DisciplineId, string> = {
  product: "Product Craftsmanship (BA & UX/UI)",
};
