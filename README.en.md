# Tasks.md for Dopame OS

[中文](README.md) | English

> Status: migration done, waiting for the organizers' review (2026-12-09, code commit `3f531b5`). Packaged with acdev 1.2.3-ces.7 (the CES build the organizers' CI has used since 12/08; `acdev check`, `acdev build`); the 12 end-to-end tests (2 files) pass twice in a row in the real runtime (see "End-to-end tests"). The app was also installed and opened in a Dopame OS VM on the organizers' stable image (`dopameos-20261205`); the interface and the backend both work.

Tasks.md is a task board that keeps its data in files: each lane is a folder, each card is a Markdown file. This repository brings it to Dopame OS as a Dopame app with a backend.

## Screenshots

Taken with acdev's local runtime (`app.screenshot`), Chinese interface, New look.

| Board | Card menu (move to a lane) | Export board |
| --- | --- | --- |
| ![Board](docs/board.png) | ![Card menu](docs/move-menu.png) | ![Export board](docs/export.png) |

## Original project

- Source: https://github.com/BaldissaraMatheus/Tasks.md
- Version: tag `3.3.0` (commit `8f43374`), as a git submodule in `upstream/`
- Editor submodule: https://github.com/BaldissaraMatheus/Stacks-Editor (commit `a25d53d`)
- License: MIT (see `LICENSE`, kept as is)

## Install

```sh
git clone https://github.com/0x00-Migration/app-tasks-md-Emma-yyuan.git
cd app-tasks-md-Emma-yyuan
acdev install        # builds and installs it into Dopame OS, no network needed
```

Once installed it works: no extra dependencies, configuration or commands. On first start the app makes 3 lanes and a few sample cards itself.

## Repository layout

```
upstream/               the original project, git submodule pinned to 3.3.0
patches/                changes to the original, one patch per change
scripts/build.mjs       builds the files below from upstream/ + patches/
index.html, public/     generated frontend (Vite build of the original frontend)
icon.png                app icon (the original logo)
src/vendor/tasks-backend.mjs  generated backend (original backend and its npm dependencies in one ES module)
src/server.js           backend entry, loads the backend above
acde.config.jsonc       app config: entry, backend, data folder, agent actions
e2e/                    end-to-end tests (acdev test)
```

The generated files are committed, so `acdev build` needs no network and no npm install. To rebuild from the original:

```sh
git submodule update --init --recursive
bun scripts/build.mjs
acdev check
acdev build
```

## What changed and why

| Patch | Change | Why | Scoring item |
| --- | --- | --- | --- |
| `0001` | Drop the PWA plugin (vite-plugin-pwa) | Dopame pages have no Service Worker | Core functions run |
| `0002` | Routes use the URL hash (`#/lane/card.md`); the API is always same-origin `/_api` | The app window always opens `index.html` and has no address bar; page and backend share the origin `http://acde.local`, with no host or port | Core functions run |
| `0003` | Delete confirmations use an in-page dialog instead of `window.confirm()` | On Dopame `confirm()` always returns `false`, so deletes would never happen | Core functions (delete works) |
| `0004` | The backend creates the task and image folders on start and no longer throws when they are missing | The original relies on the Docker entrypoint for that; on Dopame the data folder is empty on first start | Data kept (first start) |
| `0005` | Every button, input and select has a readable name (icon buttons say which lane or card, e.g. "Create card: Todo"); lane card counts are written as text | The system agent works by roles and names | Agent can operate |
| `0006` | New features: due reminder, board export, duplicate card, lane card limit | See "New features" | New features |
| `0007` | New look, with light and dark themes that follow the system | The original default theme is a grey GNOME style | Look and feel |
| `0008` | New feature: Chinese interface | The original has only English and Spanish | New features |
| `0009`-`0013` | A new board starts with 3 lanes and a few sample cards (one explains how to use it), written in the interface language | The original opens empty, and a new user does not know where to start | First use |
| `0014` | New feature: 5 actions the system agent can call | See "System agent" | Agent can call |
| `0015` | New feature: undo a delete for a few seconds; menu confirm buttons follow the interface language | A wrong delete can be taken back; the original confirm buttons were always English | New features |
| `0016` | New feature: switch between a **New** and a **Classic** look in the header | People who prefer the original look can have it back | New features |
| `0017` | Lane names stay on one line; each row of a card keeps its own height | On Dopame OS a lane name was sometimes squeezed to one character wide, and a card's title row to 0 px high, so it disappeared | Look and feel |
| `0018` | New feature: the card's **⋮** menu has "Move to (lane name)", so a card moves to another lane without dragging | Dragging is awkward on touch and in small windows; the system agent can click the named button | New features, agent can operate |
| `0019` | The card dialog's "Due date" input and the Markdown editor area (rich-text and Markdown modes) get accessible names, so screen readers and the system agent can find them by name | Both had no name, so the agent could only click by position | Agent can operate |

One more small change happens at build time (in `scripts/build.mjs`, the original code is untouched): `@koa/multer` loads `multer` at run time through `fix-esm`, which the bundler cannot follow, so the build replaces it with a plain `require('multer')`. Same behaviour.

## Services

- Bundled: none. The backend is the original Koa server, run by Bun on Dopame OS.
- Installed on site: none.
- Communication: the backend listens on `PORT` (the Dopame runtime turns it into the app's private AF_UNIX socket); pages call it same-origin with `fetch('/_api/...')`.
- Data, all under the app data folder `${ACDE_APP_DATA}`:
  - `tasks/<lane>/<card>.md`: lanes and cards
  - `config/sort.json`: manual order (after dragging)
  - `config/tags.json`: tag colors
  - `config/images/`: images uploaded into cards
- The backend `lifetime` is `app`: all windows of the app share one backend and see the same board.

## Core functions: how to verify

1. Create, rename and delete lanes: click **New lane** at the top; open a lane's **⋮** (Show options) and pick **Rename** or **Delete lane** → the board changes, and so do the folders under `tasks/`.
2. Create a card, drag it to another lane, and it stays after reopening: click **+** next to a lane name, drag the card to another lane → close and reopen the app; the card is still in the new lane, in the same order (the `.md` file moved to the new lane's folder; the order is in `config/sort.json`).
3. Card content is saved as a `.md` file in its lane folder: open a card and write in the editor → `tasks/<lane>/<card>.md` has the same content.
4. Tag a card and filter by tag: open a card, type a tag in **Add tag** and press Enter → the tag shows on the card; pick it in **Filter by tag** at the top → only cards with that tag are shown.

## New features

1. **Due reminder**: a bar under the header lists overdue cards and cards due today (from `[due:YYYY-MM-DD]` in the card); click a name to open the card. Hidden when nothing is due.
   - Verify: set today as a card's due date → the bar shows "Due today (1): card (lane)"; click it → the card opens.
2. **Export board**: **Export board** in the header turns the whole board (every lane and card, with content) into one Markdown document, to copy or download as `.md`.
   - Verify: click **Export board** → the dialog shows "# Tasks.md", a "##" per lane and a "###" per card with its content.
3. **Duplicate card**: the card **⋮** menu has **Duplicate**; it makes a copy in the same lane with the same content, tags and due date, named "name (copy)".
   - Verify: pick **Duplicate** on a card → "name (copy)" appears below it, and a matching `.md` file with the same content appears in the data folder.
4. **Lane card limit**: the lane **⋮** menu has **Set card limit**; the count then shows as "3 / 2", turns red when over, and says "over the limit of 2" in text. The limit is kept on this device, survives restarts and follows a lane rename.
   - Verify: set a limit of 2 on a lane and add a third card → the count turns red "3 / 2".
5. **Chinese interface**: pick **中文** under **Language** and every button, menu and hint is in Chinese; it is the default when the system language is Chinese.
   - Verify: switch to Chinese → the header reads 「搜索卡片、排序、新建列、导出看板」.
   - Note: lane and card names are your own folder and file names, so they do not change with the language. The sample board is written once, in the language of the first start.
6. **Undo delete**: after deleting cards (one card, all cards of a lane, or a bulk delete), a bar at the bottom says "Deleted "name"" with **Undo**. Within 8 seconds, **Undo** brings the cards back with their content, tags and due dates, in the same lane and place.
   - Verify: delete a card → the bar appears; click **Undo** → the card is back; close and reopen the app → it is still there.
7. **New / Classic look**: the select left of **Language** switches between **New** (the default, this version's design) and **Classic** (the original Adwaita colours and style). The choice is kept on this device; every feature works the same in both.
   - Verify: pick **Classic** → the board takes the original grey look; close and reopen → still Classic; pick **New** → back.

8. **Move to another lane from the menu**: in a card's **⋮** menu every lane except its own has a "Move to (lane name)" button; the card moves there and stays after a reload or restart.
   - Check: open a card's **⋮**, choose "Move to Done" -> the card appears in the **Done** lane and is still there after a reload.

## System agent

### Operable

The header search box, sort, tag filter, view and language all have names; each lane has "Create card: lane" and "Show options: lane", each card "Show options: card"; the rename and tag inputs have names; the look select is named 'Look'; menu items (Rename, Delete lane, Set card limit, Duplicate) are buttons; delete confirmation is an in-page dialog (Confirm / Cancel); the undo bar is a status region with an "Undo delete" button.

### Callable (actions)

`acde.config.jsonc` declares 5 actions, answered by the page through `acde:actions` (patch `0014`). They use the same `/_api` as the page, so a card made by the agent is a Markdown file like any other.

| action | Does | Read only | Changes or deletes data |
|---|---|---|---|
| `list_board` | Lists all lanes and cards (tags, due dates) | yes | No |
| `create_lane` | Creates a lane (an existing name returns an error, nothing is overwritten) | no | No |
| `create_card` | Creates a card in a lane, with optional tags, due date and content (an existing name returns an error, nothing is overwritten) | no | No |
| `move_card` | Moves a card to another lane | no | Yes: changes an existing card, moving its `.md` file to another lane's folder |
| `export_board` | Exports the whole board as one Markdown document | yes | No |

Actions marked "Yes" carry `"destructive": true` in `acde.config.jsonc`; when the agent calls one, Dopame stops at a system confirm dialog first (FAQ Q22). The others run directly.

Verify:

```sh
acdev action tasks-md list_board
acdev action tasks-md create_card '{"lane":"To do","name":"Call the school","tags":["agent"],"due":"2026-12-31"}'
acdev action tasks-md move_card '{"name":"Call the school","to":"Done"}'
```

A missing lane or card returns an error with the reason (e.g. `not_found`: `no lane "Nope"`) and nothing is created in the wrong place.

#### How to test each action (for the system agent's review)

Call them in this order on a freshly installed app (with the Chinese interface the lanes are 「待办 / 进行中 / 已完成」, so use `待办` instead of `To do`).

| Step | action | Core function | Test data | Expected result |
|---|---|---|---|---|
| 1 | `list_board` | 1. lanes; 3. cards | `{}` | `lanes` has 3 lanes, `To do`, `In progress` and `Done` (sorted by folder name, not always the order on screen), each with its card names, tags and due dates |
| 2 | `create_lane` | 1. create a lane | `{"name":"Agent"}` | `{"lane":"Agent"}`; an **Agent** lane appears at the right, and the data folder gets `tasks/Agent/`. The same name again returns `exists` |
| 3 | `create_card` | 2. create a card; 3. saved as .md; 4. tags | `{"lane":"To do","name":"Call the school","tags":["agent"],"due":"2026-12-31","content":"Ask about Friday."}` | `{"lane":"To do","card":"Call the school"}`; the card appears in **To do** with the `agent` tag and the due date; `tasks/To do/Call the school.md` holds `Ask about Friday.` with the tag and due date |
| 4 | `move_card` | 2. move a card, kept after reopening | `{"name":"Call the school","to":"Agent"}` | `{"card":"Call the school","from":"To do","to":"Agent"}`; the card is in **Agent** and its `.md` file in `tasks/Agent/`; after closing and reopening the app it is still there |
| 5 | `list_board` | 4. find cards by tag | `{}` | the **Agent** lane has `{"name":"Call the school","tags":["agent"],"due":"2026-12-31"}` |
| 6 | `export_board` | new feature: export | `{}` | `markdown` starts with `# Tasks.md`, has a `##` per lane and `### Call the school` with its text |
| 7 | `create_card` | errors | `{"lane":"Nope","name":"x"}` | error `not_found`, listing the lanes there are; the board does not change |


## Differences from the original

- No PWA (offline install, auto update).
- URLs look like `index.html#/card.md` instead of `/card.md`.
- The original can be served under a sub path with `BASE_PATH`; the Dopame version always lives at the app's own origin and does not use it.
- Custom theme: the original reads `stylesheets/custom.css` from its config folder; the Dopame version bundles two looks (New and Classic), switched in the header.

## Known issues

- The organizers ask for the acdev 1.2.3 line (now the CES build 1.2.3-ces.7), which is what this app uses. acdev 2.0.7 fails on Windows when packaging an app with a backend (a path error the organizers confirmed); 1.2.3 is not affected.
- Data: closing and reopening the app keeps its data (the lanes, cards, sort order and tag colours in `ACDE_APP_DATA`). Verified in a Dopame VM (image dopameos-20261205: the data was there after quitting the app and after restarting the session). Memory: without heapMb the cap is 1 GiB, with heapMb: 1024 it is 4 GiB (FAQ Q19); this app sets no `heapMb`, so the cap is 1 GiB.

## Tool versions

Following the organizers' group notice of 2026-12-03 the app used acdev 1.2.3; since 12/08 the organizers' CI uses the CES build **1.2.3-ces.7**, and the SDK and CI of this repo are on it, so it is packaged and tested with that. The SDK is in the project (`.acde-sdk/`, `file:./.acde-sdk`), so packaging needs no network.

```sh
acdev check
acdev build
acdev test      # end-to-end tests in the real acde runtime
```

## End-to-end tests

The tests in `e2e/` run in the real runtime. Each test starts with an empty data folder, so the first start is covered too. Run twice in a row on Windows with acdev 1.2.3-ces.7, all 12 pass:

| Test | Checks |
|---|---|
| New board | 3 lanes, sample cards, due-today reminder, in the interface language |
| New card | still there after a reload |
| Drag a card | stays in the new lane after a reload |
| Tag filter | only cards with that tag remain |
| Language switch | button text follows |
| Export board | the whole board as Markdown |
| Undo delete | after Undo the card and its tags are back, and stay after a reload |
| Look switch | Classic stays after a reload, and New comes back |
| Move from menu | A card moves to another lane from its menu, no dragging, and stays after a reload |
| Agent actions | list_board, create_lane, create_card, move_card, export_board |
| Agent error | a missing lane returns a clear error |
| Action table | calls the steps of "How to test each action" in order; every result is the one the table gives |

## AI tools

- Kiro (Claude): read the code, wrote the patches, build script, tests and this README; a person checked the interface and the test results.
