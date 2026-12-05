# CLAUDE.md

Guidance for Claude Code when working in this repository.

Drasil is an offline, cross-platform (Windows, macOS, Linux as equal first-class targets) desktop file manager that renders the filesystem as an interactive radial "world tree" on Canvas 2D: folders are branches, files are leaves. It is a full file manager (open, create folder, rename, move, copy, trash/delete, multi-select, context menu, keyboard), not a read-only visualizer. Electron 44 + electron-vite 6 + Vite 8 + strict TypeScript (~6.0, `verbatimModuleSyntax`), packaged with electron-builder 26. The UI follows the **YBZ Design System** (`~/Documents/Pro/YBZ-Design-System`).

## Rules

- Never run any git command unless the user explicitly asks for it.
- Don't run tests. The user handles all testing.
- Work on `main` directly; never create branches.
- TypeScript only: no `.js`/`.mjs`/`.cjs` files outside `node_modules/`, `out/` and `dist/`. Config files (`eslint.config.ts`, `electron.vite.config.ts`) and `scripts/*.ts` are TypeScript too. Strict mode; use `import type` for type-only imports.
- Markdown files use uppercase names (`TECHNICAL.md`, `USER-GUIDE.md`).
- The **YBZ Design System** is the source of truth for UI: black, white and greys; `#ff3b30` only for errors and destructive actions; no accent colours, gradients, shadows or glows; the system font stack only; outline SVG icons. File categories are told apart by grey **and** shape, never by colour alone.
- Never put an email address anywhere (code, docs, `package.json`).
- Never add GitHub or repository links to the app UI. `README.md` and the website (private repo `DRASIL-Landing`) may link to GitHub.

## Docs

- `docs/NON-TECHNICAL.md` — product vision and UX spec. Read it before designing features.
- `docs/TECHNICAL.md` — stack, engine design, file-operation safety rules and their reasons. Update it when a technical decision is made.
- `docs/PHASES.md` — the 10-phase roadmap; all phases are complete.
- `docs/USER-GUIDE.md`, `docs/PRIVACY.md`, `docs/RELEASING.md` (signing and publishing). The landing page lives in the private repo `DRASIL-Landing`, not here.

## Commands

- `npm install` — `postinstall` runs `install-electron` (fetches the Electron binary). `package.json` `overrides` pin patched `tar` and `minimatch`; `allowScripts` allows only Electron's install script (not `electron-winstaller` or `fsevents`).
- `npm run dev` — electron-vite with hot reload. The renderer dev server uses port `DRASIL_DEV_PORT` (default 5173) with `strictPort`, so a busy port fails instead of moving: `DRASIL_DEV_PORT=5180 npm run dev`.
- `npm run typecheck` — `tsc --noEmit` for `tsconfig.json` (`src/`) and `tsconfig.node.json` (`scripts/`, `eslint.config.ts`, `electron.vite.config.ts`; `erasableSyntaxOnly`).
- `npm run lint` — ESLint flat config `eslint.config.ts` (loaded through `jiti`): core + `typescript-eslint` recommended, Node globals for main/scripts/configs, browser globals for the renderer.
- `npm run format` / `npm run format:check` — Prettier.
- `npm run build` — typecheck, then `electron-vite build` to `out/`. `npm start` previews the build.
- `npm run dist` / `npm run dist:dir` — build, then installers / unpacked app in `dist/` (set `CSC_IDENTITY_AUTO_DISCOVERY=false` for unsigned local builds).
- `npm run icon` — `scripts/make-icon.ts` draws `build/icon.png` (1024×1024).
- `npm run make-test-tree -- <folder> [files=1000000] [perFolder=100]` — fills an empty folder with empty files for performance checks.
- Scripts run with Node's built-in type stripping (`node scripts/x.ts`; `scripts/package.json` sets `"type": "module"`).
- CI: `.github/workflows/ci.yml` and `release.yml`. The repository is `github.com/YassineBenZriouil/DRASIL`, set in `package.json` (`homepage`, `repository`, `bugs`).

## Architecture

- `src/main/` — Electron main process, the only code that touches the filesystem.
    - `index.ts` — window (`contextIsolation`, `sandbox`, no `nodeIntegration`, `webSecurity`, spellcheck off; background `#000000` / `#f5f5f7` from the saved theme so there's no wrong-colour frame), navigation and `window.open` blocked, `lockDown()` (no webviews, all permission requests denied in every session), crash reload / unresponsive dialog, macOS menu.
    - `ipc.ts` — every IPC handler. Each argument is validated; paths must be absolute, at most `MAX_PATH`, contain no NUL, and are `resolve()`d before use (so `/foo/..` can't slip past the drive-root delete guard). `trusted()` accepts only the window's top frame loaded from `file:` (or the dev server origin); anything else is refused.
    - `settings.ts` — `settings.json` in `userData`, sanitized by `sanitizeSettings` (`src/shared/settings.ts`). Writes are atomic (temp file + rename) and serialised through one queue; a damaged file is renamed to `.damaged` and defaults are used.
    - `fs/` — `engine.ts` + `worker.ts` + `list.ts` (directory listing in a worker thread, one level at a time, streamed in batches of 256), `sizes.ts` + `size-worker.ts` (background folder sizes, cached), `search.ts` + `search-worker.ts`, `skip.ts` (virtual filesystems walks never enter), `hidden.ts`, `locations.ts`. Workers load via `?nodeWorker` and are `asarUnpack`ed.
    - `ops/` — `simple.ts` (create, rename, trash, delete), `transfer.ts` (move/copy with conflict prompts, progress, cancel, summary), `common.ts` (friendly errors, unique names, `isSameOrInside`).
    - `watch.ts` (outside-change polling), `network.ts` (network block), `updates.ts` (ask-first updates via electron-updater), `log.ts` (local log only), `about.ts` (fixed URL allowlist, unused by the UI: no GitHub links in the app), `menu.ts` (validated native context menu).
- `src/preload/index.ts` — exposes `window.drasil` (typed as `DrasilApi` in `src/shared/fs-types.ts`), the renderer's only route to the disk.
- `src/shared/` — `fs-types.ts` (node states, events, API), `settings.ts` (defaults + sanitizer), `names.ts` (file-name rules, checked in both processes), `paths.ts` (path helpers without `node:path`).
- `src/renderer/` — sandboxed UI, plain TypeScript + HTML/CSS (no framework).
    - `model.ts`, `layout.ts`, `view.ts` — tree model, radial layout, Canvas 2D renderer with culling and level of detail.
    - `main.ts` — app wiring, history, path bar, inspector, legend, idle stage, and the `Keymap` command list (see `keys.ts`).
    - `ops.ts`, `search.ts`, `filter.ts`, `filterpanel.ts`, `listview.ts` (accessible list view), `settingsui.ts`, `welcome.ts` (onboarding), `dialog.ts` (one queued modal `<dialog>`).
    - `theme.ts`, `icons.ts` (outline SVG icons), `glyphs.ts` (category and folder-state shapes), `controls.ts` (YBZ select and segmented control), `filetypes.ts`.
    - `style.css` imports `style/ybz-tokens.css` then `style/drasil-tokens.css`.
- `electron-builder.yml` — targets (NSIS per-user, dmg + zip, AppImage/deb/rpm), draft GitHub releases, and Electron fuses: `runAsNode`, `NODE_OPTIONS` and `--inspect` disabled, `onlyLoadAppFromAsar`, `resetAdHocDarwinSignature`.

### Invariants

- Keyboard shortcuts live only in the `Keymap` command list in `src/renderer/main.ts`. Anything shown on the canvas must also reach the list view and screen readers.
- On-screen code uses `TreeNode.shown` (children after filters and sorting); `children` is the full name-sorted data. Search and filter messages must never claim more coverage than was actually checked.
- File operations keep the safety rules in `docs/TECHNICAL.md` ("File operations"): never overwrite (copy with `COPYFILE_EXCL`; "replace" sends the existing item to the Trash first and refuses when that item contains the source), delete a cross-drive move's source only after a full copy, and re-read affected folders afterwards.
- Listing is one level at a time in a worker. Don't add recursive walks that follow links. Validate every IPC argument in `src/main/ipc.ts` and keep every handler behind `trusted()`.
- The network block (`blockNetwork` in `src/main/network.ts`) must stay: only local protocols and the dev server load; the only allowed traffic is the user-started update check to GitHub hosts. Unparseable URLs are blocked.
- The renderer CSP is the `<meta http-equiv="Content-Security-Policy">` in `src/renderer/index.html` (there is no CSP header in the main process). It allows one inline script, the pre-paint theme script, by its `sha256`; any edit to that script (even whitespace) needs the hash recomputed. Don't loosen the CSP or the navigation blocking.
- Don't switch outside-change detection to `fs.watch` (`src/main/watch.ts` explains why: Windows handle locks, network drives, vanished drives). It polls folder modification times.
- A page reload or window close (`forgetPage` in `ipc.ts`) cancels that page's listings, searches and polls; its transfers keep running but answer pending conflicts with skip and send nothing more to the page.

## UI

- **Tokens.** `src/renderer/style/ybz-tokens.css` is a verbatim copy of `YBZ-Design-System/dist/css/tokens.css`: never edit it (re-copy to update); it's in `.prettierignore`. Everything Drasil adds is a `--drasil-*` token in `src/renderer/style/drasil-tokens.css`, mapped onto YBZ roles where one exists; it is the only renderer file allowed literal colours. Changes must keep WCAG AA contrast (3:1 non-text) in both themes. The canvas and the React Bits effects read tokens with `token()` and re-read them via `onThemeChange()`.
- **Theme.** `settings.theme` (`system | dark | light`, saved by the main process) is the source of truth. `theme.ts` `setTheme()` toggles the YBZ `light` class on `<html>` and mirrors the choice to `localStorage.theme` (`dark | light | auto`), which the inline pre-paint script in `index.html` reads so the first frame is right. The main process also sets `nativeTheme.themeSource` and the window background.
- **Categories.** Folders are always circles; files never are. `CATEGORY_GLYPH` in `glyphs.ts` pairs each category with a shape and a grey ink (`--drasil-ink-1..4` via `--drasil-cat-*`): document filled square, image filled diamond, video filled triangle, audio outline triangle, archive outline square, code outline diamond, app filled plus, other leaf. Folder states have their own glyphs (dashed ring = not scanned, turning arc = loading, half filled = partial, ring with X = no access / unavailable, triangle = error). The legend, filters, list view and inspector draw the same glyphs as the canvas.
- **Marks.** Selection is one solid ring (thicker on the primary item), hover a thin muted ring, search match two thin rings, highlight (largest / oldest) one dashed ring; marked and selected labels are semibold. They differ by shape and weight, not colour.
- **Motion.** `settings.motion` (`system | full | reduced`) combined with `prefers-reduced-motion` sets `view.reducedMotion` and `body[data-motion]`.

### React Bits exceptions

Two React Bits backgrounds, ported to plain TypeScript on Canvas 2D (no React, OGL or GSAP), are the only deliberate exceptions to the restrained YBZ motion. Colours come from `--drasil-effect-*` greys.

- **Threads** (`src/renderer/reactbits/Threads/threads.ts`) — hero of the first-launch welcome dialog (`welcome.ts`). Runs only while that dialog is open and visible; destroyed when it closes. Static single frame under reduced motion.
- **Dot Grid** (`src/renderer/reactbits/DotGrid/dotgrid.ts`) — fills the idle stage ("Choose a location") via `setIdle()` in `main.ts`. Destroyed as soon as a tree is shown, so it never runs with the tree on screen; draws only when something changes; static grid (no push, no shockwave) under reduced motion.

## Hard requirements from the spec (easy to violate)

- **Lazy, incremental scanning.** Never block on a full scan; show the first view ASAP and keep the UI interactive while discovery and folder-size calculation run in the background.
- **Distinct node states, modeled explicitly:** unscanned vs. empty vs. partially scanned vs. fully scanned, plus inaccessible (permission denied), unavailable (drive gone), loading, operation-in-progress, error. Collapsed ≠ empty; filtered-out ≠ deleted. Folder sizes are marked complete / estimate / incomplete.
- **Level-of-detail rendering.** Don't draw every item; cluster dense regions and reveal detail as the user zooms or expands. Don't shrink labels to unreadability.
- **The filesystem is the source of truth.** The view updates only after the OS confirms an operation; after interruptions, re-check the real filesystem. Cache is allowed but must be clearable and never presented as guaranteed current.
- **Safe file operations.** Never silently overwrite (prompt on name conflicts); default delete goes to Trash/Recycle Bin, permanent delete is separate and confirmed; block moving a directory into itself or a descendant; report partial failures honestly; offer cancellation for large operations where safe.
- **Search** says when results are incomplete (unscanned or inaccessible locations) and shows parent paths to disambiguate.
- **Privacy:** no telemetry, analytics, accounts, network calls or uploading of paths/metadata. No admin/root needed for normal use.
- **Accessibility:** keyboard access to every important operation, visible focus, a non-canvas browsing alternative (the list view), never colour alone for state, an option to reduce/disable animation, HiDPI/scaling support (`uiScale` zoom).
- **Platform differences** (paths, permissions, symlinks/aliases, trash behaviour, drives) are surfaced to the user, not papered over.

## Conventions

- Prettier (`.prettierrc`): 4-space indent, single quotes, semicolons, ES5 trailing commas, 80-column width. `.prettierignore` skips `out/`, `dist/`, `node_modules/`, `package-lock.json` and `ybz-tokens.css`.
- Imports are extensionless; `import type` for types (`verbatimModuleSyntax`); `noUncheckedIndexedAccess` is on.
- Comments explain why, in plain language; keep the existing short header comments on each module.
