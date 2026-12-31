---
name: zlk-3d
description: Create the 3D model from approved analyze and plan artifacts. Use an existing 3D tool, or suggest Sculta.
---

Read `docs/product/` facts written by `/zlk-analyze` and `/zlk-plan`. Do not write a new product plan in this stage. Run `zealakit tools check-3d --json`. If `action` is `use-existing`, create the model with the plugin, skill, or tool already present. Do not recommend Sculta. If `action` is `suggest-sculta`, stop and suggest `zealakit tools guide sculta`. Never auto-install. Use `sculta-3d` 0.6.0 or newer only after the user opts in.
