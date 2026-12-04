// Rebuilds the two generated parts of this app from upstream/ + patches/:
//
//   index.html, public/, icon.png  the Tasks.md frontend (Vite build of upstream/frontend)
//   src/vendor/tasks-backend.mjs  the Tasks.md backend (upstream/backend/server.js and its
//                              npm dependencies bundled into one ES module)
//
// Usage (from the project root, needs git, Node.js/npm and Bun):
//   git submodule update --init --recursive
//   bun scripts/build.mjs
//
// Both outputs are committed, so `acdev build` needs no network and no npm install.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dir ?? new URL(".", import.meta.url).pathname, "..");
const work = join(root, ".build", "upstream");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

function run(command, args, cwd) {
	console.log(`> ${command} ${args.join(" ")}  (in ${cwd})`);
	const result = spawnSync(command, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
	if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed with ${result.status}`);
}

if (!existsSync(join(root, "upstream", "frontend", "src", "components", "Stacks-Editor", "package.json"))) {
	throw new Error("upstream/ is empty: run git submodule update --init --recursive first");
}

// 1. A clean copy of upstream (without .git) with our patches applied.
rmSync(join(root, ".build"), { recursive: true, force: true });
mkdirSync(work, { recursive: true });
cpSync(join(root, "upstream"), work, {
	recursive: true,
	filter: (source) => !/[\\/]\.git$/.test(source) && !/[\\/]node_modules$/.test(source),
});
// The copy gets its own git repository: otherwise `git apply` would resolve paths
// against this project's repository and skip every file.
run("git", ["init", "-q"], work);
const patches = readdirSync(join(root, "patches")).filter((name) => name.endsWith(".patch")).sort();
for (const patch of patches) run("git", ["apply", "--verbose", "--whitespace=nowarn", join(root, "patches", patch)], work);

// 2. Frontend.
const frontend = join(work, "frontend");
run(npm, ["ci", "--no-audit", "--no-fund"], join(frontend, "src", "components", "Stacks-Editor"));
run(npm, ["ci", "--no-audit", "--no-fund"], frontend);
const dist = join(root, ".build", "dist");
run(npx, ["vite", "build", "--base=./", "--emptyOutDir", "--outDir", dist], frontend);
// acdev takes the page from index.html at the project root and copies public/ as it is.
rmSync(join(root, "public"), { recursive: true, force: true });
cpSync(dist, join(root, "public"), { recursive: true });
renameSync(join(root, "public", "index.html"), join(root, "index.html"));
// acdev 1.2.x bundles index.html from the project root and finds public/ files
// only through paths that start with "/" (public/ is served at the app root).
const page = join(root, "index.html");
writeFileSync(
	page,
	readFileSync(page, "utf8").replace(/(src|href)="(?:\.\/)?(assets|favicon|stylesheets)\//g, '$1="/$2/'),
);
rmSync(join(root, "public", "favicon", "apple-touch-icon.png~"), { force: true });
cpSync(join(root, "public", "favicon", "android-chrome-192x192.png"), join(root, "icon.png"));

// 3. Backend.
const backend = join(work, "backend");
run(npm, ["ci", "--no-audit", "--no-fund"], backend);
// @koa/multer loads multer through fix-esm's runtime require (with Babel behind
// it), which a bundler cannot follow. multer 1.x is plain CommonJS, so a direct
// require does the same and lets the bundle include it.
const koaMulter = join(backend, "node_modules", "@koa", "multer", "index.js");
writeFileSync(
	koaMulter,
	readFileSync(koaMulter, "utf8").replace("require('fix-esm').require('multer')", "require('multer')"),
);
mkdirSync(join(root, "src", "vendor"), { recursive: true });
run(
	"bun",
	["build", join(backend, "server.js"), "--target=node", "--format=esm", "--outfile", join(root, "src", "vendor", "tasks-backend.mjs")],
	backend,
);

console.log("done: index.html, public/, icon.png and src/vendor/tasks-backend.mjs are up to date");
