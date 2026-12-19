# Alva Rosenqvist – gallery website

A static site: one endless walnut gallery wall you walk along by scrolling. Pausing on a work brings it forward with its details, and each available work has a private acquisition checkout.

- `data.js` – the works on the wall (title, year, medium, size, price, status, image). Keep the count a multiple of 3, one per spotlight.
- `img/` – artwork photos (`a1.jpg` …), the wall texture (`wall.jpg`) and the logo (`logo.svg`).
- `index.html`, `style.css`, `app.js` – page, styles and behaviour. No build step.

Served with GitHub Pages from the `main` branch.

## Cache-busting
`index.html` and `style.css` load files with `?v=YYYYMMDDHHMM`. Bump that value on every release so phones don't keep old copies:
`V=$(date -u +%Y%m%d%H%M); sed -i "s/?v=[0-9]*/?v=$V/g" index.html style.css`
