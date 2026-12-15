# Zealakit Prompt Templates

[English](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.de-DE.md)

Back to: [Overview](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md)

Copy and adapt these plain-language prompts when working with your AI coding assistant. Zealakit handles project structure, conventions, and verification behind the scenes while following six guardrails:

1. **No minor grilling:** When your goal and platform match, the agent picks sensible lightweight defaults (such as Zealakit's built-in accessible UI primitives when no other UI library is specified) and starts building instead of stalling on trivial questions.
2. **Confirm once only on real conflicts:** If a request clashes with the chosen platform (for example, needing offline desktop file access on a browser-only web app), the agent pauses once with **Option A** (adjust the feature to fit) vs. **Option B** (switch or add the right setup).
3. **Quick blueprint approval before creating:** Before creating a new project, the agent shows a brief System Design & Tech Stack summary table for your one-step approval (or changes/questions) before generating files.
4. **Runnable out of the box:** New apps and workspaces are always created in their own dedicated `<project-name>/` folder with a working starter screen and local defaults/data ready to run—never a blank page or missing-config crash.
5. **Structure & static checks before finishing (you run the app):** Before reporting done, the agent audits structure and convention compliance and passes static checks, builds, and unit tests, then gives you the exact command(s) to start and test the app yourself.
6. **Modular monolith over HTTP by default (opt-in protocols/microservices):** Small-to-medium systems default to a single modular monolith over HTTP without premature message brokers or split microservices. Extra protocols (EventBus/Redis Streams, gRPC, WebSocket/SSE, GraphQL) or multi-service splits are strictly opt-in—only when explicitly requested by you or a Solution Architect (SA), or explicitly for learning, research, and experimentation.

---

## 1. Small Demos / Quick Prototypes / Landing Pages

### Format

> Use zealakit to build a fast interactive demo or landing page for <your idea and key screens>. Keep it lightweight with realistic sample data so it opens and works in the browser right away without a backend or database. Pick sensible defaults without asking minor questions, follow project standards, and check structure, run lint/typecheck/build checks, and give me the command to start it.

### Example

> Use zealakit to build an interactive product launch demo and pricing calculator for "PulseNote" (hero section, live note-tagging preview, billing toggle, and FAQ). Keep it frontend-only with realistic sample data so it works immediately in the browser, pick sensible defaults without asking minor questions, follow project standards, and check structure, run lint/typecheck/build checks, and give me the command to start it.

---

## 2. Full Web Applications

### Format

> Use zealakit to build a full web application for <your goal, user flows, and key screens>. Confirm once only if any requirement conflicts with a web app; otherwise pick sensible defaults without minor questions, set up clean navigation, forms, filtering, and local ready-to-run data, follow project standards, and check structure, run lint/typecheck/build checks, and give me the command to start it.

### Example

> Use zealakit to build a web application for a personal finance and budget tracker with multi-page navigation (Overview, Transactions, Budgets, Settings), validated forms, filters, and local persistence. Confirm once only if anything conflicts with a web app; otherwise pick sensible defaults without minor questions, follow project standards, and check structure, run lint/typecheck/build checks, and give me the command to start it.

---

## 3. Single-Repo Hybrid Full-Stack Apps (Next.js / Astro)

### Format

> Use zealakit to build a single-repo full-stack web app (using Next.js or Astro) for <your product, user flows, and data needs> with UI, server routes or actions, and a local database all in one project without splitting into a multi-app workspace. Confirm once only if anything conflicts with a single-repo setup; otherwise pick sensible defaults, wire a working starter screen and local database out of the box, follow project standards, and verify structure, run lint/typecheck/build checks, and give me the command to start it.

### Example

> Use zealakit to build a single-repo Next.js full-stack app for a boutique bookings and client portal with public landing pages, authenticated booking management, server actions, and local SQLite persistence all in one project. Confirm once only on real conflicts; otherwise pick sensible defaults, wire a working starter screen and local database out of the box, follow project standards, and verify structure, run lint/typecheck/build checks, and give me the command to start it.

---

## 4. Large Full-Stack Monorepos

### Format

> Use zealakit to create a full-stack workspace for <your product, user roles, and core workflows> combining a web or mobile frontend, a single modular-monolith backend API over HTTP (<choose lightweight Hono/Go for fast-start APIs, or NestJS for multi-module domains, complex RBAC/workflows, and long-term scaling>), and a local database in a dedicated project folder. Keep the workspace setup lean by default (only adding build caching, extra protocols, or split services if explicitly requested by me/an SA or for learning/experimentation), confirm once only on real conflicts, wire a working starter screen and local database out of the box, follow project standards, and verify structure, run static checks, build, and unit tests, and give me the exact commands to start both web and backend.

### Example

> Use zealakit to create a full-stack workspace for an enterprise operations hub (multi-department RBAC, multi-step approval workflows, audit logs, and scheduled background jobs), powered by a React web app and a structured, modular NestJS backend API with local SQLite/PostgreSQL storage. Create it in its own project folder, keep the workspace lean by default, confirm once only on real conflicts, wire working local defaults out of the box, follow project standards, and verify structure, run static checks, build, and unit tests, and give me the exact commands to start both web and API.

---

## 5. Desktop & Mobile Applications

### Format

> Use zealakit to build a <desktop (Tauri) or mobile (React Native / Lynx)> application for <your goal and local file, OS, or mobile workflows>. For mobile apps without explicit runtime constraints, ask 3–4 short grilling questions first (native SDK depth without Expo Config Plugins, binary size/startup footprint or native host-app embedding, local Xcode/Android Studio vs. Expo CNG build tooling, and OTA update needs) before picking Expo CNG (`react-native`), Bare React Native (with strict rules never to touch `ios/`/`android/` unless scoped and verified), or `lynx`. Keep the interface cleanly separated from local system, native, or background-thread handling, create it in its own project folder, follow project standards, and verify structure, static checks, build, and unit tests before handing off the run command.

### Example

> Use zealakit to build a desktop Markdown and asset organizer where users can pick a local folder on their computer, search notes, preview Markdown, and export bundles. Keep local file access cleanly separated from the UI, create it in its own project folder, pick sensible defaults without minor questions, follow project standards, and verify structure, build, and a live launch test before finishing.

---

## 6. Standalone Backend API Services & Background Workers

### Format

> Use zealakit to create a standalone modular-monolith backend API service over HTTP (and background worker if needed) using <Hono/Go for lightweight high-throughput services, NestJS for multi-module enterprise domains and complex RBAC, or Rust Axum (default) / Actix Web with SQLx or SeaORM for high-throughput systems APIs> for <your domain, endpoints, or scheduled jobs> with clean separation of responsibilities and local config/database defaults ready out of the box. Do not add message brokers, gRPC, GraphQL, WebSocket/SSE, or split microservices unless I or an SA explicitly request them (or I specify this is for learning/experimentation). Follow project standards, verify structure, run static checks, build, and unit tests, and give me the exact command to start the service and verify its health endpoint.

### Example

> Use zealakit to create a standalone NestJS backend API service for an enterprise order and permissions platform (Auth/RBAC, Orders, Billing modules, webhook receiver, scheduled background jobs, health endpoint, request validation, and local SQLite/PostgreSQL storage). Pick sensible defaults without minor questions, follow project standards, verify structure, run static checks, build, and unit tests, and give me the exact command to start the service.

---

## 7. AI, Document Q&A, Agents & Data/Analytics (Python)

### Format

> Use zealakit to create a Python <AI assistant / document Q&A / agent / data analytics> project for <your workflow and inputs/outputs>. Keep data loading, processing or retrieval, and model integration cleanly separated with local config defaults ready to run. Follow project standards and verify structure, tests, and a quick smoke run before finishing.

### Example

> Use zealakit to create a Python document Q&A service for indexing local PDF and Markdown manuals and answering questions with citations. Keep document loading, search/retrieval, and model integration cleanly separated with sensible local defaults, follow project standards, and verify structure, tests, and a quick smoke run before finishing.

---

## 8. CLI Tools & High-Throughput Systems (Rust)

### Format

> Use zealakit to build a Rust <command-line tool / background worker / high-throughput service> for <your core task>. Keep core processing logic cleanly separated from command-line flags, file I/O, or network handling. Follow project standards and verify structure, tests, and a quick command-line smoke run before finishing.

### Example

> Use zealakit to build a Rust command-line log analyzer that reads compressed log files, computes latency percentiles, and outputs JSON or table summaries. Keep core calculation logic cleanly separated from file and command-line handling, follow project standards, and verify structure, tests, and a live smoke run on a sample file before finishing.

---

## 9. Adding Features to Existing Projects

### Format

> Inspect this project's existing setup and guidelines first, then add <describe the new feature or workflow> cleanly within the established boundaries. Avoid placeholder leftovers, run structural checks and tests, and do a quick startup check to confirm everything still launches cleanly before finishing.

### Example

> Inspect this project's existing setup and guidelines first, then add a "Recurring Tasks" feature (repeat schedules, filter chip, and saved persistence) matching the project's established layout and conventions. Avoid leaving placeholder code behind, run structural checks and tests, and do a quick startup check before finishing.

---

## 10. Scaling & Extending Existing Projects

### Format

> Inspect this project's existing setup and guidelines first, then extend it with <e.g., container packaging, a desktop shell, or opt-in infrastructure/protocols requested by the SA or for learning> cleanly without duplicating existing screens or over-complicating small setups. Run structural checks and a quick startup verification before finishing.

### Example

> Inspect this workspace's existing setup and guidelines first, then add container deployment files for the web app and API without changing existing feature behavior or adding unnecessary complexity. Run structural checks and verify everything starts cleanly before finishing.

---

## 11. Auditing, Refactoring & Cleaning Up Growing Repositories

### Format

> Audit this repository against its structure and convention guidelines. Report any misplaced files, oversized files, unsafe handling, or redundant abstractions along with trade-offs, clean up the confirmed issues, and re-verify with structural checks, tests, and a live startup check before finishing.

### Example

> Audit this repository against its structure and convention guidelines. Report any misplaced folders, oversized files, or inconsistent naming with clear trade-offs, refactor confirmed issues cleanly into the right places, and re-verify with structural checks, tests, and a live startup check before finishing.
