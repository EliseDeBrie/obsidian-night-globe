# Night Globe

Explore your [Obsidian](https://obsidian.md/) vault on a rotating globe rendered with NASA’s Earth-at-night imagery. Every Markdown note is a point of light. Notes with more backlinks appear bigger, and colored folders form clusters.

Night Globe runs in Obsidian Desktop and uses WebGL 2 to render the globe. It reads notes and links locally in your vault.

## Install

Open the [Night Globe listing](https://community.obsidian.md/plugins/night-globe) and select **Add to Obsidian**, then install and enable the plugin in Obsidian Desktop. Click the globe icon in the ribbon or run **Night Globe: Open world globe** from the command palette.

### Manual installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the same [GitHub release](https://github.com/EliseDeBrie/obsidian-night-globe/releases/latest).
2. Put the three files in `.obsidian/plugins/night-globe/` inside your vault.
3. In Obsidian Desktop, go to **Settings → Community plugins**, refresh the installed plugins if needed, and enable **Night Globe**.

To update a manual installation, replace `main.js`, `manifest.json`, and `styles.css` with the files from the new release. Disable and re-enable Night Globe to reload it. Your saved color rules stay in your vault.

## Explore

- Hover over a note to see its title, backlink count, and visible connections. Click the point to open the note.
- Drag to turn the globe and scroll to zoom. Use **Rotate** for continuous rotation and **Reset** to return to the starting view.
- Search by note name or folder path. Press Enter to open the first result.
- Use **Links** to toggle background connections. Direct links still light up when you hover over a note.

## Folder colors

Night Globe automatically uses your colors from [Color Folders and Files](https://github.com/Mithadon/obsidian-color-folders-files) when that plugin is enabled. Each colored folder gets its own cluster. A file-specific color changes the point’s color while keeping it in its folder cluster.

To set your own colors, open **Settings → Night Globe → Add rule**. Enter a vault-relative folder path or a full note path ending in `.md`. You can also paste a rule such as `path:"Work/Projects"`. The most specific path wins, and a manual rule takes priority when the path is the same.

## Build from source

Run `npm ci` and `npm run build` in the repository root. The build writes `main.js`, `manifest.json`, `styles.css`, and `LICENSE` to `dist/`. The built JavaScript includes the Earth texture, so an installation from the release needs only the three plugin files.

To verify a downloaded release asset with [GitHub CLI](https://cli.github.com/), run `gh attestation verify main.js --repo EliseDeBrie/obsidian-night-globe`. The same command works for `manifest.json` and `styles.css`.

## License and credits

The plugin code is licensed under the [MIT License](LICENSE).

Earth imagery courtesy of NASA Earth Observatory. [Earth at Night / Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/)
