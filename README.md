# Night Globe

Night Globe puts every Markdown note in an Obsidian vault on a rotating Earth-at-night globe. Colored folders form their own clusters. Other notes are grouped by top-level folder. Connections come from Obsidian’s local index of links between existing notes.

## Install

1. Create `<vault>/.obsidian/plugins/night-globe/`.
2. Copy `manifest.json`, `main.js`, `styles.css`, and `earth-night.jpg` into that folder.
3. In Obsidian desktop, open **Settings → Community plugins**, refresh the installed plugins if needed, and enable **Night Globe**.
4. Use the globe icon in the ribbon or run **Night Globe: Open world globe** from the command palette.

## Controls

- Hover over a note to see its name and backlink count and highlight its links on the visible side of the globe.
- Click a note to open it in a new tab.
- Notes referenced by more distinct notes appear as larger points, like in Obsidian’s Graph view.
- Drag to rotate the globe and scroll to zoom.
- Search by note name or folder path. Press Enter to open the first result.
- Use **Links** to toggle the background connections, **Rotate** to start or stop rotation, and **Reset** to restore the initial camera.

## Path colors

When [Color Folders and Files](https://github.com/Mithadon/obsidian-color-folders-files) is enabled, Night Globe automatically reads its folder and file colors. A folder color applies to notes under that folder. Changes to the sidebar colors appear within a few seconds while the globe is open.

Open **Settings → Night Globe → Add rule** to add a color rule for a vault-relative path. A folder rule includes its subfolders. A rule for an individual note uses its full path including the `.md` extension and keeps the note in its folder cluster. You can also paste an Obsidian-style `path:"Work/Projects"` expression. The most specific matching rule wins, with a manual rule taking priority for the same path. Links between notes of the same color use that color, and hovering over a colored note highlights its direct links in that color.

The plugin uses Obsidian’s desktop app and WebGL 2 for the Earth imagery. Notes and their links are processed locally.

Earth texture courtesy of NASA Earth Observatory, [Earth at Night / Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/).
