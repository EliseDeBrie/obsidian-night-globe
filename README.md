# Night Globe

Night Globe puts every Markdown note in an Obsidian vault on a rotating Earth-at-night globe. Notes are grouped by top-level folder. Connections come from Obsidian’s local index of links between existing notes.

## Install

1. Create `<vault>/.obsidian/plugins/night-globe/`.
2. Copy `manifest.json`, `main.js`, `styles.css`, and `earth-night.jpg` into that folder.
3. In Obsidian desktop, open **Settings → Community plugins**, refresh the installed plugins if needed, and enable **Night Globe**.
4. Use the globe icon in the ribbon or run **Night Globe: Open world globe** from the command palette.

## Controls

- Hover over a note to see its name and highlight its links on the visible side of the globe.
- Click a note to open it in a new tab.
- Drag to rotate the globe and scroll to zoom.
- Search by note name or folder path. Press Enter to open the first result.
- Use **Links** to toggle the background connections, **Draaien** to start or stop rotation, and **Reset** to restore the initial camera.

The plugin uses Obsidian’s desktop app and WebGL 2 for the Earth imagery. Notes and their links are processed locally.

Earth texture courtesy of NASA Earth Observatory, [Earth at Night / Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/).
