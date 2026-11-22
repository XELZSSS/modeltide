<div align="center">

# ModelTide

**Lightweight AI model data aggregator** — deployable on Cloudflare

[中文](./README.md) · English

<p>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white" alt="React" /></a>
  <a href="https://vite.dev"><img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" /></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind-4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" /></a>
  <a href="https://pages.cloudflare.com"><img src="https://img.shields.io/badge/Cloudflare-Pages-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Pages" /></a>
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT" />
</p>

</div>

## Features

| Module           | Description                               |
| ---------------- | ----------------------------------------- |
| Model Rankings   | Multi-dimensional rankings and benchmarks |
| Release Tracking | Latest and open-source releases           |
| News Aggregation | Industry news across categories           |
| Model Comparison | Side-by-side model and price comparison   |

## Architecture

- **Frontend**: Vite SPA, static output in `dist`, with the SPA fallback and missing-asset 404s handled by Cloudflare Pages itself
- **API**: `/api/*` runs as Pages Functions (`functions/api/`), cached in KV / memory

### Data sources

**Rankings** — the eight tabs under `/models`, from four upstreams

| Source              | What it contributes                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| Artificial Analysis | intelligence index, output speed, pricing, omniscience accuracy, decision index, coding agents |
| OpenRouter          | usage ranking (tokens moved), model directory and prices, context window                       |
| Hugging Face        | open-source ranking (downloads, likes, licence, task)                                          |
| Cursor              | CursorBench pass rate                                                                          |

**News** — `/news` carries twelve RSS / Atom feeds, three per category, so one unreachable host cannot empty a category

| Category    | Feeds                                               |
| ----------- | --------------------------------------------------- |
| Industry    | TechCrunch, Ars Technica, Google AI                 |
| Open Source | Simon Willison, Hugging Face, InfoQ                 |
| Hardware    | The Next Platform, ServeTheHome, NVIDIA             |
| Research    | Google Research, Google DeepMind, Apple ML Research |

Releases (`/releases`) come from the release data embedded in the Artificial Analysis leaderboard page, so they share its fetch and its cache entry

## Structure

```text
src/client/   Frontend SPA
src/server/   Backend API
src/shared/   Shared code
functions/    Pages Functions entry
build/        Build scripts
```

## Quick Start

Requires Node.js 22.18 or newer

```bash
npm install
npm run dev    # http://localhost:5173
```

## Commands

| Command           | Description                                           |
| ----------------- | ----------------------------------------------------- |
| `npm run dev`     | Dev server                                            |
| `npm run build`   | Types, lint, format, tests, build                     |
| `npm run check`   | Types, lint, format and the consistency rules         |
| `npm run preview` | Serve the built `dist`                                |
| `npm run test`    | Tests (`test:watch` to watch)                         |
| `npm run lint`    | Lint                                                  |
| `npm run format`  | Format                                                |
| `npm run guard`   | Just the consistency rules (the last step of `check`) |
| `npm run clean`   | Remove `dist` and the generated Functions entry       |
| `npm run audit`   | Dependency audit (npmjs registry only)                |

`npm run gen:cache-version` writes the cache and contract version stamps; `dev`, `build` and `test` run it first

## Deployment

On Cloudflare Pages pick Framework `React` or leave it empty, build command `npm run build` (it also generates
`functions/api/[[route]].js`), output directory `dist`; optionally bind a `CACHE` KV namespace for persistent caching

## License

[MIT](./LICENSE)
