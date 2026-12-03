// Backend entry of Tasks.md for Dopame OS.
//
// The backend is the upstream Koa server (upstream/backend/server.js with patches/
// applied), bundled with its npm dependencies into ./vendor/tasks-backend.mjs by
// `bun scripts/build.mjs`. It reads its folders from the environment that
// acde.config.jsonc sets (TASKS_DIR and CONFIG_DIR under the app data folder) and
// listens on PORT, which the Dopame runtime turns into the app's private socket.
import "./vendor/tasks-backend.mjs";
