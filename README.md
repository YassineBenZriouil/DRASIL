<div align="center">

<img src="docs/media/icon.png" alt="Drasil icon" width="112" height="112" />

# Drasil

**See the shape of your files, then manage them right there.**

A private, offline file manager for Windows, macOS and Linux that shows your folders as an interactive radial tree: folders are branches, files are leaves.

**[Website](https://ybz-drasil.vercel.app)**

<p>
  <img alt="Electron 44" src="https://img.shields.io/badge/Electron-44-111111?style=flat-square" />
  <img alt="TypeScript, strict" src="https://img.shields.io/badge/TypeScript-strict-111111?style=flat-square" />
  <img alt="electron-vite and electron-builder" src="https://img.shields.io/badge/build-electron--vite_·_electron--builder-111111?style=flat-square" />
  <img alt="Canvas 2D" src="https://img.shields.io/badge/render-Canvas_2D-111111?style=flat-square" />
  <img alt="Windows, macOS and Linux" src="https://img.shields.io/badge/platforms-Windows_·_macOS_·_Linux-111111?style=flat-square" />
  <img alt="No telemetry, works offline" src="https://img.shields.io/badge/telemetry-none_·_works_offline-111111?style=flat-square" />
  <img alt="Dark and light" src="https://img.shields.io/badge/dark_%26_light-themes-111111?style=flat-square" />
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-1d1d1f?style=flat-square" />
</p>

<p>
  <a href="#highlights">Highlights</a> ·
  <a href="#features">Features</a> ·
  <a href="#see-it-in-action">See it in action</a> ·
  <a href="#privacy-and-safety">Privacy and safety</a> ·
  <a href="#download">Download</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#documentation">Documentation</a>
</p>

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/tree-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/media/tree-light.png" />
  <img src="docs/media/tree-dark.png" alt="Drasil showing a home folder as a radial tree: Applications, Archive, Desktop, Documents, Downloads, Movies, Music, Photos and Projects branch out from the centre with their files as small grey shapes, and the details panel on the right gives the folder's size of 43.1 GB" width="100%" />
</picture>

</div>

<br />

Drasil is a desktop file manager built around one picture: the folder you open sits in the middle and everything inside it grows outward as a tree you can pan and zoom. Big and deeply nested folders stand out at a glance, crowded folders gather into a band until you zoom in, and a million files stay smooth. It is a real file manager too: open, rename, create, move, copy and delete, right in the tree. There is no account, no telemetry and no network use; your file names never leave your computer. The interface is black, white and grey, follows the YBZ Design System, and comes in a dark and a light theme.

<br />

## Highlights

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>See the whole shape</h3>
      Your files grow outward from the centre as a tree you can pan and zoom. Folder state is shown by shape, file type by a grey glyph, so nothing depends on colour alone.
    </td>
    <td width="50%" valign="top">
      <h3>A real file manager</h3>
      Open, rename, create, move by drag and drop, copy, cut and paste, and send to the Trash, for one item or many, all without leaving the tree.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>Find anything</h3>
      Search streams results as it goes, closest folders first, and always says how much it actually searched. Filter by type, size or date and highlight what takes up space.
    </td>
    <td valign="top">
      <h3>Careful with your data</h3>
      Nothing is overwritten without asking. "Replace" sends the old item to the Trash first, and a move between drives deletes the original only after a complete copy.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>Built for everyone</h3>
      Every action works from the keyboard and every shortcut can be changed. A list view works with screen readers. Interface size goes from 75% to 200%, and motion can be reduced.
    </td>
    <td valign="top">
      <h3>Private by design</h3>
      No account, no telemetry, no internet needed. The app blocks any network request it didn't expect; the only traffic is an update check you start yourself.
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <h3>Calm in dark and light</h3>
      Built on the YBZ Design System: pure black and white, Apple-HIG spacing and the system typeface, with red kept for errors and destructive actions. The welcome dialog opens on a field of drifting threads and the empty stage is a quiet grid of dots that leans toward the pointer. Choose dark, light, or follow your system.
    </td>
  </tr>
</table>

<br />

## Features

### The tree

- **Radial layout:** the location you opened sits in the middle, its folders branch outward and files are leaves. Double-click a folder (or use **Show as root**) to make it the centre.
- **Shapes for state:** dashed ring = not opened yet, spinning arc = being read, filled = open, filled with an outer ring = closed with contents, plain ring = empty, half filled = partly read, ring with a cross = no access, triangle = error. Dashed branches are links; faded items are hidden files.
- **Grey glyphs for file types:** images, video, audio, documents, archives, code and programs each get their own shape, shown again in the **Legend** in the footer.
- **Level of detail:** when a folder has too many items for the current zoom they appear as one band saying "N items · zoom in". Names show when there's room and are never shrunk to an unreadable size.
- **Lazy reading:** only the place you pick is read, one level at a time, in the background. Folder sizes are calculated in a worker, visible folders first, and say "at least …" until they're final.
- **Details panel** (<kbd>I</kbd>) with location, type, size, date and state, plus Open, Show in Finder / Explorer, Center in tree, Copy path, Rename and Move to Trash.

### Getting around

- **Back, Forward and Up** in the toolbar or with <kbd>Alt</kbd>+<kbd>←</kbd> / <kbd>→</kbd> / <kbd>↑</kbd>; the mouse's back and forward buttons work too.
- **Path bar** under the toolbar: click any part of it to go there.
- **Overview** (<kbd>Home</kbd>) fits the whole tree, **Locate** (<kbd>C</kbd>) glides to the selection, <kbd>+</kbd> / <kbd>−</kbd> zoom.
- **Locations** in the toolbar switch between standard folders and drives. Drives that are plugged in or removed are noticed within a few seconds.
- **Arrow keys** walk the tree: <kbd>↑</kbd> to the parent, <kbd>↓</kbd> into a folder, <kbd>←</kbd> and <kbd>→</kbd> to the neighbours.

### Managing files

- **Open** with a double-click or <kbd>Enter</kbd>; **new folder** with <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>N</kbd>; **rename** with <kbd>F2</kbd>.
- **Move** by dragging onto a folder or with cut and paste; **copy** by holding <kbd>Ctrl</kbd> (<kbd>Option</kbd> on Mac) while dragging, or copy and paste.
- **Select several** with <kbd>Ctrl</kbd>+click (<kbd>⌘</kbd>+click on Mac).
- **Delete** moves items to the Trash / Recycle Bin; **delete permanently** is separate and asks first.
- **Name conflicts** always ask: Keep both, Merge folders, Replace, Skip or Cancel everything.
- **Progress and cancel** for large operations, and a result that says exactly what was done, skipped or left over.
- **Outside changes** made by other programs show up within a few seconds; <kbd>F5</kbd> refreshes at any time.

### Search, filters and discovery

- **Search** (<kbd>Ctrl</kbd>+<kbd>F</kbd>): matches appear as they're found, closest folders first, each with the folder it's in. Click a result to open the way to it in the tree. It says how many folders it checked and whether any couldn't be read, and stops at 1,000 matches.
- **Filters** (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>): show only some file types, files above a size or from a time range, folders only, or hide hidden items. Folders always stay so the tree keeps its shape, and the footer says how many items are hidden.
- **Sort** by name, size or date, and **highlight** the largest folders, largest files or oldest files.

### Accessibility and settings

- **List view** (<kbd>L</kbd>) beside the tree, or list only: a standard tree list for Narrator, NVDA, JAWS, VoiceOver and Orca, kept in sync with the canvas.
- **Keyboard first:** every important action has a shortcut, <kbd>F1</kbd> lists them all, and each can be changed in Settings › Keyboard shortcuts.
- **Settings:** theme (dark, light, auto), animation (full, reduced, auto), interface size (75–200%), layout (tree, tree + list, list), details panel, hidden items, where Drasil opens, excluded locations, cache and updates.
- **Both themes** are checked for WCAG AA contrast, and focus is always visible.

<details>
<summary><b>Keyboard shortcuts</b></summary>

<br />

Ctrl means Cmd on macOS.

| Action                         | Keys                                                         |
| ------------------------------ | ------------------------------------------------------------ |
| Back / Forward / Parent folder | <kbd>Alt</kbd> + <kbd>←</kbd> / <kbd>→</kbd> / <kbd>↑</kbd>  |
| See the whole tree             | <kbd>Home</kbd>                                              |
| Center on the selection        | <kbd>C</kbd>                                                 |
| Move around the tree           | <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>          |
| Show or hide the list view     | <kbd>L</kbd>                                                 |
| Show or hide details           | <kbd>I</kbd>                                                 |
| Search                         | <kbd>Ctrl</kbd> + <kbd>F</kbd>                               |
| Filters and sorting            | <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>F</kbd>            |
| Rename                         | <kbd>F2</kbd>                                                |
| Copy / Cut / Paste             | <kbd>Ctrl</kbd> + <kbd>C</kbd> / <kbd>X</kbd> / <kbd>V</kbd> |
| Move to Trash                  | <kbd>Delete</kbd> (Mac: <kbd>⌘</kbd> + <kbd>⌫</kbd>)         |
| Refresh                        | <kbd>F5</kbd>                                                |
| Settings                       | <kbd>Ctrl</kbd> + <kbd>,</kbd>                               |
| All shortcuts                  | <kbd>F1</kbd>                                                |

The full list is in the [user guide](docs/USER-GUIDE.md#keyboard-shortcuts).

</details>

<br />

## See it in action

<div align="center">
  <img src="docs/media/demo.gif" alt="A walkthrough in the dark theme: the home folder's branches opening one by one, zooming and panning with the mouse, walking to a music track with the arrow keys, the list view, a search for kyoto, then switching to the light theme in Settings" width="100%" />
  <br />
  <sub>Grow, zoom, walk, list, search and switch theme. <a href="docs/media/demo.mp4">Watch it as MP4</a>.</sub>
</div>

<br />

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/media/details-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/media/details-light.png" />
        <img src="docs/media/details-dark.png" alt="Zoomed in on the All Melody album folder: twelve tracks fan out as triangle glyphs with their names, one track is selected, and the details panel shows it is a 34.2 MB M4A audio file with Open, Show in Finder, Rename and Move to Trash" width="100%" />
      </picture>
      <br /><b>Zoom and select.</b> Names appear as you get closer; details on the right.
    </td>
    <td width="50%" align="center" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/media/list-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/media/list-light.png" />
        <img src="docs/media/list-dark.png" alt="The list view beside the tree: a keyboard tree list of folders and files with item counts and sizes, the selected spreadsheet highlighted in both the list and the tree" width="100%" />
      </picture>
      <br /><b>List view.</b> Works with screen readers and stays in sync with the tree.
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/media/search-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/media/search-light.png" />
        <img src="docs/media/search-dark.png" alt="Search results for kyoto: four matches, each with its size and folder, under a summary saying 4 were found in 52 folders and every readable folder was searched" width="100%" />
      </picture>
      <br /><b>Search.</b> Results as they're found, and how much was searched.
    </td>
    <td width="50%" align="center" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/media/filters-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/media/filters-light.png" />
        <img src="docs/media/filters-dark.png" alt="The filters panel with file types, size, date and hidden items, Discover set to highlight the largest folders with Archive at 23.9 GB at the top, and the legend of folder and file shapes open in the corner" width="100%" />
      </picture>
      <br /><b>Filters and legend.</b> Find what's taking up space.
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/media/welcome-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/media/welcome-light.png" />
        <img src="docs/media/welcome-dark.png" alt="The welcome dialog: a band of flowing threads at the top, Welcome to Drasil, and a grid of places to start such as Home, Desktop, Documents, Downloads, Pictures and Music" width="100%" />
      </picture>
      <br /><b>First launch.</b> Pick a place and you're in.
    </td>
    <td width="50%" align="center" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/media/settings-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/media/settings-light.png" />
        <img src="docs/media/settings-dark.png" alt="Settings: theme, animation and interface size, the layout view and details panel, where Drasil opens, and excluded locations" width="100%" />
      </picture>
      <br /><b>Settings.</b> Appearance, layout, exclusions, cache and shortcuts.
    </td>
  </tr>
</table>

<sub>Screenshots and the demo come from the real app, run on a generated sample home folder.</sub>

<br />

## Privacy and safety

Drasil works entirely on your computer. It never sends file names, paths, contents, usage data or crash reports anywhere: no telemetry, no analytics, no account. The app blocks every network request inside itself, and the only time it goes online is an update check you start yourself (Settings › About › Check for updates, or a weekly check you can turn on). It asks before downloading anything and again before restarting to install. [Read the details](docs/PRIVACY.md).

- **Runs as you.** No administrator rights; it can only see what your account can see, and folders you can't open show as "no access".
- **Never overwrites.** Copies refuse to replace existing files; "Replace" sends the old item to the Trash first.
- **No impossible moves.** A folder can't be moved into itself or one of its own folders.
- **Cross-drive moves are safe.** The original is removed only after the copy fully succeeded.
- **The disk is the truth.** After every operation the folders involved are read again, so what you see is what's really there. Cached folder sizes are marked as possibly out of date and can be cleared.
- **Honest results.** Partial copies, skipped items, unreadable folders and incomplete searches are always reported as such.

<br />

## Download

Installers for every platform are attached to each [GitHub release](https://github.com/YassineBenZriouil/DRASIL/releases/latest) (`<version>` is the release number):

| Platform | File                                                                  | Notes                              |
| -------- | --------------------------------------------------------------------- | ---------------------------------- |
| Windows  | `Drasil-<version>-win-x64.exe` · `-arm64.exe`                         | Windows 10 and 11, no admin needed |
| macOS    | `Drasil-<version>-mac-arm64.dmg` (Apple silicon) · `-x64.dmg` (Intel) | macOS 12+, signed and notarized    |
| Linux    | `.AppImage` · `.deb` · `.rpm`                                         | AppImage runs on any distribution  |

Updates never install themselves. Drasil checks only when you ask (or weekly if you turn that on) and asks before downloading anything. The AppImage can update itself; `.deb` and `.rpm` installs update through your package manager.

### Quick start

1. **Open Drasil** and pick where to start: Home, Documents, a drive.
2. **Click a folder** to open it. Drag empty space to move around, and scroll or pinch to zoom.
3. **Right-click** anything for actions, or press <kbd>F1</kbd> for every shortcut.

Next time, Drasil opens where you left off.

<br />

Or get it from the **[website](https://ybz-drasil.vercel.app)**.

## Getting started

### Prerequisites

- **Node.js 24** or later, and npm.
- Git.

### Set up and run

```bash
git clone https://github.com/YassineBenZriouil/DRASIL.git
cd DRASIL
npm install
npm run dev
```

`npm run dev` starts electron-vite with hot reload. The renderer dev server uses port 5173; set `DRASIL_DEV_PORT` to use another one:

```bash
DRASIL_DEV_PORT=5320 npm run dev
```

There is no `.env` file and nothing to configure: Drasil has no keys, accounts or services.

### Scripts

| Script                                     | What it does                                                   |
| ------------------------------------------ | -------------------------------------------------------------- |
| `npm run dev`                              | Run the app with hot reload                                    |
| `npm run build`                            | Type-check, then build main, preload and renderer into `out/`  |
| `npm start`                                | Run the built app                                              |
| `npm run typecheck`                        | Strict TypeScript check of the renderer and the main/preload   |
| `npm run lint`                             | ESLint (typescript-eslint)                                     |
| `npm run format` / `format:check`          | Format with Prettier / check formatting                        |
| `npm run dist`                             | Build installers for your platform in `dist/`                  |
| `npm run dist:dir`                         | Build an unpacked app in `dist/`                               |
| `npm run icon`                             | Regenerate the app icon                                        |
| `npm run make-test-tree -- <empty folder>` | Create a test tree (1M empty files by default) for performance |

For unsigned local installers set `CSC_IDENTITY_AUTO_DISCOVERY=false`. Signing, notarizing and publishing are described in [docs/RELEASING.md](docs/RELEASING.md).

<br />

## Architecture

Drasil is an Electron app with a strict split: the **main process** is the only code that touches the disk, and the sandboxed **renderer** reaches it only through a typed preload bridge, `window.drasil`. Folder reading, folder sizes and search each run in their own worker thread, one level at a time and without following links, so the window never waits on the disk. The tree is drawn on a plain Canvas 2D with culling and level-of-detail clustering, which keeps it at 60 fps with a million items loaded.

```
 Main process (src/main)                         Renderer (src/renderer, sandboxed)
 ───────────────────────                         ──────────────────────────────────
 index.ts    window, CSP, navigation block       main.ts      app controller, history, path bar,
 ipc.ts      validated IPC, trusted senders                   inspector, keymap
 fs/         list, size and search workers  ◄─IPC─►  model.ts   the listed tree, open folders
 ops/        mkdir, rename, trash, transfer     ▲    layout.ts  radial layout
 watch.ts    outside-change polling             │    view.ts    Canvas 2D drawing, pan, zoom
 network.ts  blocks all but the update check    │    listview.ts, search.ts, filter*.ts, settingsui.ts
 updates.ts  ask-first updates                  │    reactbits/  Threads and Dot Grid
 settings.ts settings.json                      │
                                    src/preload/index.ts
                                    window.drasil bridge (contextIsolation)
```

### Project structure

```
src/
  main/                 Electron main process: windows, IPC, filesystem, file operations
    fs/                 worker-thread listing, folder sizes, search, locations, hidden items
    ops/                create, rename, trash, delete, copy and move with conflict handling
  preload/index.ts      the typed window.drasil bridge
  renderer/             the UI: canvas tree, panels, list view, settings, welcome
    reactbits/          Threads (welcome) and Dot Grid (idle stage), ported to plain TypeScript
    style/              YBZ Design System tokens and Drasil extensions
  shared/               types, settings schema and path helpers used by both sides
scripts/                make-icon.ts, make-test-tree.ts
build/                  app icon
docs/                   user guide, privacy, technical notes, releasing, README media
docs/media/             README screenshots and demo
```

### Tech stack

- **[Electron 44](https://www.electronjs.org/)** with worker threads, `shell.trashItem`, `shell.openPath` and `shell.showItemInFolder`.
- **[TypeScript](https://www.typescriptlang.org/)** in strict mode everywhere, including configs and scripts. No UI framework.
- **[electron-vite](https://electron-vite.org/)** (Vite 8) for development and builds.
- **[electron-builder 26](https://www.electron.build/)** for installers, with Electron fuses flipped in the packaged app, and **electron-updater** for ask-first updates.
- **Canvas 2D** for the tree, no rendering library.
- **YBZ Design System** for the look: Apple-HIG-derived, black and white, system font.

<br />

## Documentation

| Document                                | What's in it                                                        |
| --------------------------------------- | ------------------------------------------------------------------- |
| [User guide](docs/USER-GUIDE.md)        | Getting started, shortcuts, what Drasil reads, platform differences |
| [Privacy](docs/PRIVACY.md)              | Exactly what is (and isn't) stored or sent                          |
| [Technical notes](docs/TECHNICAL.md)    | Architecture, design decisions and their reasons                    |
| [Product vision](docs/NON-TECHNICAL.md) | What Drasil is meant to be, and never become                        |
| [Releasing](docs/RELEASING.md)          | Signing, publishing and the launch checklist                        |

Found a bug or have an idea? [Open an issue](https://github.com/YassineBenZriouil/DRASIL/issues). If it helps, attach the local error log from **Settings › About › Open the log folder**; it's a plain text file you can read first.

<br />

## Credits

- **[React Bits](https://reactbits.dev/)**: the Threads and Dot Grid backgrounds, ported from React to plain TypeScript and Canvas.
- **YBZ Design System** for tokens, type and spacing.

<br />

## License

Drasil is free and open source under the [MIT License](LICENSE).

<br />

## Author

Made by **Yassine Ben Zriouil**: [ybz.vercel.app](https://ybz.vercel.app) · [GitHub @YassineBenZriouil](https://github.com/YassineBenZriouil)

---

<div align="center"><sub>Made with care by <a href="https://ybz.vercel.app">YBZ</a>.</sub></div>
