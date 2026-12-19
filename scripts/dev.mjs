// Runs the Express API and the Vite dev server together — no extra
// dependencies needed (works on Windows, macOS and Linux).
import { spawn } from "node:child_process";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const procs = [
  spawn(npm, ["run", "dev", "--prefix", "server"], { stdio: "inherit", shell: process.platform === "win32" }),
  spawn(npm, ["run", "dev", "--prefix", "client"], { stdio: "inherit", shell: process.platform === "win32" }),
];

const stop = () => procs.forEach(p => { try { p.kill(); } catch {} });
process.on("SIGINT", () => { stop(); process.exit(0); });
process.on("SIGTERM", () => { stop(); process.exit(0); });
procs.forEach(p => p.on("exit", code => { if (code) { stop(); process.exit(code); } }));

console.log("[dev] API -> http://localhost:5000  |  Site -> http://localhost:5173");
