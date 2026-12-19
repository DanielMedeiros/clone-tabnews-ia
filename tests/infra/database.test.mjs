import { describe, expect, it } from "vitest";
import { getDatabaseConfig, getDatabaseName } from "../../infra/database.js";

describe("infra/database — configuração de conexão e SSL", () => {
  it("prefere DATABASE_URL sobre credenciais separadas e habilita SSL para host remoto do Neon", () => {
    const env = {
      DATABASE_URL:
        "postgresql://neondb_owner:segredo123@ep-demo-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
      POSTGRES_HOST: "localhost",
      POSTGRES_PORT: "5432",
      POSTGRES_USER: "local_user",
      POSTGRES_DB: "local_db",
      POSTGRES_PASSWORD: "local_password",
    };

    const config = getDatabaseConfig(env);

    expect(config.connectionString).toBe(
      "postgresql://neondb_owner:segredo123@ep-demo-pooler.us-east-2.aws.neon.tech/neondb?channel_binding=require",
    );
    expect(config.ssl).toBe(true);
    expect(config.host).toBeUndefined();
    expect(getDatabaseName(env)).toBe("neondb");
  });

  it("funciona apenas com DATABASE_URL sem exigir variáveis POSTGRES_*", () => {
    const env = {
      DATABASE_URL:
        "postgres://user:pass@ep-demo.us-east-2.aws.neon.tech/preview_db",
    };

    const config = getDatabaseConfig(env);

    expect(config.connectionString).toBe(
      "postgres://user:pass@ep-demo.us-east-2.aws.neon.tech/preview_db",
    );
    expect(config.ssl).toBe(true);
    expect(getDatabaseName(env)).toBe("preview_db");
  });

  it("desabilita SSL por padrão para DATABASE_URL apontando para host local", () => {
    for (const host of ["localhost", "127.0.0.1", "[::1]"]) {
      const config = getDatabaseConfig({
        DATABASE_URL: `postgres://local_user:local_pass@${host}:5432/local_db`,
      });

      expect(config.ssl).toBe(false);
    }
  });

  it("respeita sslmode=disable e sslmode=no-verify na DATABASE_URL", () => {
    const disabled = getDatabaseConfig({
      DATABASE_URL:
        "postgresql://user:pass@ep-demo.aws.neon.tech/neondb?sslmode=disable",
    });
    expect(disabled.ssl).toBe(false);

    const noVerify = getDatabaseConfig({
      DATABASE_URL:
        "postgresql://user:pass@ep-demo.aws.neon.tech/neondb?sslmode=no-verify",
    });
    expect(noVerify.ssl).toEqual({ rejectUnauthorized: false });
  });

  it("permite sobrescrever SSL da DATABASE_URL via POSTGRES_SSL", () => {
    const forcedOff = getDatabaseConfig({
      DATABASE_URL:
        "postgresql://user:pass@ep-demo.aws.neon.tech/neondb?sslmode=require",
      POSTGRES_SSL: "false",
    });
    expect(forcedOff.ssl).toBe(false);
    expect(forcedOff.connectionString).toBe(
      "postgresql://user:pass@ep-demo.aws.neon.tech/neondb",
    );

    const forcedOn = getDatabaseConfig({
      DATABASE_URL: "postgres://local_user:local_pass@localhost:5432/local_db",
      POSTGRES_SSL: "true",
    });
    expect(forcedOn.ssl).toBe(true);
  });

  it("preserva parâmetros avançados de SSL na DATABASE_URL para o driver pg", () => {
    const url =
      "postgresql://user:pass@ep-demo.aws.neon.tech/neondb?uselibpqcompat=true&sslmode=require";
    const config = getDatabaseConfig({ DATABASE_URL: url });

    expect(config.connectionString).toBe(url);
    expect(config.ssl).toBeUndefined();
  });

  it("usa credenciais separadas quando DATABASE_URL não existe ou está vazia", () => {
    const env = {
      DATABASE_URL: "   ",
      POSTGRES_HOST: "localhost",
      POSTGRES_PORT: "5432",
      POSTGRES_USER: "ci_user",
      POSTGRES_DB: "ci_db",
      POSTGRES_PASSWORD: "ci_password",
    };

    const config = getDatabaseConfig(env);

    expect(config.connectionString).toBeUndefined();
    expect(config.host).toBe("localhost");
    expect(config.port).toBe(5432);
    expect(config.user).toBe("ci_user");
    expect(config.database).toBe("ci_db");
    expect(config.password).toBe("ci_password");
    expect(config.ssl).toBe(false);
    expect(getDatabaseName(env)).toBe("ci_db");
  });

  it("habilita SSL por padrão para host remoto em credenciais separadas", () => {
    const config = getDatabaseConfig({
      POSTGRES_HOST: "ep-demo.aws.neon.tech",
      POSTGRES_PORT: "5432",
      POSTGRES_USER: "neon_user",
      POSTGRES_DB: "neondb",
      POSTGRES_PASSWORD: "neon_password",
    });

    expect(config.ssl).toBe(true);
  });

  it("rejeita DATABASE_URL inválida sem vazar credenciais na mensagem de erro", () => {
    expect(() =>
      getDatabaseConfig({
        DATABASE_URL: "http://user:super_secret_pw@host/db",
      }),
    ).toThrow(/postgres:\/\/|postgresql:\/\//);

    let thrownMessage = "";
    try {
      getDatabaseConfig({
        DATABASE_URL: "not-a-url-super_secret_pw",
      });
    } catch (error) {
      thrownMessage = error.message;
    }

    expect(thrownMessage).toContain("DATABASE_URL");
    expect(thrownMessage).not.toContain("super_secret_pw");

    expect(() =>
      getDatabaseConfig({
        DATABASE_URL: "postgresql://user:pass@ep-demo.aws.neon.tech/",
      }),
    ).toThrow(/nome do banco/);
  });

  it("rejeita valores inválidos de POSTGRES_SSL e sslmode", () => {
    expect(() =>
      getDatabaseConfig({
        DATABASE_URL: "postgres://user:pass@localhost:5432/local_db",
        POSTGRES_SSL: "maybe",
      }),
    ).toThrow(/POSTGRES_SSL/);

    expect(() =>
      getDatabaseConfig({
        DATABASE_URL:
          "postgres://user:pass@ep-demo.aws.neon.tech/neondb?sslmode=invalido",
      }),
    ).toThrow(/sslmode/);
  });
});
