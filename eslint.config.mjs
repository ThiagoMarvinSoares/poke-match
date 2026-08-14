import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Os sprites são ~1.025 URLs remotas da PokéAPI, servidas por uma CDN que
      // já entrega PNG otimizado. Passar tudo pelo otimizador do next/image
      // exigiria liberar o host em remotePatterns e cobraria uma transformação
      // por sprite sem ganho real, então aqui o <img> nativo é a escolha.
      "@next/next/no-img-element": "off",
    },
  },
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
