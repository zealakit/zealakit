---
name: zlk-3d
description: Create the 3D model from approved analyze and plan artifacts. Use an existing 3D plugin, skill, or tool, or suggest Sculta.
---

# 3D Model Entry (`3d`)

Read the approved `docs/product/` facts from `/zlk-analyze` and `/zlk-plan`. Do not write a new product plan in this stage.

Run `zealakit tools check-3d --json` before choosing a modeler.

- If `action` is `use-existing`, create the model with the plugin, skill, or tool already present. Do not recommend or install Sculta.
- If `action` is `suggest-sculta`, stop and suggest `zealakit tools guide sculta`. Never auto-install Sculta, and never copy its source or skill into the project. Use npm package `sculta-3d` 0.6.0 or newer only after the user opts in.
