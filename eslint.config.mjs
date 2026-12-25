import { existsSync, readdirSync } from "node:fs";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import importPlugin from "eslint-plugin-import";

/** Slice isolation that auto-covers folders created later. Guarded: the directories do not
 *  exist in commit 1, and readdirSync on a missing path throws ENOENT and kills the config. */
const slices = (root) =>
  existsSync(root)
    ? readdirSync(root, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => `./${root}/${d.name}`)
    : [];

/** architecture §1.4 — the wall clock is a parameter, never an ambient read. Shared because
 *  flat config REPLACES a rule's options rather than merging them: any later object that also
 *  sets `no-restricted-syntax` must re-state these or it silently unbans them. */
const ambientReads = [
  {
    selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
    message: "Use clock.now(). Date.now() fails prerender under cacheComponents.",
  },
  {
    selector: "NewExpression[callee.name='Date'][arguments.length=0]",
    message: "Use clock.now().",
  },
  {
    selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
    message: "Use the seeded noise() PRNG in lib/api/mock/engine/rng.",
  },
  {
    selector: "CallExpression[callee.object.name='crypto'][callee.property.name='randomUUID']",
    message: "Use nid() in an event handler, never during render.",
  },
  {
    selector: "MemberExpression[property.name=/^toLocale(String|DateString|TimeString)$/]",
    message: "Unpinned locale → hydration mismatch. Use lib/format/*.",
  },
];

const primitiveClassNames = {
  selector:
    "JSXAttribute[name.name='className'] Literal[value=/\\b(btn|box|tile|chip|tag|dot|kv|seg|spin|ic|who|note|bar|tline|ubars)\\b/]",
  message: "Primitive class names are owned by the kit components. Use the component.",
};

const ambientReadExemptions = [
  "lib/clock.ts",
  "lib/format/**",
  "lib/api/mock/**",
  "scripts/**",
  "**/__tests__/**",
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // The reference HTML lives in temp/, not docs/reference/ — see deviations.md 2026-12-25.
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "temp/**"]),

  // ── 1. Layer direction + surface isolation, on REAL file paths ────────────────
  {
    plugins: { import: importPlugin },
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            { target: "./lib", from: ["./app", "./components", "./features"] },
            { target: "./components", from: ["./app", "./features"] },
            { target: "./features/site", from: ["./features/console"] },
            { target: "./features/console", from: ["./features/site", "./features/auth"] },
            ...slices("features/console").map((t) => ({
              target: t,
              from: "./features/console",
              // A slice may import itself and the four shared layers. Deduped because for
              // `features/console/kit` the self-reference and `./kit` are the same string, and
              // ESLint rejects duplicate items in this array outright.
              except: [
                ...new Set([
                  t.replace("./features/console", "."),
                  "./kit",
                  "./overlays",
                  "./providers",
                  "./shell",
                ]),
              ],
              message:
                "Cross-slice import. Go down a layer (features/console/kit or lib/) instead.",
            })),
          ],
        },
      ],
      "import/no-cycle": ["error", { maxDepth: 6, ignoreExternal: true }],
      // Import order IS CSS cascade order. Never auto-sort.
      "sort-imports": "off",
      "import/order": "off",
    },
  },

  // ── 2. The seam ───────────────────────────────────────────────────────────────
  {
    ignores: ["lib/api/index.ts", "lib/api/**/__tests__/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/lib/api/mock/*", "@/lib/api/http/*", "**/api/mock/**", "**/api/http/**"],
              message: "Import the seam: `import { api } from '@/lib/api'`.",
            },
          ],
        },
      ],
    },
  },

  // ── 3. The #1 cacheComponents build-breaker + locale hydration ────────────────
  {
    ignores: ambientReadExemptions,
    rules: { "no-restricted-syntax": ["error", ...ambientReads] },
  },

  // ── 4. Primitive class names are owned by the kits ────────────────────────────
  {
    files: ["app/**/*.tsx", "features/**/*.tsx"],
    ignores: ["features/*/kit/**", "components/kit/**", "**/__tests__/**"],
    rules: { "no-restricted-syntax": ["error", ...ambientReads, primitiveClassNames] },
  },

  // ── 5. Segment exports that ERROR under cacheComponents ───────────────────────
  {
    files: ["app/**/{page,layout,template,default}.tsx", "app/**/route.ts"],
    rules: {
      "no-restricted-exports": [
        "error",
        {
          restrictedNamedExports: [
            "dynamic",
            "revalidate",
            "fetchCache",
            "runtime",
            "dynamicParams",
            "experimental_ppr",
          ],
        },
      ],
    },
  },

  {
    rules: {
      "react-hooks/exhaustive-deps": "error",
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
]);

export default eslintConfig;
