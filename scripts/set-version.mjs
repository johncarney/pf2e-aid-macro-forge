/**
 * Set the module's version in package.json and static/module.json, and point the manifest's download link at that
 * version's release zip.
 *
 * Usage: node scripts/set-version.mjs <version>   (a leading "v", as in a tag name, is ignored)
 */
import fs from "node:fs";
import path from "node:path";

const version = process.argv[2]?.replace(/^v/, "");
if (!version || !/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) {
  console.error(
    `Usage: node scripts/set-version.mjs <version>, such as 1.2.3 or v1.2.3 (got "${process.argv[2] ?? ""}")`,
  );
  process.exit(1);
}

const root = path.resolve(import.meta.dirname, "..");
const update = (file, change) => {
  const json = JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
  change(json);
  fs.writeFileSync(path.join(root, file), `${JSON.stringify(json, null, 2)}\n`);
};

update("package.json", (pkg) => {
  pkg.version = version;
});
update("static/module.json", (manifest) => {
  manifest.version = version;
  manifest.download = `${manifest.url}/releases/download/v${version}/module.zip`;
});
console.log(`Set version ${version}`);
