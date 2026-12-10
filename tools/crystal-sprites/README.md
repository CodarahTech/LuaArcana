# Crystal Sprites Generator

Renders all 12 crystals from the live full-tier 3D viewer (`#cristais [data-crystal-viewer] canvas`) with transparent backgrounds and encodes them as `280x280` WebP sprites in `public/cristais/cristal-01.webp` through `public/cristais/cristal-12.webp`.

Run:

```bash
npm run assets:crystal-sprites
```

Pass `--url http://127.0.0.1:5173/` (or `CRYSTAL_SPRITES_URL`) to capture from an already-running server.
