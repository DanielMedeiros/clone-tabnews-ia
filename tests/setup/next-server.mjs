import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { parseEnv } from "node:util";

const HOST = "127.0.0.1";
const SERVER_READY_TIMEOUT_MS = 30_000;
const READY_POLL_INTERVAL_MS = 150;
const READY_PROBE_TIMEOUT_MS = 2_000;
const SHUTDOWN_TIMEOUT_MS = 5_000;
const MAX_LOG_LENGTH = 4_000;

const require = createRequire(import.meta.url);

function appendLimited(current, chunk) {
  const combined = current + chunk.toString("utf8");
  return combined.length > MAX_LOG_LENGTH
    ? combined.slice(-MAX_LOG_LENGTH)
    : combined;
}

function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);

    server.listen(0, HOST, () => {
      const address = server.address();

      if (!address || typeof address === "string") {
        server.close(() =>
          reject(new Error("Não foi possível determinar uma porta livre.")),
        );
        return;
      }

      const { port } = address;
      server.close((closeError) => {
        if (closeError) {
          reject(closeError);
          return;
        }
        resolve(port);
      });
    });
  });
}

function hasExited(child) {
  return child.exitCode !== null || child.signalCode !== null;
}

function waitForExit(child, timeoutMs) {
  if (hasExited(child)) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const onExit = () => {
      clearTimeout(timer);
      resolve(true);
    };

    const timer = setTimeout(() => {
      child.off("exit", onExit);
      resolve(false);
    }, timeoutMs);
    timer.unref();

    child.once("exit", onExit);
  });
}

function forceKillWindowsTree(pid) {
  return new Promise((resolve) => {
    const killer = spawn("taskkill", ["/PID", String(pid), "/T", "/F"], {
      stdio: "ignore",
      windowsHide: true,
    });
    killer.once("error", () => resolve());
    killer.once("exit", () => resolve());
  });
}

async function stopServerProcess(child) {
  if (!child || hasExited(child)) {
    return;
  }

  const pid = child.pid;

  try {
    if (process.platform === "win32") {
      child.kill("SIGTERM");
    } else if (pid) {
      process.kill(-pid, "SIGTERM");
    } else {
      child.kill("SIGTERM");
    }
  } catch (error) {
    if (error?.code !== "ESRCH") {
      child.kill();
    }
  }

  const exitedGracefully = await waitForExit(child, SHUTDOWN_TIMEOUT_MS);

  if (exitedGracefully) {
    return;
  }

  if (process.platform === "win32" && pid) {
    await forceKillWindowsTree(pid);
    await waitForExit(child, SHUTDOWN_TIMEOUT_MS);
    return;
  }

  try {
    if (pid) {
      process.kill(-pid, "SIGKILL");
    } else {
      child.kill("SIGKILL");
    }
  } catch (error) {
    if (error?.code !== "ESRCH") {
      throw error;
    }
  }

  await waitForExit(child, SHUTDOWN_TIMEOUT_MS);
}

async function waitForServerReady(baseUrl, child, getLogs, getSpawnError) {
  const deadline = Date.now() + SERVER_READY_TIMEOUT_MS;
  const probeUrl = `${baseUrl}/__vitest_server_ready__`;

  while (Date.now() < deadline) {
    const spawnError = getSpawnError();
    if (spawnError) {
      throw new Error(
        `Falha ao iniciar o processo do servidor Next.js: ${spawnError.message}`,
        { cause: spawnError },
      );
    }

    if (hasExited(child)) {
      throw new Error(
        `Servidor Next.js encerrou antes de ficar pronto (exitCode=${child.exitCode}, signal=${child.signalCode}).\n${getLogs()}`,
      );
    }

    try {
      const response = await fetch(probeUrl, {
        method: "HEAD",
        signal: AbortSignal.timeout(READY_PROBE_TIMEOUT_MS),
      });
      await response.body?.cancel();
      return;
    } catch {
      await delay(READY_POLL_INTERVAL_MS);
    }
  }

  throw new Error(
    `Tempo limite excedido (${SERVER_READY_TIMEOUT_MS}ms) aguardando o servidor Next.js em ${baseUrl}.\n${getLogs()}`,
  );
}

function loadDevelopmentEnv(baseEnv) {
  const envPath = path.resolve(process.cwd(), ".env.development");

  if (!existsSync(envPath)) {
    return baseEnv;
  }

  const parsedEnv = parseEnv(readFileSync(envPath, "utf8"));

  return {
    ...parsedEnv,
    ...baseEnv,
  };
}

export async function setup({ provide }) {
  const buildIdPath = path.resolve(process.cwd(), ".next", "BUILD_ID");

  if (!existsSync(buildIdPath)) {
    throw new Error(
      'Build do Next.js não encontrado em ".next/BUILD_ID". Execute "npm run build" ou "npm test".',
    );
  }

  const port = await getAvailablePort();
  const baseUrl = `http://${HOST}:${port}`;
  const nextBinPath = require.resolve("next/dist/bin/next");
  const serverEnv = loadDevelopmentEnv(process.env);

  const serverProcess = spawn(
    process.execPath,
    [nextBinPath, "start", "--hostname", HOST, "--port", String(port)],
    {
      cwd: process.cwd(),
      env: {
        ...serverEnv,
        NODE_ENV: "production",
      },
      stdio: ["ignore", "pipe", "pipe"],
      detached: process.platform !== "win32",
      windowsHide: true,
    },
  );

  let logs = "";
  let spawnError = null;
  serverProcess.once("error", (error) => {
    spawnError = error;
  });
  serverProcess.stdout?.on("data", (chunk) => {
    logs = appendLimited(logs, chunk);
  });
  serverProcess.stderr?.on("data", (chunk) => {
    logs = appendLimited(logs, chunk);
  });

  let stopPromise = null;
  const stopOnce = () => {
    if (!stopPromise) {
      stopPromise = stopServerProcess(serverProcess);
    }
    return stopPromise;
  };

  const handleSignal = () => {
    void stopOnce();
  };

  process.once("SIGINT", handleSignal);
  process.once("SIGTERM", handleSignal);

  const cleanup = async () => {
    process.off("SIGINT", handleSignal);
    process.off("SIGTERM", handleSignal);
    await stopOnce();
  };

  try {
    await waitForServerReady(
      baseUrl,
      serverProcess,
      () => logs,
      () => spawnError,
    );
  } catch (error) {
    await cleanup();
    throw error;
  }

  provide("baseUrl", baseUrl);

  return cleanup;
}
