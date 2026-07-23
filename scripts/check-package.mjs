import { execFileSync } from "node:child_process";
import console from "node:console";
import { readFileSync, readdirSync, rmSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const temporaryDirectory = join(root, ".tmp");
const npmCache = join(temporaryDirectory, "npm-cache");
const npmCli = process.env.npm_execpath;

if (npmCli === undefined) {
  throw new Error("npm_execpath is required to verify the package");
}

const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const expectedExports = {
  ".": {
    types: "./dist/index.d.ts",
    default: "./dist/index.js",
  },
};

if (JSON.stringify(packageJson.exports) !== JSON.stringify(expectedExports)) {
  throw new Error("package exports must expose only the documented root entry point");
}

if (JSON.stringify(packageJson.files) !== JSON.stringify(["dist", "doc"])) {
  throw new Error("package files must contain only dist and doc");
}

const sourceModules = readdirSync(join(root, "src"))
  .filter((name) => name.endsWith(".ts"))
  .map((name) => basename(name, ".ts"));
const expectedFiles = new Set([
  "LICENSE",
  "README.md",
  "package.json",
  "doc/api.md",
  "doc/conformance.md",
  "doc/delta-t.md",
  "doc/mathematical-procedure.md",
]);
const documentationFiles = [...expectedFiles].filter(
  (path) => path === "README.md" || path.startsWith("doc/"),
);

for (const moduleName of sourceModules) {
  for (const extension of [".d.ts", ".d.ts.map", ".js", ".js.map"]) {
    expectedFiles.add(`dist/${moduleName}${extension}`);
  }
}

for (const documentationFile of documentationFiles) {
  const content = readFileSync(join(root, documentationFile), "utf8");

  for (const forbiddenPattern of [
    /\bC comparison\b/i,
    /\bJava comparison\b/i,
    /\bspa\.[ch]\b/i,
    /solarpositioning/i,
  ]) {
    if (forbiddenPattern.test(content)) {
      throw new Error(`${documentationFile} exposes an internal comparison reference`);
    }
  }

  for (const match of content.matchAll(/\]\(([^)]+)\)/g)) {
    const target = match[1];

    if (/^(?:https?:|mailto:|#)/.test(target)) {
      continue;
    }

    const targetPath = target.split("#", 1)[0];
    const packagePath = relative(
      root,
      resolve(dirname(join(root, documentationFile)), targetPath),
    ).replaceAll("\\", "/");

    if (!expectedFiles.has(packagePath)) {
      throw new Error(`${documentationFile} links to unpackaged file ${target}`);
    }
  }
}

let packOutput;

try {
  packOutput = execFileSync(
    process.execPath,
    [npmCli, "pack", "--dry-run", "--json", "--ignore-scripts"],
    {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, npm_config_cache: npmCache },
    },
  );
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}

const [packResult] = JSON.parse(packOutput);
const actualFiles = new Set(packResult.files.map(({ path }) => path));
const missingFiles = [...expectedFiles].filter((path) => !actualFiles.has(path));
const unexpectedFiles = [...actualFiles].filter((path) => !expectedFiles.has(path));

if (missingFiles.length > 0 || unexpectedFiles.length > 0) {
  throw new Error(
    [
      missingFiles.length > 0 ? `missing: ${missingFiles.join(", ")}` : undefined,
      unexpectedFiles.length > 0 ? `unexpected: ${unexpectedFiles.join(", ")}` : undefined,
    ]
      .filter(Boolean)
      .join("; "),
  );
}

for (const moduleName of sourceModules) {
  const sourceMap = JSON.parse(readFileSync(join(root, "dist", `${moduleName}.js.map`), "utf8"));

  if (!Array.isArray(sourceMap.sourcesContent) || sourceMap.sourcesContent.length === 0) {
    throw new Error(`dist/${moduleName}.js.map must embed its TypeScript source`);
  }
}

const publicDeclarations = readFileSync(join(root, "dist", "index.d.ts"), "utf8");

for (const privateName of ["CivilDayBounds", "Heliocentric", "Julian", "Temporal", "Topocentric"]) {
  if (publicDeclarations.includes(privateName)) {
    throw new Error(`dist/index.d.ts exposes private name ${privateName}`);
  }
}

const runtimeExports = Object.keys(
  await import(new URL("../dist/index.js", import.meta.url)),
).sort();
const expectedRuntimeExports = [
  "SolarCalculationError",
  "calculateDailySolarEvents",
  "calculateSolarPosition",
  "estimateDeltaTSeconds",
];

if (JSON.stringify(runtimeExports) !== JSON.stringify(expectedRuntimeExports)) {
  throw new Error(`unexpected runtime exports: ${runtimeExports.join(", ")}`);
}

console.log(
  `Verified ${packResult.name}@${packResult.version}: ${actualFiles.size} intended package files.`,
);
