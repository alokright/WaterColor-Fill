# Stitch playable (test build)

A static, single-page prototype. No build step and no dependencies: `index.html` is the whole game.

## Deploy to Vercel

Option A, from the dashboard: create a new project, choose "Deploy without Git" (or drag this folder in), leave the framework preset on "Other", and leave the build command and output directory empty.

Option B, from a terminal in this folder:

    npx vercel        # preview deployment
    npx vercel --prod # production deployment

Option C, from Git: push this folder to a repository and import it in Vercel with the same settings as option A.

## Run locally

Open `index.html` in a browser, or serve the folder:

    python3 -m http.server 8080

## Screen

The stage is 9:20, the common Android portrait ratio (360 x 800 dp, 1080 x 2400 px). On a desktop it shows as a 360 x 800 phone. On a phone it fills the screen.

## Links for testers

- `?level=12` opens level 12
- `?theme=lights` switches to the String lights theme
- `?dev=1` opens the test menu on load
- `?theme=canvas` (default), `?theme=paint` or `?theme=lights` picks the theme; the choice in the test menu is remembered
- `?next=0` hides the next colours (also a switch in the test menu)
- `?dim=1` dims held tracks (off by default; also a switch in the test menu)

Example: `https://<your-app>.vercel.app/?level=19&theme=lights`

The last level played is remembered in the browser.

## In the game

- Top left: test menu (level picker, theme, and each level's settings and measured numbers)
- Top centre: level number, with a difficulty label and the 1 to 10 difficulty score
- Top right: hint and restart
- The bar under the top row shows how much of the picture is coloured

## Files

- `index.html`: the built game. This is the only file Vercel needs.
- `vercel.json`: clean URLs and no caching, so testers always get the latest build.
- `src/shell.html`, `src/logic.js`, `src/levels.json`: the sources that make up `index.html`.
- `build.py`: rebuilds `index.html` from `src/` (`python3 build.py`).
- `tools/`: the level kit. `shapes.py` draws the ten new pictures, `geo.py` works out which bead holds which track, and `levelkit.py` applies each level's settings and picks a section order for the target difficulty. `levelkit.py` has paths from the original workspace and needs them adjusted before it will run elsewhere.

## Levels

24 levels: 1 to 10 are the core curve (3 colours, then 4). 11 to 24 are two test levels for each of seven difficulty vectors: blank tracks, two spare slots, thick tracks, mixed dot counts, one outlined slot, mystery tracks, linked tracks.

Difficulty numbers are targets. The "careful script wins" figure in the test menu is measured with a scripted player, not with people.
