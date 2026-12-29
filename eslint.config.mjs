import { defineConfig, globalIgnores } from "eslint/config";
import js from "@eslint/js";
import vitest from "@vitest/eslint-plugin";
import nextVitals from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier/flat";

const NO_MOCKS_MESSAGE =
  "Mocks não são permitidos nos testes (AGENTS.md): use o servidor Next.js e o PostgreSQL reais.";

const eslintConfig = defineConfig([
  {
    files: ["**/*.{js,mjs,cjs,jsx}"],
    plugins: { js },
    extends: ["js/recommended"],
  },
  ...nextVitals,
  {
    files: ["tests/**/*.{js,mjs,cjs,jsx}"],
    plugins: { vitest },
    rules: {
      ...vitest.configs.recommended.rules,
      "vitest/no-mocks-import": "error",
      "vitest/no-restricted-vi-methods": [
        "error",
        {
          mock: NO_MOCKS_MESSAGE,
          doMock: NO_MOCKS_MESSAGE,
          mockObject: NO_MOCKS_MESSAGE,
          importMock: NO_MOCKS_MESSAGE,
          fn: NO_MOCKS_MESSAGE,
          spyOn: NO_MOCKS_MESSAGE,
          stubGlobal: NO_MOCKS_MESSAGE,
          stubEnv: NO_MOCKS_MESSAGE,
          mocked: NO_MOCKS_MESSAGE,
        },
      ],
    },
  },
  prettier,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
