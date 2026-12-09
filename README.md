# I Like Graph

**Turn spreadsheets into stories.** A local-first chart & story studio that runs entirely in your browser - no account, no server, no uploads.

Drop in a CSV, TSV or JSON file, design a chart, arrange slides into a story, and share the whole thing as a link.

## Why it exists

Most data-visualisation tools ask you to sign up, upload your data to their servers, and learn a template marketplace. I Like Graph takes the opposite approach:

- **Local-first** - every dataset, project and autosave lives in your browser's IndexedDB. Nothing is ever transmitted.
- **Unauthenticated** - there are no accounts, sessions or identity at all. Open it and work.
- **Instant** - a static site with no backend round-trips. Charts render on canvas, parsing and aggregation are pure functions.
- **Shareable without a server** - the entire project is compressed into the URL hash, so links and embeds work on any static host.

## Features

- Import **CSV / TSV / JSON** by drag & drop, file picker or paste. Automatic type inference and a data preview.
- **9 chart types**: bar, line, area, scatter, pie/donut, histogram, heatmap, treemap and radar.
- Full encoding shelf: X / Y / split-by, aggregation (sum, average, count, median, min, max), sorting, Top-N, filters, log scale, stacking, smoothing and horizontal bars.
- **Story mode**: mix chart slides and text slides, reorder them, and present full-screen with keyboard navigation.
- **Theming**: dark & light modes, four palettes, and per-chart display controls.
- **Export**: PNG, SVG, CSV data and portable `.ilg.json` project files.
- **Share & embed**: serverless share links and iframe snippets.
- **Autosave** into IndexedDB, a project gallery, undo/redo, and a command palette (`Ctrl/⌘ K`).
- Responsive layout with drawers on small screens, keyboard navigation and reduced-motion support.

## Stack

| Layer | Choice |
| --- | --- |
| UI | React 19 + TypeScript (strict) |
| Build | Vite 6 |
| Styling | Tailwind CSS v4 |
| Charts | Apache ECharts |
| State | Zustand |
| Storage | Dexie (IndexedDB) |
| Parsing | PapaParse |
| Validation | Zod |
| Tests | Vitest + happy-dom |

## Architecture

```
src/
  lib/
    parse.ts      CSV/JSON parsing, type inference, row caps
    aggregate.ts  pure transform pipeline: filter -> group -> aggregate -> sort -> limit
    chart.ts      chart data -> ECharts option
    share.ts      URL-hash encoding/decoding (lz-string + Zod validation)
    schema.ts     Zod schemas for every untrusted project payload
    db.ts         IndexedDB persistence (Dexie)
    export.ts     PNG/SVG/CSV/project-file exports
  store/
    useAppStore.ts  editor state, undo/redo history, autosave
  components/       UI: home, editor, panels, story bar, presentation, dialogs
```

The rendering path is a pure pipeline: `rows -> filter -> aggregate -> chart data -> ECharts option`. Every stage is independently unit-tested, and the chart never touches raw rows directly.

## Security & privacy

- **No network for your data.** There is no backend, no telemetry and no analytics. Imported files are parsed in the tab; projects are saved to IndexedDB only.
- **Untrusted input is validated.** Share links and project files pass through Zod schemas with size caps before touching the app.
- **No HTML injection.** No `dangerouslySetInnerHTML`; all labels and story text are rendered as text by React.
- **CSV formula-injection guarding** on every exported cell.
- **Strict production CSP** (no inline scripts, no eval), injected at build time.
- **Import limits**: 25 MB files, 100k rows, 50 MB project files, 2 MB share payloads.
- No secrets exist in the client, because there is nothing to authenticate.

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + DOM smoke tests
npm run build      # typecheck + production build
npm run preview    # serve the production build
```

## Deployment

Pushing to `main` deploys the built site to GitHub Pages via the workflow in `.github/workflows/deploy.yml`.

## License

MIT
