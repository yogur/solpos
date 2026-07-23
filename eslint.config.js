import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  { ignores: ["dist/**", "coverage/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  // Config/tooling files are not part of the typed program; lint them untyped.
  {
    files: ["*.config.{js,ts}", "scripts/**/*.mjs"],
    ...tseslint.configs.disableTypeChecked,
  },
  prettier,
);
