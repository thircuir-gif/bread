# Panis Studio

[Open Panis](https://thircuir-gif.github.io/bread/) · [Start with a croissant](https://thircuir-gif.github.io/bread/?bread=croissant) · [Start with square toast](https://thircuir-gif.github.io/bread/?bread=mie)

A browser-based generator for breads for slip casting: croissants, pain de mie, baguettes, sourdough, brioche, pretzels, buns, baozi and more, whole, halved, sliced or split open, with crust, crumb and hand scoring.

It also plans the plaster molds, estimates print weight and cost, and exports files for 3D printing, scaled for shrinkage.

Made by Jeremie Thircuir for jade porcelain work in Jingdezhen.

Open `index.html` in a recent desktop browser with an internet connection. Everything runs in the page; designs are saved in your browser and exports download to your computer.

## Pain de mie

Choose **Bread → Pain de mie** for a flat 100 × 100 × 14 mm slice with a fine crumb on both faces. **Square side** sets both dimensions. Adjust thickness and crumb under **Cut**, or switch to a whole or half loaf under **Bread**. Toasting changes the colour in Bread view. The crumb is part of the exported geometry.

## Unglazed pastry studies

[Madeleine](https://thircuir-gif.github.io/bread/?bread=madeleine&v=1.4.1) rests on a curved fan of ribs. The round rise is on the opposite face. A finished piece can tilt slightly.

[Whole cannelé](https://thircuir-gif.github.io/bread/?bread=cannele&v=1.4.1) opens with the **3 + 1** mold. The texture in **Crust → Grain** is modeled into the flutes. Choose **Very fine** for small pores. Lift the keyed crown first, then slide the three sides away from the centre. With twelve flutes, each side spans four flutes. In **Cast → Mold**, **Two halves** softens the side texture for vertical release. Half and slice settings use separate cut-face blocks.

With the tube off, the master stays complete for a feed cut into plaster later. Check registration, venting, release and firing support with a test mold. If custom settings create catches in the 3 + 1 layout, Panis still exports the master alone for custom parting and blocks the unsuitable mold files.

## Updating Panis

Run `node --test tests/*.test.cjs` before publishing. For an Atelier build, run `python3 tools/sync-atelier.py /path/to/Atelier.app` before signing the bundle. Repeat with `--check` to verify parity. The bridge, local dependencies and Atelier styles stay in the bundle.

Copyright © 2026 Jeremie Thircuir. All rights reserved. See [LICENSE](LICENSE).
