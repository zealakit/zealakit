import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "eventbus-node",
  name: "EventBus (In-Process)",
  hint: "Vendor-agnostic EventBus port + in-process default for modular monolith decoupling",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
  fileTransforms: {
    nest: [
      {
        file: "src/bootstrap/app.module.ts",
        marker: "// zealakit-protocol-imports",
        insert: 'import { MessagingModule } from "./modules/messaging.module.js";',
      },
      {
        file: "src/bootstrap/app.module.ts",
        marker: "// zealakit-protocol-modules",
        insert: "MessagingModule,",
      },
    ],
  },
});
