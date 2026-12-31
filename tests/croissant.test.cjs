// Run with node --test tests/croissant.test.cjs. No browser or external packages.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const page = fs.readFileSync(process.env.STUDIO_PAGE || path.join(__dirname, '..', 'index.html'), 'utf8');
const core = page.split('<script id="core">')[1].split('</script>')[0];
// Expose the unsampled field in this test only. Draft must not hide a broken wrap.
const PN = Function(core.replace('return { build, molds,', 'return { model, build, molds,') + ';return PN;')();

test('lamination meets across both sides of the roll before meshing', () => {
  for (const seed of [1, 2, 3, 4, 7]) {
    const p = { ...PN.defaults('straight'), seed, vary: .14, bend: 0, irr: 0, flake: 1 };
    const m = PN.model(p);
    for (let x = -65; x <= 65; x += .75) {
      assert.ok(m.col(x, 0));
      m.at(1);
      const { R, zc } = m.r;
      for (const sign of [-1, 1]) {
        assert.ok(m.col(x, sign * R));
        const jump = Math.abs(m.at(zc - 1e-6) - m.at(zc + 1e-6));
        assert.ok(jump < .001, `seed ${seed}, x=${x}, side ${sign}: ${jump} mm discontinuity`);
      }
    }
  }
});

function checkSolid(mesh) {
  assert.ok(mesh.pos.every(Number.isFinite) && mesh.nor.every(Number.isFinite));
  const edges = new Float64Array(mesh.idx.length);
  for (let t = 0; t < mesh.idx.length; t += 3) {
    for (let i = 0; i < 3; i++) {
      const a = mesh.idx[t + i], b = mesh.idx[t + (i + 1) % 3];
      edges[t + i] = Math.min(a, b) * 4294967296 + Math.max(a, b);
    }
  }
  edges.sort();
  for (let i = 0; i < edges.length; i += 2) {
    assert.equal(edges[i], edges[i + 1], 'open edge');
    assert.notEqual(edges[i], edges[i + 2], 'edge shared by more than two faces');
  }
}

test('tight crescent keeps a continuous draft and separate mold guides', () => {
  const p = { ...PN.defaults('croissant'), seed: 3, bend: 200, irr: 1.1, vary: .1,
    scale: 1.05, len: 185, flake: .7, crackle: .1, draft: .5, plasterWall: 15 };
  const mesh = PN.build(p, .6, { colour: true, lines: true, keep: true });
  assert.equal(mesh.info.catches, 0);
  assert.ok(mesh.lines.length > 0 && mesh.col.every(Number.isFinite));
  checkSolid(mesh);
  const { F, nx, ny, nz, x0, y0, z0, h, part } = mesh.E;
  const jumps = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const k = Math.round((part(x0 + i * h, y0 + j * h) - z0) / h);
    const at = (i * ny + j) * nz + k;
    if (Math.abs(F[at]) < h) jumps.push(F[at] - Math.min(F[at - 1], F[at + 1]));
  }
  jumps.sort((a, b) => a - b);
  assert.ok(jumps.length > 100 && jumps[Math.floor(.95 * jumps.length)] < .15 * h,
    'unexpected shelf at the parting surface');
  const blocks = PN.molds(mesh.E, 1.25);
  assert.deepEqual(blocks.map(b => b.name), ['top', 'bottom']);
  blocks.forEach(checkSolid);
  const stl = PN.stl(mesh, 100 / (100 - p.shrink));
  assert.equal(stl.length, 84 + 50 * mesh.info.tris);
});

test('moon croissant also closes with a straight parting plane', () => {
  const p = { ...PN.defaults('moon'), seed: 8, parting: 'flat' };
  const m = PN.build(p, .65, { keep: true });
  assert.equal(m.E.part(0, 0), m.E.part(20, 30));
  assert.equal(m.info.catches, 0);
  checkSolid(m);
});

test('default croissant has no knife-edge ridge at the crown', () => {
  const m = PN.model({ ...PN.defaults('croissant'), seed: 3 });
  function surface(x, y) {
    assert.ok(m.col(x, y));
    let low = 25, high = 55;
    for (let i = 0; i < 16; i++) {
      const z = (low + high) / 2;
      if (m.at(z) > 0) low = z;
      else high = z;
    }
    return (low + high) * .5;
  }
  // A high point less than a millimetre wide can become a thin fin in plaster.
  for (let y = 15; y <= 39; y += 2) {
    for (let x = -6; x <= 5; x += .25) {
      const rise = surface(x, y) - Math.max(surface(x - .5, y), surface(x + .5, y));
      assert.ok(rise < .75, 'narrow crown at ' + x + ', ' + y);
    }
  }
});
