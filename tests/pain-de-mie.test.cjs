const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const page = fs.readFileSync(process.env.STUDIO_PAGE || path.join(__dirname, '..', 'index.html'), 'utf8');
const core = page.split('<script id="core">')[1].split('</script>')[0];
const PN = Function(core.replace('return { build, molds,', 'return { model, build, molds,') + ';return PN;')();
const p = { ...PN.defaults('mie'), seed: 3 };

function dimensions(m, expected) {
  assert.equal(m.info.open, 0);
  assert.equal(m.info.catches, 0);
  assert.ok(m.pos.every(Number.isFinite) && m.nor.every(Number.isFinite));
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(m.info.size[i] - expected[i]) < .65, m.info.size.join(' x '));
}

test('flat toast has a square perimeter, two textured faces and two mold halves', () => {
  assert.equal(p.cut, 'slice');
  const m = PN.build(p, .4, { check: true, keep: true });
  dimensions(m, [100, 100, 14]);
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 2; i < m.pos.length; i += 3) {
    minZ = Math.min(minZ, m.pos[i]);
    maxZ = Math.max(maxZ, m.pos[i]);
  }
  assert.ok(Math.abs(maxZ - minZ - p.sliceT) < .05, 'rim must retain the specified slice thickness');
  assert.ok(m.info.toast);
  assert.equal(m.info.parts, 2);
  const depths = [0, 0];
  for (let i = 0; i < m.pos.length; i += 3) {
    const z = m.pos[i + 2];
    if (Math.max(Math.abs(m.pos[i]), Math.abs(m.pos[i + 1])) > 40) continue;
    const side = +(z > 7), d = side ? 14 - z : z;
    if (d > 1) depths[side]++;
    assert.ok(d < 4, 'crumb breaks through solid centre');
  }
  assert.ok(depths.every(n => n > 300));
  assert.notEqual(depths[0], depths[1]);
  const blocks = PN.molds(m.E, 1.2);
  assert.deepEqual(blocks.map(b => b.name), ['top', 'bottom']);
  for (const b of blocks) assert.ok(b.volume > 0 && b.pos.every(Number.isFinite));
});

test('resizing and toasting preserve the square and toasting only affects colour', () => {
  const q = { ...p, width: 78, sliceT: 12, crumb: 'open', crumbDepth: 1.6, toast: 0 };
  const m = PN.build(q, .6, { colour: true, check: true });
  const dark = PN.build({ ...q, toast: 1, len: 310, cutPos: .2 }, .6, { colour: true, check: true });
  dimensions(m, [78, 78, 12]);
  assert.ok(m.col.every(Number.isFinite));
  assert.ok(m.col.some((v, i) => Math.abs(v - dark.col[i]) > .05));
  assert.deepEqual(m.pos, dark.pos);
  assert.deepEqual(m.idx, dark.idx);
});

test('whole and half loaves have a flat lid and square cross section', () => {
  for (const cut of ['whole', 'half']) {
    const m = PN.build({ ...p, cut }, .8, { check: true });
    assert.equal(m.info.toast, false);
    assert.equal(m.info.parts, cut === 'whole' ? 2 : 3);
    dimensions(m, [cut === 'whole' ? 230 : 115, 100, 100]);
  }
});

test('smooth pain de mie keeps long curves on all four sides, without local grain or a parting ridge', () => {
  for (const seed of [3, 7, 52]) for (const cut of ['slice', 'whole', 'half']) {
    const q = { ...p, seed, cut, irr: .85, rough: 1.1, wrinkle: .95, blister: .8, crackle: .7 };
    // Older saved settings have the common crust parameters but no surface switch.
    delete q.mieTexture;
    delete q.mieFine;
    const f = PN.model(q);
    const z = (cut === 'slice' ? q.sliceT : q.width) / 2;
    const ax = cut === 'slice' ? q.width / 2 : q.len / 2;
    for (const sign of [-1, 1]) for (const alongX of [true, false]) {
      const span = alongX ? ax : q.width / 2;
      const sides = [];
      for (let t = -span * .8; t <= span * .8; t += .5) {
        const x = alongX ? t : sign * ax, y = alongX ? sign * q.width / 2 : t;
        assert.ok(f.col(x, y));
        const s = f.at(z);
        assert.ok(s - f.at(z - .1) < .001 && s - f.at(z + .1) < .001, 'sharp split');
        assert.ok(f.at(z - 3) < s && f.at(z + 3) < s, 'both halves need a pull slope');
        sides.push(s);
      }
      assert.ok(Math.max(...sides) - Math.min(...sides) > .08, 'broad bow missing');
      for (let i = 1; i < sides.length - 1; i++) {
        assert.ok(Math.abs(sides[i-1] + sides[i+1] - 2 * sides[i]) < .006, 'rough spot on the crust');
      }
    }
  }
});

test('Smooth ignores the rustic crust controls unless Textured is selected', () => {
  const control = { ...p, cut: 'whole', mieFine: false };
  const marks = { rough: 1, wrinkle: .95, crackle: .8, blister: 1 };
  const profile = props => {
    const f = PN.model({ ...control, ...props });
    return Array.from({length: 141}, (_, i) => {
      assert.ok(f.col(i - 70, 0));
      return f.at(100);
    });
  };
  const plain = profile({});
  assert.deepEqual(profile(marks), plain);
  assert.notDeepEqual(profile({ ...marks, mieTexture: true }), plain);
  assert.notDeepEqual(profile({ irr: 1.1 }), plain);
  assert.notDeepEqual(profile({ seed: 12 }), plain);
  for (let i = 1; i < plain.length - 1; i++)
    assert.ok(Math.abs(plain[i-1] + plain[i+1] - 2 * plain[i]) < .01, 'grain on lid');
});

test('half loaf has fine grain at different cuts and a compressed transition to a solid rim', () => {
  const profiles = [];
  for (const cutPos of [.37, .62]) {
    const q = { ...p, cut: 'half', len: 132, width: 68, cutPos };
    const m = PN.build(q, .45, { keep: true, check: true });
    assert.equal(m.info.parts, 3);
    assert.equal(m.info.catches, 0);
    assert.equal(m.info.open, 0);
    const { caps, ny, nz, h, y0, z0 } = m.E;
    const rel = caps[0].rel;
    assert.ok(rel.every(Number.isFinite));
    const centre = [], edge = [], rim = [];
    for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
      if (Math.abs(y0 + j * h) >= 22) continue;
      const z = z0 + k * h, d = rel[j * nz + k];
      if (z >= 0 && z <= 1.5) rim.push(d);
      if (z >= 2 && z <= 3) edge.push(d);
      if (z > 12 && z < 56) centre.push(d);
    }
    profiles.push(centre.slice());
    const percentile = (depths, fraction) => depths.sort((a, b) => a - b)[Math.floor(depths.length * fraction)];
    assert.ok(rim.length > 0 && rim.every(d => d === 0), 'pores on the crust');
    const middle = percentile(centre, .5);
    assert.ok(percentile(edge, .5) > 0 && percentile(edge, .95) < middle, 'missing compression');
    assert.ok(percentile(centre, .25) > .3, 'isolated pits with flat patches between them');
    assert.ok(percentile(centre, .99) > middle + .45 && percentile(centre, .99) < 2, 'unexpected pocket depth');
  }
  assert.notDeepEqual(profiles[0], profiles[1], 'different cuts repeat the same air pockets');
});

test('loaf shoulders settle unevenly and continuously on both sides', () => {
  const heights = cut => {
    const f = PN.model({ ...p, cut, mieFine: false });
    return [-1, 1].map(side => Array.from({length: 161}, (_, i) => {
      assert.ok(f.col(i - 80, side * 40));
      return p.width + f.at(p.width);
    }));
  };
  const sides = heights('whole');
  assert.deepEqual(sides, heights('half'));
  const differences = sides[0].map((z, i) => z - sides[1][i]);
  assert.ok(Math.max(...differences) - Math.min(...differences) > .5);
  for (const side of sides) for (let i = 1; i < side.length - 1; i++) {
    assert.ok(Math.abs(side[i-1] + side[i+1] - 2 * side[i]) < .01, 'sharp spot on a shoulder');
    assert.ok(Math.abs(side[i] - p.width) < 3, 'lid has lost its square outline');
  }
});

test('Fine adds adjustable shallow relief to the lid and sides, preserving the base and toast faces', () => {
  assert.ok(p.mieFine && !p.mieTexture);
  const sample = (cut, opts = {}) => {
    const f = PN.model({ ...p, cut, ...opts });
    const lid = [], sides = [], base = [];
    const H = cut === 'slice' ? p.sliceT : p.width;
    for (let x = -35; x <= 35; x += .5) {
      assert.ok(f.col(x, 5));
      lid.push(f.at(H));
      base.push(f.at(0));
      for (const y of [-50, 50]) {
        assert.ok(f.col(x, y));
        sides.push(f.at(H / 2));
      }
    }
    return { lid, sides, base };
  };
  for (const cut of ['whole', 'half', 'slice']) {
    const fine = sample(cut), smooth = sample(cut, { mieFine: false });
    const faint = sample(cut, { mieGrain: p.mieGrain / 2 });
    assert.deepEqual(fine.base, smooth.base);
    if (cut === 'slice') assert.deepEqual(fine.lid, smooth.lid);
    for (const group of cut === 'slice' ? ['sides'] : ['sides', 'lid']) {
      const changes = fine[group].map((v, i) => v - smooth[group][i]);
      assert.ok(changes.some(v => v > .01) && changes.some(v => v < -.01));
      assert.ok(changes.every(v => Math.abs(v) < .085), 'excessive crust relief');
      assert.ok(changes.every((v, i) => Math.abs(faint[group][i] - smooth[group][i] - v / 2) < 1e-6));
    }
  }
});

test('the fine crust crosses the parting line smoothly while retaining the pull slope', () => {
  const q = { ...p, cut: 'whole', width: 80, len: 135, mieGrain: 1 };
  const m = PN.build(q, .4, { keep: true, check: true });
  dimensions(m, [135, 80, 80]);
  const { nx, ny, nz, z0, h, F } = m.E;
  const k = Math.round((q.width / 2 - z0) / h), model = PN.model(q);
  let count = 0;
  for (let column = 0; column < nx * ny; column++) {
    const mid = column * nz + k;
    if (Math.abs(F[mid]) > .26) continue;
    count++;
    assert.ok(Math.abs(2 * F[mid] - F[mid - 1] - F[mid + 1]) < .025 * h, 'parting ridge');
    for (const dir of [-1, 1]) for (let n = 1; n <= 60; n++) {
      const i = mid + n * dir, z = z0 + (k + n * dir) * h;
      const required = model.recede(z) - model.recede(z - dir * h);
      assert.ok(F[i - dir] - F[i] >= required - 1e-6, 'lost side draft');
    }
  }
  assert.ok(count > 800);
});
