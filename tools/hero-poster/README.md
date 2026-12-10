# Hero Poster Generator

Captures the live 3D Hero scene in both desktop landscape (`1600x900`) and mobile portrait (`390x844` @ 2x) after entering in silence, waiting for the intro/ember/smoke to settle, and hiding UI overlays, then writes:

- `src/assets/hero/hero-1600.webp`, `src/assets/hero/hero-1024.webp`, `src/assets/hero/hero-640.webp`
- `src/assets/hero/hero-portrait-780.webp`, `src/assets/hero/hero-portrait-390.webp`

Run:

```bash
npm run assets:hero-poster
```

Pass `--url http://127.0.0.1:5173/` (or `HERO_POSTER_URL`) to capture from an already-running server instead of starting a local Vite server.
