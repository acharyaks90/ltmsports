import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  globalIgnores([
    ".next/**",
    "drizzle/**",
    "src/app/App.tsx",
    "src/app/components/AnonymousChanges.tsx",
    "src/app/components/ProductCard.tsx",
    "src/app/components/RecommendationWidget.tsx",
    "src/app/components/figma/**",
    "src/app/components/ui/**",
  ]),
]);