# logo-film-kit

A 20-second logo film made entirely from code: 3D glass and chrome, a logo constructed
from its own geometry, a wordmark drawn letter by letter, a working phone screen, and
synthesized sound.

[![Preview of the Polymarket concept film](example/preview.gif)](example/polymarket.mp4)

The example in this repo is an **unofficial** concept film for Polymarket.
[Watch the full video with sound](example/polymarket.mp4).

## Make one for your brand

Open this folder in [Claude Code](https://claude.com/claude-code) (or another coding agent), then paste the prompt
from **[PROMPT.md](PROMPT.md)** with your brand filled in.

You can't just swap the logo file. The construction scene is drawn around the exact
geometry of one logo, so it has to be redesigned for each brand. The prompt tells the agent
how to do that.

## Build the example

You need [Blender](https://www.blender.org) 5, Node 20 or newer, Google Chrome and ffmpeg.

```bash
npm install
```

```bash
npm run preview
```

```bash
npm run film
```

To redo only part of it, add `-- 3d` (3D frames only) or `-- 2d` (everything else, reusing
the 3D frames), for example `npm run film -- 2d`.

`preview` makes a rough 15 fps version. `film` makes the full 1080p, 60 fps version; on an
Apple M4 the 3D frames took roughly 15 minutes. If Blender isn't found, set `BLENDER` to
the path of its executable. Tested on macOS only.

## How it works

| File | What it does |
|---|---|
| `src/logo.svg` | Exact logo paths: first the wordmark, then the mark |
| `src/normalize.mjs` | Converts any SVG path to the few commands the kit reads |
| `src/scene3d.py` | Six Blender shots: glass, chrome, plastic, refraction over the wordmark |
| `src/film.js` | Every drawn scene and the edit. `draw(t)` returns the frame at time `t` |
| `src/build.mjs` | Writes the page, including the phone screen |
| `src/capture.mjs` | Saves frames through headless Chrome |
| `src/sound.py` | Synthesizes the soundtrack |
| `make.mjs` | Runs everything and encodes the video |

To look at single moments while editing, once the 3D frames exist:

```bash
node src/capture.mjs stills 2.6,8.4,13.6 stills
```

## What to change for a new logo

- **`src/logo.svg`**: two paths, wordmark first. Convert the brand's file with
  `node src/normalize.mjs raw.svg > src/logo.svg`; the build stops if it finds commands it
  can't read.
- **`src/scene3d.py`**: brand colors, the centers passed to `curve(...)`, the scale `K`,
  the bevel, the camera values and the crop area of each shot.
- **`src/film.js`**: colors, the letter table `LET`, the construction scene, the
  brand's own transformation and the phone animation.
- **`src/build.mjs`**: the phone screen.
- **`src/sound.py`**: timings are typed in by hand, so update them when a scene changes.

Tried on two other logos so far, Yeet and Linear. Each needed roughly half of `film.js`
rewritten.

## Credits and licence

- The format was popularized on X by [@meowdesigner](https://x.com/meowdesigner/status/2137564246590230911)
  (hyperliquid.mp4). This is an independent recreation and contains none of their files.
- The code is MIT licensed. The Polymarket name, logo and interface design belong to
  Polymarket and are **not** covered by that licence. This project is not affiliated with
  or endorsed by Polymarket. The market, odds and volume shown in the film are invented.
