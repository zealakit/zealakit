import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "eventbus-python",
  name: "EventBus (In-Process)",
  hint: "Vendor-agnostic EventBus port + in-process default for FastAPI and workers",
  category: "protocol",
  supportedScopes: ["server", "infrastructure"],
  exclusive: false,
  promptGroup: "protocols",
});
