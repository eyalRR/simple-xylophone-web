# Contributing

Use Node.js 22 or later. Run the commands from the repository root.

```sh
npm ci
npm run build
npm test
npx playwright-core install chromium
npm run test:browser
```

Use `npm run dev` to build and serve the app. Use `npm run preview` to serve an existing build. Both use `127.0.0.1:8765` by default. Rebuild after changing source files and keep the same origin to access recordings made during development. Set `XYLOPHONE_PORT` when a separate preview is needed.

The browser suite serves the generated app at a subdirectory on a temporary local server. It also opens `dist/index.html` directly. Each calendar test gets a fresh browser context and sets its clock before navigation. To use an installed Google Chrome instead of the Playwright browser, set `PLAYWRIGHT_CHANNEL` to `chrome`.

For phone layout checks, add `?layout=1` to the preview URL. In landscape the overlay reports the visible viewport, the stage, side insets, and playable width as a percentage of the viewport and safe area. Include the overlay in screenshots when reporting a layout issue.

## Content maintenance

- Run `npm run import:midi -- path/to/melody.mid 0 0 120` to convert one MIDI track to the catalog format. The optional arguments are the zero-based track index, transposition in semitones, and BPM. The instrument supports C4 through C6. Review the excerpt and record the source, the contributor credits, and the distribution terms in [ATTRIBUTIONS.md](assets/ATTRIBUTIONS.md).
- Run `npm run generate:landscapes` after changing the landscape painters. The generator renders wide, tall, and thumbnail WebPs into `assets/landscapes/`. To inspect a generation before replacing the assets, pass a separate directory with `npm run generate:landscapes -- path/to/output`. Check both landscape and portrait framing.

## Bamboo valley

Keep the Blender project and reference image locally in `design/`. The browser loads the exported GLB (with named West and East nodes) and two WebP textures from `assets/landscapes/`. The build generates a matching offline copy in `dist/lake-textures.js`. Blender is only needed to edit or re-export the model.

## Release checklist

1. Run the build and both test suites. Open the generated app over HTTP and directly from disk.
2. Review the changed images, sound, and song credits. Resolve any pending redistribution terms for the content included in the public release.
3. Publish the contents of `dist/` at the existing hosted origin, keeping the `assets/` and `vendor/` paths intact. Check the deployed URL with an ordinary date and a supported holiday.
