# Panis Studio

[Open Panis](https://thircuir-gif.github.io/bread/) · [Start with a croissant](https://thircuir-gif.github.io/bread/?bread=croissant) · [Start with square toast](https://thircuir-gif.github.io/bread/?bread=mie)

A browser-based generator for breads for slip casting: croissants, pain de mie, baguettes, sourdough, brioche, pretzels, buns, baozi and more, whole, halved, sliced or split open, with crust, crumb and hand scoring.

It also plans the plaster molds, estimates print weight and cost, and exports files for 3D printing, scaled for shrinkage.

Made by Jeremie Thircuir for jade porcelain work in Jingdezhen.

Open `index.html` in a recent desktop browser with an internet connection. Everything runs in the page; designs are saved in your browser and exports download to your computer.

## Pain de mie

Choose **Bread → Pain de mie** for a flat 100 × 100 × 14 mm slice with a fine crumb on both faces. **Square side** sets both dimensions. Adjust thickness and crumb under **Cut**, or switch to a whole or half loaf under **Bread**. Toasting changes the colour in Bread view. The crumb is part of the exported geometry.

## Updating Panis

Run `node --test tests/*.test.cjs` before publishing. For an Atelier build, run `python3 tools/sync-atelier.py /path/to/Atelier.app` before signing the bundle. Repeat with `--check` to verify parity. The bridge, local dependencies and Atelier styles stay in the bundle.

Copyright © 2026 Jeremie Thircuir. All rights reserved. See [LICENSE](LICENSE).
