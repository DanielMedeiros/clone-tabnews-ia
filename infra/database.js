import { Pool } from "pg";

const POOL_GLOBAL_KEY = Symbol.for("cursodev.postgres.pool");
const DIGITS_ONLY_REGEX = /^\d+$/;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function readRequiredEnv(name) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(
      `Variável de ambiente obrigatória ausente para o banco de dados: ${name}`,
    );
  }

  return value;
}

function parsePort(rawPort) {
  if (!DIGITS_ONLY_REGEX.test(rawPort)) {
    throw new Error("Variável POSTGRES_PORT deve conter um número inteiro.");
  }

  const port = Number(rawPort);

  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
    throw new Error("Variável POSTGRES_PORT deve estar entre 1 e 65535.");
  }

  return port;
}

function resolveSslConfig(host) {
  const rawSsl = process.env.POSTGRES_SSL?.trim().toLowerCase();

  if (rawSsl === "true") {
    return true;
  }

  if (rawSsl === "false") {
    return false;
  }

  if (rawSsl !== undefined && rawSsl !== "") {
    throw new Error('Variável POSTGRES_SSL deve ser "true" ou "false".');
  }

  return process.env.NODE_ENV === "production" && !LOCAL_HOSTS.has(host);
}

function getDatabaseConfig() {
  const host = readRequiredEnv("POSTGRES_HOST");
  const port = parsePort(readRequiredEnv("POSTGRES_PORT"));
  const user = readRequiredEnv("POSTGRES_USER");
  const database = readRequiredEnv("POSTGRES_DB");
  const password = readRequiredEnv("POSTGRES_PASSWORD");

  return {
    host,
    port,
    user,
    database,
    password,
    ssl: resolveSslConfig(host),
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    query_timeout: 5_000,
  };
}

function getPool() {
  if (!globalThis[POOL_GLOBAL_KEY]) {
    const pool = new Pool(getDatabaseConfig());

    pool.on("error", (error) => {
      console.error("Erro inesperado em conexão ociosa do PostgreSQL:", error);
    });

    globalThis[POOL_GLOBAL_KEY] = pool;
  }

  return globalThis[POOL_GLOBAL_KEY];
}

function getDatabaseName() {
  return readRequiredEnv("POSTGRES_DB");
}

async function query(queryObject) {
  const pool = getPool();
  return pool.query(queryObject);
}

async function close() {
  const pool = globalThis[POOL_GLOBAL_KEY];

  if (!pool) {
    return;
  }

  globalThis[POOL_GLOBAL_KEY] = undefined;
  await pool.end();
}

const database = {
  query,
  getDatabaseName,
  close,
};

export default database;
