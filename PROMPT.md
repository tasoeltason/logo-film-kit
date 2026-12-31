# The prompt

Paste everything below the line into Claude Code (or another coding agent that can run
commands and look at images). Fill in the first five lines. It works in an empty folder,
and faster inside a copy of this repo.

---

Make a 20-second logo film for a brand, entirely from code.

- Brand: [NAME]
- Website: [URL]
- Logo file: [PATH TO SVG, or "get the exact vector from the website"]
- What the brand does, in one sentence: [SENTENCE]
- My link to the brand: [I own it / I work there / fan concept]

**The idea.** The logo is an object. We see it as glass, watch a designer's cursor
construct it from geometry, see the name drawn letter by letter, then see the logo in
many materials and places, fast, before it settles into the final lockup. It should feel
like a design tool and a product film cut together: black space, thin lines, precise
labels, hard cuts on the beat.

**Before building, check that the logo fits.** Look at the real mark. It fits if it has a
clear silhouette that can be built in 3 to 6 geometric steps and still reads when
extruded. If it doesn't, stop, tell me why, and suggest what would work instead.

- If the brand only has a wordmark, use the letter it already uses as its app icon or
  favicon as the mark. In the lockup scenes show the wordmark alone, and in the ending let
  the 3D letter become the first letter of the name.
- Make sure you have the normal logo. Websites swap in holiday versions; look for the plain
  one in popups, the footer or the favicon.

**Then find two things and tell me both in a few lines** (then carry on, no need to wait):
1. The logo's hidden geometry: a shared angle, a vanishing point, repeated circles, equal
   stroke widths. If the logo is slanted, straighten it first: a simple grid often appears.
   Measure it from the vector. The construction scene is built around it.
2. One transformation only this brand could have: something from what the brand does that
   turns into the logo. (For Polymarket, a price chart peaks and becomes the zigzag in
   the mark. For Yeet, a casino, four slot reels stop on Y, E, E and T.)

If this folder contains `src/film.js`, use it as the starting point: keep the pipeline and
the scene structure, replace the logo, colors, coordinates and copy, and redesign the
construction scene, the transformation and the phone screen for this brand. If not, build
the pipeline described below.

**Timeline** (cuts on a 0.5 s grid, 120 bpm)

| Time | Scene |
|---|---|
| 0–1 | Glass logo spins on black and shrinks into a cursor |
| 1–4 | Construction: cursor drags out a base shape, corners move, guides extend, cutouts open, corners round. Real measurements as labels. Ends on the exact logo |
| 4–5 | The same logo in chrome, one full turn |
| 5–6 | Two flat color cuts: gradient logo on light, white logo on brand color |
| 6–9.5 | Logo as an outline; camera travels right as each letter is drawn with its anchor points, fills, then dims. Label the real stem widths. For a short name (6 letters or fewer), draw slower and end with the whole word in frame |
| 9.5–11 | Full lockup: white, then brand color, then inverted on a light background |
| 11–12.5 | Glass logo passes in front of the big wordmark and truly refracts it |
| 12.5–14 | Phone showing the brand's real product screen, animated, ending on a tap. If the logo appears somewhere on that screen, push into it and cut to the glass logo |
| 14–15 | Glass on brand color, then large glossy plastic on dark |
| 15–15.5 | Outline with echoing contour lines on light |
| 15.5–16.5 | The brand's own transformation into the logo |
| 16.5–17 | App icon pops in |
| 17–20 | Glass logo turns to face us, becomes flat white, name slides in, fade to black |

**How to build it**
- Use the exact vector paths of the mark and the wordmark. Never redraw or trace them.
  If you use this repo, convert them with `src/normalize.mjs` first, and see "What to change
  for a new logo" in the README.
- 3D in Blender from Python (Cycles): extrude the SVG path with a small bevel. For glass,
  add three glass shaders, one per color channel, with slightly different IOR, for color
  fringing. Light it with emissive cards the camera can't see. Turn on motion blur.
- Put the wordmark inside the 3D scene for the refraction shot. Don't fake it in 2D.
- Everything else on an HTML canvas where each frame is a pure function of time
  (`draw(t)`), captured frame by frame in headless Chrome. No real-time recording.
- If the logo is all straight lines, bevel the mesh, not the curve: curve bevels leave
  spikes on sharp corners.
- To round corners, move the bezier control points from the sharp corner to their real
  positions, so the last frame is exactly the logo.
- Match the logo's size and position across cuts between 2D and 3D.
- Phone screen: open the real product at 393 px wide and measure its layout, colors, font
  and chart style. Rebuild the moving parts in HTML. Detailed artwork can be cut from your
  own screenshots, but never show real people's usernames, faces or activity.
- If the product is a native app, needs a login or isn't available in my country, don't try
  to get around it. Use the brand's own product pictures or public posts, or ask me for
  screenshots, and tell me what you estimated.
- Sound: synthesize it in Python (numpy). Low hits on the cuts, clicks for the cursor, a
  rising note per letter, whooshes into the big cuts, bells for glass, a soft pad. No
  copyrighted music.
- Output 1920x1080, 60 fps, H.264 and AAC.

**Save render time**
- Render test stills of every 3D shot at half size and look at them before the full render.
- Render only the area around the logo, with a transparent background, and let the page
  draw the background. This made our frames about six times faster.
- Run the 3D render in the background and build the drawn scenes meanwhile (in this repo:
  `npm run film -- 3d`, then `npm run film -- 2d`).
- Don't start the opening shot with a flat logo edge-on; it opens almost black.

**Check your own work**
- Make contact sheets of frames from every scene and look at them. Fix anything too dark,
  too faint to read, cut off, or ugly halfway through a morph.
- Check that the final file has every frame, the right length and sound. Then tell me what
  you could not check, such as how the audio feels.

**Rules**
- Invented numbers, quotes or screens must be obviously invented. Never show fake data
  about a real market, person or customer.
- If I don't own the brand, call it an unofficial concept in your messages and any post text
  you write, not in the video. End on the clean logo: no disclaimers or extra text.
- Look for the brand's logo guidelines. If the film breaks them, tell me before I post it.
- Don't log in, buy, post or publish anything. Give me the video and stop.
- Credit the format: it was popularized on X by @meowdesigner ("hyperliquid.mp4").
