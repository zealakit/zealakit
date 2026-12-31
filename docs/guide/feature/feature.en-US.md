# Follow one feature

[English](feature.en-US.md) · [Tiếng Việt](feature.vi-VN.md) · [中文](feature.zh-CN.md) · [Русский](feature.ru-RU.md) · [Español](feature.es-ES.md) · [日本語](feature.ja-JP.md) · [ລາວ](feature.lo-LA.md) · [Français](feature.fr-FR.md) · [Deutsch](feature.de-DE.md) · [Start](../../overview/overview.en-US.md#install)

This walkthrough uses the Contact Desk fixture in `tests/fixtures/product-factory/contact-desk`. The released feature id is `F-EXPORT`. Its label is `Export contacts to CSV`. `F-SYNC` is proposed and stays out of launch copy.

The fixture supplies the brief, `context.json`, expected CSV, quickstart, and launch page. It does not replace the app you still implement. A fresh `vite-react` scaffold does not contain the export button or `contacts.csv`.

Keep this example in a disposable directory. Do not point the commands at a personal demo checkout.

## Prepare the example

Install the CLI as described in [Start](../../overview/overview.en-US.md#install). The Contact Desk fixture lives in the Zealakit repository. Replace `/path/to/zealakit` with that repository path. Then:

```bash
mkdir -p ~/zealakit-contact
cd ~/zealakit-contact
zealakit create contact-desk -t vite-react -y --no-install --no-git
cd contact-desk
mkdir -p docs/product
cp /path/to/zealakit/tests/fixtures/product-factory/contact-desk/context.json docs/product/context.json
```

`context.json` is the feature record. Read `features` and use an id that exists there. This fixture's released id is `F-EXPORT`. Do not invent an id.

You still implement the contact list and CSV export in the app, then build it so `dist/index.html` exists. The guide, launch page, screenshot, and demo are separate outputs. Screenshot and video need a real capture after the UI runs.

## Resolve a recipe

From the generated project:

```bash
zealakit recipe resolve fetch-client --json
```

On `vite-react`, the checked result chooses `axios`. `fetch-client` is an intent, not a recipe id. Preview the recipe before applying it:

```bash
zealakit add axios --dry-run
```

The checked preview adds `src/lib/fetcher/index.ts` and `axios` in `package.json`. It does not install the package.

`relational-storage` on the same `vite-react` project rejects `drizzle-orm` because that recipe does not support client scope. On a `hono` project, `relational-storage` chooses `drizzle-orm` and still lists a manual database step. That pilot is not support for every template.

An unknown intent exits `0` with `chosenId` set to `null`. Read `nextAction` instead of treating exit `0` as a match.

## Review artifacts and resume

Preview the inventory, then write it:

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
```

The dry run prints five entries and writes nothing: `app`, `guide`, `page`, `screenshot`, and `demo`. The write form creates `docs/product/artifacts.json`.

```bash
zealakit review --check-artifacts --feature F-EXPORT
```

Before those files exist, each check is `pending` and the command exits `3`. After outputs exist, record a passing deterministic artifact with `review --record-artifact <id>`. A screenshot or video also needs your `--approve-creative` after you review it. The walkthrough in [Check deliverables](../deliverables/deliverables.en-US.md) covers stale results and missing captures.

Resume from the compact summary:

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

`--summary` and `--feature` are required together. The summary names the next action. It does not rebuild the app or approve creative files.

Next: [work with an AI agent](../agents/agents.en-US.md).
