import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const url = "http://127.0.0.1:5173";

const server = spawn(
  process.execPath,
  [
    join(root, "node_modules", "vite", "bin", "vite.js"),
    "--host",
    "127.0.0.1",
    "--port",
    "5173",
    "--strictPort",
  ],
  {
    cwd: root,
    stdio: "inherit",
    windowsHide: true,
  },
);

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForServer(timeoutMs = 30_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (server.exitCode !== null) {
      throw new Error(`本地服务器启动失败，退出码 ${server.exitCode}`);
    }
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Server is still starting.
    }
    await delay(200);
  }
  throw new Error("等待本地服务器启动超时");
}

async function stopServer() {
  if (server.exitCode !== null) return;
  server.kill("SIGTERM");
  await Promise.race([once(server, "exit"), delay(3_000)]);
  if (server.exitCode === null) server.kill("SIGKILL");
}

let testCode;
try {
  await waitForServer();
  const tests = spawn(
    process.execPath,
    [
      join(root, "node_modules", "@playwright", "test", "cli.js"),
      "test",
      ...process.argv.slice(2),
    ],
    {
      cwd: root,
      stdio: "inherit",
      windowsHide: true,
    },
  );
  const [code] = await once(tests, "exit");
  testCode = typeof code === "number" ? code : 1;
} catch (error) {
  console.error(error);
  testCode = 1;
} finally {
  await stopServer();
}

process.exitCode = testCode ?? 1;
