# Product Factory reference fixture

Contact Desk pins the founder brief, approved context, expected CSV, quickstart and launch page. Scaffold with `vite-react`. The expected CSV uses UTF-8 and CRLF row endings.

Use a normal terminal for browser capture. Run `npm run dev -- --host 127.0.0.1 --port 4175 --strictPort`, open the printed URL and follow the quickstart. Save the real UI capture as `docs/launch/export.png` and a 5–30 second recording of the export as `docs/launch/export.webm`.

Preview the inventory with `zealakit review --init-artifacts F-EXPORT --dry-run` and repeat without `--dry-run` to create it. Run `zealakit review --check-artifacts --feature F-EXPORT --json` to write evidence. Accept passing artifacts with `zealakit review --record-artifact <id>`. Add `--approve-creative` for a screenshot or video after reviewing it.

Run the automated offline replay from the Zealakit checkout after building the CLI.

```sh
node --import tsx scripts/test-product-factory.ts
```

Set `ZEALAKIT_FIXTURE_NODE_MODULES` to an existing Vite React project's compatible dependency directory to include a local build. The runner prints the output directory and evidence status for both variants.
