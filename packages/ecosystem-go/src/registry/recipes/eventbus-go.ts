import { defineGoRecipe } from "./define.js";

export default defineGoRecipe({
  id: "eventbus-go",
  name: "EventBus (In-Process)",
  hint: "Vendor-agnostic EventBus port + in-process default for modular monolith decoupling",
  category: "protocol",
  supportedScopes: ["server", "infrastructure"],
  exclusive: false,
  promptGroup: "protocols",
});
