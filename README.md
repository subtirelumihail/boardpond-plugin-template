# Boardpond plugin template

A starting point for a Boardpond plugin. It contains a plugin page (view), a story right-click action, and settings storage, all in about 100 lines of TypeScript.

## Quick start

```bash
# 1. Use this repo as a template (GitHub: "Use this template"), then:
npm install
npm run build          # → dist/plugin.js
```

2. In Boardpond, open **Plugins → Install from folder…** and pick this folder.
3. Edit `src/main.ts`, then run `npm run build` (or `npm run dev` to rebuild on save). Press **↻ Reload from folder** on the plugin's row to see the change.

## How a plugin works

A plugin is a folder (or GitHub repo) with two files Boardpond reads:

| File | What |
| --- | --- |
| `boardpond-plugin.json` | The manifest (below). It must be at the root. |
| the `main` file (e.g. `dist/plugin.js`) | **One bundled ES module** that exports `activate(ctx)` and, optionally, `deactivate()`. It can't have bare imports (`import x from 'lib'`), so bundle everything with esbuild (already set up). |

Boardpond stores a copy of both files, so a plugin keeps working offline and when the folder moves.

### Manifest: `boardpond-plugin.json`

```jsonc
{
  "id": "my-plugin",           // required. Unique: 2–64 chars, a-z 0-9 . - _
  "name": "My Plugin",         // required
  "version": "0.1.0",          // required, semver. Bump it for every release
  "main": "dist/plugin.js",    // required. Bundled ES module inside the folder
  "apiVersion": 1,             // required. Plugin API version (currently 1)
  "description": "…",
  "author": "Your Name",
  "homepage": "https://github.com/you/your-plugin",
  "icon": "🧩"                 // emoji or 1–2 characters for the plugin list
}
```

### The API: `activate(ctx: PluginContext)`

Full types are in [`types/boardpond.d.ts`](types/boardpond.d.ts). It's generated from the app's source, so copy a new one when Boardpond's plugin API changes (`pnpm plugin:types` in the Boardpond repo).

| | |
| --- | --- |
| `ctx.app.store` | **Everything.** `getState().data` holds all projects, stories, epics and notes. The same object has every action: `createStory`, `updateStory`, `moveStory`, `archiveStories`, `createEpic`, `createNote`, `replaceData`, … Use `subscribe()` to react to changes. Changes are saved and shown in the app right away. |
| `ctx.app.ui` | The app's UI state (current view, open story, filters). |
| `ctx.app.core` | Helpers from `@boardpond/core` (`storyKey`, `sortByOrder`, `epicProgress`, …). |
| `ctx.ui.registerView({ id, title, icon, mount(el) })` | Adds a page for the plugin; clicking the plugin in **Plugins** opens it (several views show as tabs). Render into `el` with plain DOM or any framework you bundle. Return a clean-up function. Use the app's CSS variables (`var(--text)`, `var(--muted)`, `var(--border)`, `var(--surface)`, `var(--accent)`) and classes (`btn`, `btn primary`) so it fits light and dark themes. |
| `ctx.ui.registerStoryMenuItem({ id, label, run(storyIds) })` | Adds an action to the story right-click menu. It gets the selection or the single story. |
| `ctx.ui.toast / confirm / openStory / showView` | Small UI helpers. |
| `ctx.storage.get / set / delete / all` | Your plugin's own settings. They're saved, and deleted when the plugin is removed. |
| `ctx.host.openExternal(url)` | Opens the system browser. |
| `ctx.host.oauthLoopback()` | Desktop only: listens on `http://127.0.0.1:<random port>` for an OAuth redirect (the "loopback" flow Google, GitHub and Microsoft recommend for desktop apps). |
| `ctx.onDispose(fn)` | Clean-up when the plugin is disabled, updated or removed. Views and menu items are removed for you. |

Network requests use the normal `fetch` (the target server must allow CORS. Google and GitHub APIs do).

> ⚠️ Plugins run inside the app with **full access** to the user's data. Boardpond asks the user to confirm before it installs one. Be a good citizen: say what you send where, and never send data anywhere the user didn't ask for.

## Publishing to the community list

Boardpond finds community plugins with GitHub search. To be listed:

1. Make the repository **public**.
2. Add the topic **`boardpond-plugin`** (repo page → ⚙ next to *About* → Topics).
3. **Commit `dist/`**. Boardpond downloads `boardpond-plugin.json` and the `main` file straight from the repo. CI (`.github/workflows/check.yml`) fails if `dist/` is out of date.
4. Release: bump `version` in **both** `boardpond-plugin.json` and `package.json`, build, commit, then `git tag v0.2.0 && git push --tags`. The release workflow checks the tag matches the manifest and creates a GitHub release.

When a user installs `owner/repo`, Boardpond uses the **latest release tag** (or the default branch if there are no releases). Users can also pin a version with `owner/repo@v0.2.0`. **Check for updates** compares the manifest `version`.

## Rules of thumb

- Keep `id` stable forever. It identifies your plugin's installed copy and its stored settings.
- Clean up timers and listeners in `deactivate()` / `ctx.onDispose`.
- Catch your own errors. An exception in `activate()` disables the plugin and shows the error in **Plugins**.
- Don't rely on Boardpond's internal CSS class names beyond `btn`. They may change.
