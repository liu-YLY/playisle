import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const outputDirectory = "dist";
const maxFiles = 20_000;
const maxFileBytes = 25 * 1024 * 1024;

if (!existsSync(outputDirectory)) {
  console.error("Missing dist/. Run npm run build to generate it.");
  process.exit(1);
}

const files = readdirSync(outputDirectory, {
  recursive: true,
  withFileTypes: true,
}).filter((entry) => entry.isFile());

if (files.length === 0) {
  console.error("No files in dist/. Run npm run build to generate them.");
  process.exit(1);
}

let totalBytes = 0;
let largest = { path: "", bytes: -1 };
for (const file of files) {
  const path = join(file.parentPath, file.name);
  const { size } = statSync(path);
  totalBytes += size;
  if (size > largest.bytes) largest = { path, bytes: size };
}

console.log(
  `Cloudflare assets: ${files.length} files, ${totalBytes} bytes total.`,
);
console.log(
  `Largest file: ${relative(outputDirectory, largest.path)} (${largest.bytes} bytes).`,
);

if (files.length > maxFiles) {
  console.error(`Cloudflare Workers Free allows at most ${maxFiles} files.`);
  process.exitCode = 1;
}
if (largest.bytes > maxFileBytes) {
  console.error("Cloudflare Workers allows at most 25 MiB per file.");
  process.exitCode = 1;
}
