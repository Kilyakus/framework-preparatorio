# ARC-INSTRUCTION — project structure rules

This document is written for AI models and developers. It is identical in every project that follows this layout and contains no project-specific names, so it can be reused as a prompt or reference. Read it before adding, moving or deleting files. When a rule here conflicts with a habit, follow the rule.

## 1. Repository root

The root contains only:

- `LICENSE`
- `README.md` — short description and links to `docs/INSTRUCTION.md` and `docs/ARC-INSTRUCTION.md`
- `docs/` — `INSTRUCTION.md` (how to use the project) and `ARC-INSTRUCTION.md` (this file)
- `src/`, and when needed `runtime/`, `api/`, `tools/`, `tests/`
- tooling and package files (`package.json`, lock file, bundler config) and `THIRD_PARTY_NOTICES.txt`

Do not add other Markdown files anywhere in the repository.

Documentation rules:

- `README.md` and `docs/INSTRUCTION.md` describe what the project is and how to use it now. They contain no history, migration notes, comparisons with earlier versions or filler. Changelogs live in version control.
- A project's documentation never mentions projects that depend on it or that sit above it. It may name only its own dependencies, and only where the reader needs them.
- Update the docs in the same change that alters behaviour, commands, exports or structure. Notes, design explanations and usage guides belong in `docs/INSTRUCTION.md`. Rules about structure belong in this file. If a folder needs an attribution or licence note for vendored assets, use a `.txt` file next to the assets.

## 2. Source layout

```
src/
├─ app/
│  ├─ main.js        the application entry point
│  ├─ electron/      desktop shell (only if the project ships one)
│  ├─ studio/        logic of the studio UI: registry assembly, panels, layouts, adapters
│  └─ engine/        all backend logic of the application
├─ plugins/          content added without changing code (maps, styles, clips, characters…)
├─ config/           module.js (module manifest) and app.js (application data)
└─ web/              HTML, styles, fonts, models and other static assets
runtime/             data produced or stored while the application runs (only if needed)
```

Rules:

1. `src/app/` contains `main.js` and subfolders only. No other loose files.
2. `src/app/` has no subfolders other than `electron/`, `studio/` and `engine/`.
3. `src/` has no folders other than `app/`, `plugins/`, `config/` and `web/`. There is no `src/shared/`, `src/host/` or `src/module.js`.
4. `main.js` only starts the application: it wires configuration to the studio and engine and contains no business logic.
5. Dependencies point one way: `studio/` may use `engine/` and the framework; `electron/` may use `engine/`; `engine/` must not import from `studio/` or `electron/`. Do not add new imports against this direction; if you find an existing one, treat it as debt and do not copy it.
6. Each engine lives in `engine/<id>/` with a `registry.js` that describes it as data and loads its implementation lazily (usually from `engine/<id>/src/`). Engines are discovered by the pattern `engine/*/registry.js`.
7. Support code that is not an engine (host services, shared state, scene and environment setup, content registries, helpers) lives in `engine/core/`. `core` is not an engine and must have no `registry.js` at its top level.
8. UI-only helpers (shared widgets, viewport shells) belong to `studio/`, not `engine/`.
9. A new top-level folder is a structure change. Do not create one without an explicit request.

## 3. Plugins

`src/plugins/` works like mods in a game:

- A plugin is one folder, `plugins/<kebab-case-id>/`, with a `register.js` (or a scope-specific `scope/register.js`) that default-exports a plain-data descriptor.
- The application finds plugins by pattern (`plugins/*/register.js`). Adding or removing a plugin folder must not require editing studio or engine code.
- A plugin should use only the public engine API and framework contracts, not internals of `studio/`. Do not add such imports in new code.
- A plugin should not import another plugin directly. Cross-plugin links go through the registry or events.
- Content that belongs to a plugin (data, manifests, thumbnails) stays inside the plugin folder; heavy binary assets go to `src/web/assets/` and are referenced from the plugin.
- A plugin from another project must work the same way when its folder is added here; keep descriptors free of project-specific paths.

## 4. Configuration

- `src/config/` holds data files. `app.js` is frozen data: orders, defaults, layouts, placements, constants. No functions with side effects, no imports of implementation code. Do not create the folder empty.
- `src/config/module.js` exists in projects that plug into a host application and is the module manifest. It default-exports a frozen object and imports nothing heavy at load time. Fields: `id`, `version` (equal to the version in `package.json`), `framework` (semver range), `requires` and `optional` (id → semver range), `params` (defaults), `components` (lazy factories named `<id>.<name>`), and optional `bootstrap` / `dispose`.
- Behaviour is configured by passing params and components to the framework, never by editing the core. The application config is merged in the order: module defaults, application params, per-module entry.
- Dependencies between modules are declared in `requires`. Modules start in dependency order, cycles and missing dependencies are errors, and a module never reaches into another module's folders.
- Configuration files contain no secrets. Local overrides stay outside the repository.

## 5. Public API and package boundaries

- If the project exposes an API, it lives in `api/` as exactly two files: `engine.js` (logic without UI) and `studio.js` (UI). They only re-export from `src/`.
- Consumers use the package `exports` map only. Deep imports into another package's `src/` are forbidden.
- Every path published in `package.json` (`exports`, `main`, `files`) must point to an existing file after any move.
- Do not remove or rename public exports without a migration plan.

## 6. Imports and file moves

- Use relative ES-module imports with explicit file extensions. After moving a file, update every import, glob pattern (`import.meta.glob`), `new URL(..., import.meta.url)`, dynamic import, path built with `join`/`resolve`, test fixture and tool script that refers to it.
- Code that finds the project root must search upward for `package.json` rather than count `..` segments.
- Generated fingerprints and manifests that depend on source paths or contents (for example preview or cache versions) must be regenerated after a move.
- Never leave an empty folder or a copy of a moved file behind.

## 7. Naming and versions

- The project folder is named `<project-name>-v<major>.<minor>.<patch>` with the patch zero-padded to three digits (`v1.2.007`) and equal to the version in `package.json`. Repository names are not renamed.
- Folders and files use `kebab-case`, except where a language or tool requires otherwise.
- Bump the patch version for every delivered change; bump minor or major for changed public contracts.

## 8. Tests and checks

- Tests live in `tests/`, project checks in `tools/`. Both must keep working after any structural change.
- A layout check should fail on: loose files in `src/app/`, unknown folders in `src/` or `src/app/`, a missing `main.js`, `config/module.js` or `config/app.js`, a `config/` folder at the repository root, and Markdown files outside the root `README.md` and `docs/`.
- Before delivering a change run the project's tests and checks and compare failures with the baseline; do not leave new failures.

## 9. Checklist for any change

1. Is every new file inside the layout above?
2. Is the root still limited to the allowed files?
3. Did `package.json` paths, imports, globs, tests and tools follow every move?
4. Do `docs/INSTRUCTION.md` (usage) and this file (structure) still describe reality?
5. Are tests and checks at least as green as before?
