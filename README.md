# Doppler Coffee website

Website for Doppler Coffee, G-21 Kamla Marg, C-Scheme, Jaipur: the café site (home, menu, the bar, shop, book a space, about, contact), a staff dashboard (`admin.html`) and a phone-frame preview (`phone.html`).

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
```

Built with Vite, React 19 and TypeScript. Pages use hash routing (`#/menu`, `#/shop` …). The site and the dashboard share data through `localStorage` (`src/store.ts`) until a real backend (Shopify, booking, payments) is connected.

## Home hero: the latte pour

`src/pourHero.ts` is a WebGL compositor over a top-down photo of a cup (`public/img/pour-cup.jpg`, phones load `pour-cup-sm.jpg`). A milk jug cut-out (`public/img/pour-jug.webp`) moves across the cup as you scroll. Each ring of milk bunches up ahead of the jug and stretches out behind it (the Doppler effect), and the finished latte art is the Doppler tree-ring logo (`src/logoRings.json`).

To swap in a real photo of the café's cup:

1. Save it as `public/img/pour-cup.jpg` (about 4096 px wide) and a 1600 px copy as `pour-cup-sm.jpg`.
2. Run `python3 t/findcoffee.py public/img/pour-cup.jpg` and copy the numbers into `PHOTO.coffee` and `PHOTO.aspect` in `src/pourHero.ts`.
3. For a new jug, run `python3 t/cutout.py <jug photo> <out.png>`, then set `JUG.spout` (the lowest opaque point) and `JUG.aspect` in `src/App.tsx`.

## Liquid physics

`src/fluid.ts` is a small GPU fluid solver (stable fluids, the same scheme as Pavel Dobryakov's MIT-licensed [WebGL Fluid Simulation](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation)) running on the coffee's surface. The falling stream and the jug's wiggle push the liquid, milk swirls in and sinks as a caramel cloud, and the logo's rings ride on the flow before settling. The jug drains as it pours: `pour-jug.webp` (full) sits over `pour-jug-empty.webp`, masked back towards the spout.

## Notes

- Photos marked as placeholders (the hero cup and jug, the iced americano) are AI-generated stand-ins until the café shoot.
- Shop prices and stock are placeholders until the real catalogue is confirmed.
- `public/menu.pdf` is generated from `src/data.ts` with `node --experimental-strip-types t/menupdf.mjs`. Run it again whenever the menu changes.
- `t/` holds Playwright checks (`pages.cjs`, `axe.cjs`, …) that expect a built copy served on `localhost:4180`.
