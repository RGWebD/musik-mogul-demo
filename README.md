# Musik Mogul redesign demo

Design concept by RGWebD. Not the official Musik Mogul website.

**The idea:** the five staff lines in the Musik Mogul logo become five playable strings that run through the whole site, from the first lesson in the living room to the main stage.

Demo: https://rgwebd.github.io/musik-mogul-demo/

## Build

```bash
node build.mjs
```

No packages to install. `build.mjs` holds the page copy and writes the finished site to `docs/`, which GitHub Pages serves. Styles, scripts, photos, fonts and video are in `src/`. Edit `src/` and `build.mjs`, never `docs/`.

## Before this becomes a real site

- Forms check their fields but send nothing. Connect them to the client's inbox or booking system.
- `noindex` and `robots.txt` keep the demo out of search. Remove both at launch.
- Change `LIVE` and `REPO` at the top of `build.mjs` to the real domain.

## Credits

- Photos, video, logo and copy source: Musik Mogul's current website.
- Globe: land outlines from Natural Earth (public domain).
- Fonts: Anybody and Instrument Sans, both SIL Open Font License.
- All sound is made in the browser with the Web Audio API. There are no samples.
