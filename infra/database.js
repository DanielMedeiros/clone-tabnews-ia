import { Pool } from "pg";

const POOL_GLOBAL_KEY = Symbol.for("cursodev.postgres.pool");
const DIGITS_ONLY_REGEX = /^\d+$/;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const VALID_POSTGRES_PROTOCOLS = new Set(["postgres:", "postgresql:"]);
const MANAGED_SSL_MODES = new Set([
  "disable",
  "allow",
  "prefer",
  "require",
  "verify-ca",
  "verify-full",
  "no-verify",
]);
const ADVANCED_SSL_QUERY_PARAMS = [
  "sslcert",
  "sslkey",
  "sslrootcert",
  "sslnegotiation",
];
const ALL_SSL_QUERY_PARAMS = [
  "ssl",
  "sslmode",
  "uselibpqcompat",
  ...ADVANCED_SSL_QUERY_PARAMS,
];
const DEFAULT_POOL_OPTIONS = {
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  query_timeout: 5_000,
};

function readOptionalEnv(name, env = process.env) {
  const value = env[name]?.trim();
  return value ? value : undefined;
}

function readRequiredEnv(name, env = process.env) {
  const value = readOptionalEnv(name, env);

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

function parseExplicitSslEnv(env = process.env) {
  const rawSsl = env.POSTGRES_SSL?.trim().toLowerCase();

  if (rawSsl === "true") {
    return true;
  }

  if (rawSsl === "false") {
    return false;
  }

  if (rawSsl !== undefined && rawSsl !== "") {
    throw new Error('Variável POSTGRES_SSL deve ser "true" ou "false".');
  }

  return undefined;
}

function parseDatabaseUrl(rawUrl) {
  let parsedUrl;

  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new Error("Variável DATABASE_URL contém uma URL inválida.");
  }

  if (!VALID_POSTGRES_PROTOCOLS.has(parsedUrl.protocol)) {
    throw new Error(
      'Variável DATABASE_URL deve usar protocolo "postgres://" ou "postgresql://".',
    );
  }

  const host = parsedUrl.hostname.replace(/^\[(.+)\]$/, "$1").toLowerCase();

  if (!host) {
    throw new Error("Variável DATABASE_URL deve informar o host do banco.");
  }

  let database;

  try {
    database = decodeURIComponent(parsedUrl.pathname.slice(1)).trim();
  } catch {
    throw new Error("Variável DATABASE_URL contém nome de banco inválido.");
  }

  if (!database || database.includes("/")) {
    throw new Error("Variável DATABASE_URL deve informar o nome do banco.");
  }

  return {
    url: parsedUrl,
    host,
    database,
  };
}

function hasAdvancedSslParams(searchParams) {
  if (searchParams.get("uselibpqcompat")?.trim().toLowerCase() === "true") {
    return true;
  }

  return ADVANCED_SSL_QUERY_PARAMS.some((param) => searchParams.has(param));
}

function resolveSslFromUrlParams(searchParams) {
  const rawSslMode = searchParams.get("sslmode")?.trim().toLowerCase();

  if (rawSslMode !== undefined) {
    if (!MANAGED_SSL_MODES.has(rawSslMode)) {
      throw new Error(
        `Parâmetro sslmode inválido em DATABASE_URL: "${rawSslMode}".`,
      );
    }

    if (rawSslMode === "disable") {
      return false;
    }

    if (rawSslMode === "no-verify") {
      return { rejectUnauthorized: false };
    }

    return true;
  }

  const rawSslParam = searchParams.get("ssl")?.trim().toLowerCase();

  if (rawSslParam !== undefined) {
    if (rawSslParam === "false" || rawSslParam === "0") {
      return false;
    }

    if (rawSslParam === "true" || rawSslParam === "1") {
      return true;
    }

    if (rawSslParam === "no-verify") {
      return { rejectUnauthorized: false };
    }

    throw new Error(
      `Parâmetro ssl inválido em DATABASE_URL: "${rawSslParam}".`,
    );
  }

  return undefined;
}

function resolveSslConfig(host, env = process.env) {
  const explicitSsl = parseExplicitSslEnv(env);

  if (explicitSsl !== undefined) {
    return explicitSsl;
  }

  return !LOCAL_HOSTS.has(host.toLowerCase());
}

function buildConnectionStringConfig(rawDatabaseUrl, env = process.env) {
  const { url, host } = parseDatabaseUrl(rawDatabaseUrl);
  const explicitSsl = parseExplicitSslEnv(env);
  const normalizedUrl = new URL(url.toString());

  if (explicitSsl !== undefined) {
    for (const param of ALL_SSL_QUERY_PARAMS) {
      normalizedUrl.searchParams.delete(param);
    }

    return {
      connectionString: normalizedUrl.toString(),
      ssl: explicitSsl,
      ...DEFAULT_POOL_OPTIONS,
    };
  }

  if (hasAdvancedSslParams(normalizedUrl.searchParams)) {
    return {
      connectionString: normalizedUrl.toString(),
      ...DEFAULT_POOL_OPTIONS,
    };
  }

  const sslFromUrl = resolveSslFromUrlParams(normalizedUrl.searchParams);
  normalizedUrl.searchParams.delete("ssl");
  normalizedUrl.searchParams.delete("sslmode");

  return {
    connectionString: normalizedUrl.toString(),
    ssl: sslFromUrl ?? !LOCAL_HOSTS.has(host),
    ...DEFAULT_POOL_OPTIONS,
  };
}

function getDatabaseConfig(env = process.env) {
  const databaseUrl = readOptionalEnv("DATABASE_URL", env);

  if (databaseUrl) {
    return buildConnectionStringConfig(databaseUrl, env);
  }

  const host = readRequiredEnv("POSTGRES_HOST", env);
  const port = parsePort(readRequiredEnv("POSTGRES_PORT", env));
  const user = readRequiredEnv("POSTGRES_USER", env);
  const database = readRequiredEnv("POSTGRES_DB", env);
  const password = readRequiredEnv("POSTGRES_PASSWORD", env);

  return {
    host,
    port,
    user,
    database,
    password,
    ssl: resolveSslConfig(host, env),
    ...DEFAULT_POOL_OPTIONS,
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

function getDatabaseName(env = process.env) {
  const databaseUrl = readOptionalEnv("DATABASE_URL", env);

  if (databaseUrl) {
    return parseDatabaseUrl(databaseUrl).database;
  }

  return readRequiredEnv("POSTGRES_DB", env);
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

export { getDatabaseConfig, getDatabaseName };
export default database;
