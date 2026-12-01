import { mkdir, readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const output = new URL("dist/", root);
const readText = async name => (await readFile(new URL(name, root), "utf8")).replace(/\r\n/g, "\n");

const [source, texture, manifest, styles, license] = await Promise.all([
  readText("main.js"),
  readFile(new URL("earth-night.jpg", root)),
  readText("manifest.json"),
  readText("styles.css"),
  readText("LICENSE")
]);

const imagePlaceholder = "const BUNDLED_EARTH_IMAGE = null;";
if (source.split(imagePlaceholder).length !== 2) {
  throw new Error("Expected exactly one placeholder for the bundled Earth image.");
}
const bundledImage = "const BUNDLED_EARTH_IMAGE = " + JSON.stringify(texture.toString("base64")) + ";";
const attribution = "Earth texture courtesy of NASA Earth Observatory, Earth at Night / Black Marble 2016.\n"
  + "https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/";
const header = "/*!\n" + license.trimEnd() + "\n\n" + attribution + "\n*/\n";

await mkdir(output, { recursive: true });
await Promise.all([
  writeFile(new URL("main.js", output), header + source.replace(imagePlaceholder, bundledImage)),
  writeFile(new URL("manifest.json", output), manifest),
  writeFile(new URL("styles.css", output), styles),
  writeFile(new URL("LICENSE", output), license)
]);
