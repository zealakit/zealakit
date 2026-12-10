# Zealakit Prompt Templates

[English](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/en.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/vi.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/cn.md)

Back to: [README.md](https://github.com/zealakit/zealakit/blob/main/README.md)

Copy and adapt these plain-language prompts when working with your AI coding assistant. Zealakit handles the technical structure and checks behind the scenes while following four guardrails:

1. **No minor grilling:** When your goal and platform match, the agent picks sensible defaults and starts building instead of stalling on trivial questions.
2. **Confirm once only on real conflicts:** If a request clashes with the chosen platform (for example, needing offline desktop file access on a browser-only web app), the agent pauses once with **Option A** (adjust the feature to fit) vs. **Option B** (switch or add the right setup).
3. **Working out of the box:** New apps render a real starting screen with local config and database defaults ready—never a blank page or missing-config crash.
4. **Runtime smoke check before finishing:** Before reporting done, the agent briefly launches the app, API, or CLI to confirm it starts and responds cleanly, then shuts down the temporary process.

---

## 1. Create a New App From Scratch (Web / Full-Stack Monorepo / API Service)

### Format

```text
Use zealakit to create an app for <your goal and key features>. Platform / stack preference (optional): <e.g., web app, web + API monorepo, or API service>. Only pause to confirm once if any requirement conflicts with the chosen platform; otherwise pick sensible defaults without asking minor questions, wire a working starting screen and local config/database defaults out of the box, follow the project's structure rules, and run a quick startup check to confirm the app launches and responds cleanly before finishing.
```

### Example

```text
Use zealakit to create an app for a team todo workspace where members can create, edit, and filter tasks by status or tags, set due dates and priorities, search, and switch between List and Kanban views. Platform / stack preference: full-stack monorepo with a React web app and a lightweight Node API with local SQLite storage. Only pause to confirm once if any requirement conflicts with the chosen platform; otherwise pick sensible defaults without asking minor questions, wire a working starting screen and local config/database defaults out of the box, follow the project's structure rules, and run a quick startup check to confirm both web and API launch and respond cleanly before finishing.
```

---

## 2. Create AI, Data Analytics, or Systems/Desktop Projects (`Python` & `Rust`)

### Python (Document Q&A, AI Agent, Data Analytics, Model Inference)

#### Format

```text
Use zealakit to create a Python project for <document Q&A / autonomous AI agent / data analytics / AI model inference> to handle <your use case>. Only pause to confirm once if any requirement conflicts with the chosen template; otherwise use sensible defaults, keep data loading, core logic, and external model clients cleanly separated, include working local config defaults, and verify with tests and a quick startup check before finishing.
```

#### Example

```text
Use zealakit to create a Python document Q&A project for searching our internal engineering handbook in Markdown and returning answers with source citations. Only pause to confirm once if any requirement conflicts with the chosen template; otherwise use sensible defaults, keep ingestion, retrieval, prompts, and model providers cleanly separated, include working local config defaults, and verify with tests and a quick startup check before finishing.
```

### Rust (File Processing, CLI & Worker, High-Throughput Service, Desktop App)

#### Format

```text
Use zealakit to create a Rust project for <file/media processing / CLI & background worker / backend service / desktop app> to handle <your use case>. Only pause to confirm once if any requirement conflicts with the chosen template; otherwise use sensible defaults, keep core logic separate from command/network/UI layers, and verify with Rust checks, tests, and a quick startup check before finishing.
```

#### Example

```text
Use zealakit to create a Rust CLI and background worker that watches a local export folder, validates CSV and JSON files, and sends batches to a webhook with retries and timeouts. Only pause to confirm once if any requirement conflicts with the chosen template; otherwise use sensible defaults, keep core logic separate from CLI and network adapters, and verify with Rust checks, tests, and a quick startup check before finishing.
```

---

## 3. Add a Feature to an Existing Project

### Format

```text
Inspect the project's Zealakit config and local skill guides first, then add <feature description> to this project. Only pause to confirm once if the feature conflicts with the current platform or stack; otherwise place files according to the existing project structure, run all project checks and tests, and verify the app still launches and works cleanly.
```

### Example

```text
Inspect the project's Zealakit config and local skill guides first, then add recurring task schedules (daily, weekly, monthly) and overdue reminders to this project. Only pause to confirm once if the feature conflicts with the current platform or stack; otherwise place files according to the existing project structure, run all project checks and tests, and verify the app still launches and works cleanly.
```

---

## 4. Extend an Existing Project (Desktop App Shell, Docker, or Optional Infrastructure)

### Format

```text
Inspect the project's Zealakit config first, then extend this project with <a desktop app shell / Docker packaging / Redis / Kafka>. Only pause to confirm once if the addition conflicts with the current setup or adds heavy infrastructure unnecessary for the project's scale; otherwise wire it cleanly behind existing boundaries (reusing existing web UI for desktop without duplicating it) and verify with Zealakit checks and a quick startup check.
```

### Example

```text
Inspect the project's Zealakit config first, then extend this web app with a desktop app shell for macOS and Windows and add Docker packaging for the API. Only pause to confirm once if the addition conflicts with the current setup; otherwise attach the desktop shell while reusing the existing web UI without duplicating code, keep Docker setup out of app source files, and verify with Zealakit checks and a quick startup check.
```

---

## 5. Audit and Clean Up Project Structure

### Format

```text
Audit this repository using Zealakit's structure check and local skill guides. List any misplaced files, oversized modules, unsafe config handling, or unnecessary abstractions, suggest the leanest fix if trade-offs exist, then clean them up and re-verify with checks, tests, and a quick startup check to confirm the app still runs properly.
```

### Example

```text
Audit this repository using Zealakit's structure check and local skill guides. List any misplaced feature files, direct third-party library imports outside shared wrappers, oversized files, or unnecessary abstractions, suggest the leanest fix if trade-offs exist, then clean them up and re-verify with checks, tests, and a quick startup check to confirm the app still runs properly.
```
