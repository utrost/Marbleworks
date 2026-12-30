# Marbleworks

Design a wall-mounted marble run, watch a marble try it, and download the parts for your 3D printer. The designer runs in your browser and supports IKEA SKÅDIS boards and magnetic steel walls.

[Open the designer](https://utrost.github.io/Marbleworks/) · [Browse the 24 elements](docs/elements/README.md) · [Read the specification](docs/SPECIFICATION.md)

![Desktop designer showing a vertical loop, pocket wheel, flip-letter rail and catch tray](docs/images/workspace.png)

## Try a run

1. Open the [two-rail workshop](https://utrost.github.io/Marbleworks/?example=feet) and press **Release marble**. The first straight feeds the second, and the marble comes to rest in the tray.
2. Select a straight. In **Inspector → Geometry**, change the requested incline. The inspector shows the achievable angle and the two foot heights. Open **Mount** to see where each pair of hooks goes.
3. Switch to **Front** to position pieces and **3D view** to check depth. Open **Layout checks** after moving a piece or changing its geometry.
4. Choose **Export 3MF → Selected element** to print one assembly. Choose **Individual designs** for quantities or **Packed build plates** for printer-sized layouts. Open the files in your slicer and select your printer, material and supports.

On a phone, tap **Library** to search and add an element. The designer returns to **Wall** with the piece selected. Tap **Inspector** to edit it.

![Phone library showing searchable, labeled element previews](docs/images/mobile-library.png)

## Build your own wall

Use the project menu to create a blank wall, then open **Project settings** for board dimensions, printer volume, marble size and mounting fit. A new wall starts with one 760 × 560 mm SKÅDIS panel, universal feet, a 220 × 220 × 250 mm printer and 16 mm marbles.

The element library shows the functional pieces on their own. Use **Mounts** on the wall to see the separate hardware in gray. Under **Export 3MF**, select **Element without mounts** or **Mounts only** to print just that group. The [element audit](docs/ELEMENT-AUDIT.md) lists measured installed heights for every part.

A straight has a symmetric grip edge. Swapping the high and low feet reverses its incline. The [first-print fit kit](https://utrost.github.io/Marbleworks/feet/fit-kit.zip) includes two 200 mm rails and feet for trying 0, 3 and 6 mm offsets. Check hook seating, clip fit and a slow marble crossing the rail seam on your board before printing a full run.

The browser autosaves changes on this device. Choose **Save project file** and share the JSON to give someone your editable layout. Example links open that example’s own browser save.

## Example runs

| Open | What to try |
| --- | --- |
| [Universal feet workshop](https://utrost.github.io/Marbleworks/?example=feet) | Reverse an incline and inspect the support heights. |
| [4 × 2 wall](https://utrost.github.io/Marbleworks/?example=panels) | Follow the straight across A1 and B1. Tap a panel label to zoom and inspect its slots. |
| [Switchyard race](https://utrost.github.io/Marbleworks/?example=switchyard) | Release two marbles through an alternating turnout into separate catch trays. |
| [Wall-side clip trial](https://utrost.github.io/Marbleworks/?example=sidegrip) | Inspect the wall-facing buttons in **Inspector → Mount**, then try the [80 mm rail and two-foot fit kit](https://utrost.github.io/Marbleworks/feet/wall-side-fit-kit.zip). |
| [Single-row run](https://utrost.github.io/Marbleworks/?example=row) | A start cup, lane shift, arch tunnel and catch tray use the same slot row. [Download the packed plates](https://utrost.github.io/Marbleworks/feet/single-row-run-plates.zip). |
| [Pegboard Grand Prix](https://utrost.github.io/Marbleworks/?example=grandprix) | Lift the simulated starting gate and see which lane latches the finish flag. |
| [Loop and letters](https://utrost.github.io/Marbleworks/?example=stunts) | Follow a marble around the loop, through a pocket wheel and past a hinged letter tile. |
| [Valley run](https://utrost.github.io/Marbleworks/?example=valley) | Roll through a dip, a depth-changing lane shift and an arch tunnel. |

## Run locally

Use Node.js 22.12 or newer and npm in the project directory.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. To serve a production build locally, run `npm run build` followed by `npm run preview`. The production site in `dist/` includes the documentation, screenshots, print downloads and WebAssembly modules.

For a systemd user service, `deploy/marbleworks.service` serves the production build on loopback port 4173. It assumes a checkout at `~/Marbleworks`. A local service override can set `WorkingDirectory` and `MARBLEWORKS_BIND` for another checkout or a Tailscale address.

## Development checks

```sh
npm test
npm run build
npx playwright install firefox
npm run test:responsive
```

The geometry suite exercises all 24 families, connections, mounting, simulation, packing and exports. The browser checks cover small phones, landscape, tablet and desktop layouts.

After changing a model, run `npm run docs:catalog` to refresh its parameter table. With the app running locally, use `npm run docs:screens -- http://localhost:5173/` to recapture the screenshots. The guide and specification are rendered from the repository Markdown during the site build.

Marbleworks is licensed under the GNU Affero General Public License v3.0. [License](https://github.com/utrost/Marbleworks/blob/main/LICENSE)
