# Grand Budapest: The Hotel is the Film

A scroll-driven website that shows *The Grand Budapest Hotel* (Wes Anderson, 2014) as a cross-section of the hotel. Each floor is one part of the film. Each room is one scene. You scroll, and an elevator takes you from floor to floor.

**Live site:** https://ahmetkorkmaz3.github.io/grand-budapest/

## What it does

- Brings the language of the film to the web: aspect ratio per era, strict symmetry, and camera moves.
- The frame changes its aspect ratio when the era changes: 2.39:1 for 1968 and 1.37:1 for 1932. The palette changes at the same time.
- Uses four transitions only: **ratio**, **zoom**, **whipPan**, and **elevator**.
- Scroll controls the full tour (31 stops). Each transition follows the scroll position, and scrolling back plays it in reverse.
- Floor order: lobby (1968) → Part 1–5 (1932) → lobby.

## Controls

| Input | Action |
| --- | --- |
| Scroll | Ride the tour |
| ↑ ↓ ← → | Go to the next or previous stop |
| ‹ › buttons, horizontal swipe | Go to the next or previous room |
| Floor dial | Go to a floor |
| Click a room cell | Go to that room |
| Esc | Go back to the floor section |
| G | Show the framing grid (center axis, thirds, ratio) |

The site supports keyboard navigation and `prefers-reduced-motion` (all transitions become short fades).

## Tech

- Vite and vanilla TypeScript, one page
- GSAP for the scroll-linked transitions
- Plain CSS with custom properties for the palettes
- GitHub Pages deploy through GitHub Actions on each push to `main`

## Run locally

```bash
npm install
npm run dev
```

Build and preview the production version:

```bash
npm run build
npm run preview
```

## Project layout

| Path | Content |
| --- | --- |
| `src/hotel.ts` | Floors and rooms (data) |
| `src/scenes.ts` | Scene text for each room |
| `src/eras.ts`, `src/palettes.ts` | Aspect ratios and color palettes |
| `src/elevator.ts`, `src/transitions.ts` | Tour and transitions |
| `src/assets.manifest.ts` | Image keys and alt text |
| `public/assets/` | Images |

## Rights

This is a non-commercial fan project. *The Grand Budapest Hotel*, its stills, logos, and music belong to their owners.
