# Airway Lab

Airway Lab is an interactive simulation for Level 2 nursing students. It helps students practise adult tracheostomy assessment, identify equipment, and make safe care decisions.

[Open the live simulation](https://airway-lab-nicholas-athanassopoulos.pages.dev/)

## Run locally

Open `index.html` in a browser. It contains the full simulation and works offline.

## Edit and rebuild

Edit the source files in `src/`:

- `shell.html` contains the page structure.
- `design.css` contains layout, light and dark themes, and Demo guide styling.
- `content.js` contains the case, questions, feedback, and references.
- `figure.js` draws the rotatable airway model and labeling markers.
- `game.js` manages the simulation, equipment changes, and Demo guide.

From the repository root, use Node.js to rebuild the game and run the checks.

```sh
node build.mjs
node scripts/check.mjs
```

Commit the source changes and the regenerated `index.html` together. To update the live site, use Cloudflare Pages Direct Upload with a folder or ZIP containing the generated `index.html` at its root.
