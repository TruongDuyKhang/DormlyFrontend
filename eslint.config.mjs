import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Redundant libraries banned across the entire codebase (see CONVENTION.md §3).
// Enforced via `no-restricted-syntax` so subpath imports (e.g. `antd/es/...`, `chart.js/auto`)
// are blocked at `error` everywhere without conflicting with scoped `no-restricted-imports` rules.
const BANNED_LIBRARY_SYNTAX_RULES = [
  {
    selector: "ImportDeclaration[source.value=/^antd(\\/|$)/]",
    message:
      "Do not import `antd`. Use shadcn/Radix UI primitives from `@/_components/ui/` (see CONVENTION.md §3).",
  },
  {
    selector: "ImportDeclaration[source.value=/^react-router-dom(\\/|$)/]",
    message:
      "Do not import `react-router-dom`. Use Next.js App Router (`next/navigation`, `next/link`) (see CONVENTION.md §3).",
  },
  {
    selector: "ImportDeclaration[source.value=/^react-toastify(\\/|$)/]",
    message:
      "Do not import `react-toastify`. Use `sonner` for toast notifications (see CONVENTION.md §3).",
  },
  {
    selector: "ImportDeclaration[source.value=/^chart\\.js(\\/|$)/]",
    message:
      "Do not import `chart.js`. Use `recharts` for charts and analytics visualizations (see CONVENTION.md §3).",
  },
  {
    selector: "ImportDeclaration[source.value=/^@phosphor-icons\\/react(\\/|$)/]",
    message:
      "Do not import `@phosphor-icons/react`. Use `lucide-react` (or Radix icons) (see CONVENTION.md §3 & skills/design-system.md).",
  },
];

// Direct HTTP client imports disallowed in UI/route layers — API calls must go through `src/services/**`.
const DIRECT_AXIOS_IMPORTS = [
  {
    name: "axios",
    message:
      "Do not import `axios` directly outside `src/services/**` and `src/lib/axios.ts`. Route API calls through domain services (see CONVENTION.md §1–§2).",
  },
  {
    name: "@/lib/axios",
    message:
      "Do not import `@/lib/axios` directly outside `src/services/**`. Route API calls through domain services (see CONVENTION.md §1–§2).",
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Node utility scripts (CJS):
    "scripts/**",
  ]),
  {
    files: ["src/**/*.{ts,tsx,js,jsx}"],
    rules: {
      "no-restricted-syntax": ["error", ...BANNED_LIBRARY_SYNTAX_RULES],
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      // Pre-existing legacy technical debt (see CONVENTION.md §6):
      // Kept as `warn` so `npm run lint` serves as a clean pre-push/CI gate
      // while legacy files are incrementally migrated. Do not introduce new occurrences.
      "@typescript-eslint/no-explicit-any": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/static-components": "warn",
      "react-hooks/immutability": "warn",
      "react/no-unescaped-entities": "warn",
      "prefer-const": "warn",
    },
  },
  {
    // Hard boundary: shared/UI components must NEVER import axios directly (0 existing violations).
    files: ["src/_components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { paths: DIRECT_AXIOS_IMPORTS }],
    },
  },
  {
    // Soft boundary (warn) while legacy feature-local services/hooks inside `src/app/**`
    // are migrated to `src/services/**` (see CONVENTION.md §6).
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["warn", { paths: DIRECT_AXIOS_IMPORTS }],
    },
  },
]);

export default eslintConfig;
