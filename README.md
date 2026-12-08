# Welcome to Amir’s Room (15 m² · Frankfurt am Main)

An intimate, handcrafted interactive room website (with a live **2D Storybook** / **3D Cozy Dollhouse** switch) mapped 1:1 from Amir's real Frankfurt Altbau layout (`altbau-room.glb`)—built with warm storybook visuals, live Frankfurt time-of-day atmosphere, seamless Persian (RTL) + German + English diary typography, live animated TV cartoons + Letterboxd/Bingers integration, and tactile physical-artifact overlays.

## Quick Start

```bash
npm install
npm run dev
```

## Updating Your Personal Content (No Code Required)

All personal content lives cleanly under `src/content/`:

- **Diary (`src/content/diary/*.md`)**: Add or edit Markdown files with YAML frontmatter (`lang: fa | de | en`, `kind: poem | note`, optional `persianDate`). Use `::beyt::` followed by `First hemistich | Second hemistich` for traditional Persian two-column poetry formatting.
- **Turntable (`src/content/tracks.json`)**: Update song titles, stories, sleeve colors, and drop real `.mp3`/`.ogg` files into `public/audio/` (set `"audioUrl": "/audio/your-song.mp3"`). Without an `audioUrl`, each record plays a bespoke warm analog Web Audio motif with vinyl crackle.
- **Photo Wall (`src/content/photos.json`)**: Drop real photos into `public/photos/` and set `"imageUrl": "/photos/example.jpg"`. Each photo has a front caption and a flippable `backNote`.
- **TV / Cinema (`src/content/films.json`, `src/content/series.json`, `src/content/mediaProfiles.json`)**: Edit favorite VHS tapes, starter Bingers series, default live TV cartoon channel (`"cat-mouse"` or `"spiderman"`), and bake in your permanent `letterboxdUsername` (pulls live RSS posters, star ratings, and diary entries) and `bingersUsername` (or import a Bingers CSV export directly inside the TV overlay).
- **Telescope (`src/content/curiosity.json`)**: Edit celestial objects, sky coordinates, big questions, and reflections.
