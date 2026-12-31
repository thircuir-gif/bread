const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const page = fs.readFileSync(process.env.STUDIO_PAGE || path.join(__dirname, '..', 'index.html'), 'utf8');
const core = page.split('<script id="core">')[1].split('</script>')[0];
const PN = Function(core.replace('return { build, molds,', 'return { model, build, molds,') + ';return PN;')();
const designs = {
  tete: [80, 79, 66],
  palmier: [120, 81, 17],
  madeleine: [79, 50, 31],
  cannele: [55, 55, 56]
};

for (const [bread, expected] of Object.entries(designs)) {
  test(bread + ' has a closed master, two mold halves and no automatic tube', () => {
    const p = { ...PN.defaults(bread), seed: 3 };
    const m = PN.build(p, .4, { keep: true, check: true, colour: true });
    assert.equal(m.info.open, 0);
    assert.equal(m.info.catches, 0);
    assert.equal(m.info.spare, null);
    assert.ok(m.pos.every(Number.isFinite) && m.nor.every(Number.isFinite) && m.col.every(Number.isFinite));
    expected.forEach((mm, i) => assert.ok(Math.abs(mm - m.info.size[i]) < 1.9, m.info.size.join(' x ')));
    let base = Infinity;
    for (let i = 2; i < m.pos.length; i += 3) base = Math.min(base, m.pos[i]);
    assert.ok(Math.abs(base) < .1, 'Seat at the print plane');
    const molds = PN.molds(m.E, 1.0);
    assert.deepEqual(molds.map(b => b.name).sort(), ['bottom', 'top']);
    for (const b of molds) assert.ok(b.volume > 0 && b.pos.every(Number.isFinite));
  });
}

// Inspect the shape independently of the baked colour and the microtexture.
function form(bread, changes = {}) {
  return PN.model({ ...PN.defaults(bread), seed: 3, irr: 0, vary: 0, rough: 0,
    blister: 0, wrinkle: 0, ...changes });
}

function height(f, x, y, underside = false) {
  assert.ok(f.col(x, y) && f.at(f.part) > 0, 'Expected pastry at ' + [x, y]);
  let inside = f.part, outside = underside ? -1 : f.top;
  for (let i = 0; i < 16; i++) {
    const z = (inside + outside) / 2;
    if (f.at(z) > 0) inside = z;
    else outside = z;
  }
  return inside;
}

test('brioche head rises from a crease inside a full shoulder', () => {
  const f = form('tete');
  const crown = height(f, 0, 0), neck = height(f, 18, 0), shoulder = height(f, 24, 0);
  assert.ok(crown > shoulder + 11 && shoulder > neck + 1);
  assert.ok(crown > height(form('tete', { head: .67 }), 0, 0) + 4);
  assert.ok(f.col(36, 0) && f.at(f.part) > 0 && f.at(10) < 0);
});

test('cannelé has distinct flutes and an adjustable blind recess', () => {
  for (const cuts of [8, 12, 16]) {
    const f = form('cannele', { cuts });
    const ring = Array.from({ length: 720 }, (_, i) => {
      const a = 2 * Math.PI * i / 720;
      return f.col(24 * Math.cos(a), 24 * Math.sin(a)) && f.at(24) > 0;
    });
    assert.equal(ring.filter((hit, i) => hit && !ring[(i + 719) % 720]).length, cuts);
    const centre = height(f, 0, 0);
    assert.ok(centre > 45 && centre < height(f, 14, 0) - 5);
    assert.ok(centre < height(form('cannele', { dimple: 0 }), 0, 0) - 5);
  }
});

test('madeleine rests on the shell with a round, adjustable bump on the smooth face', () => {
  const f = form('madeleine'), flat = form('madeleine', { dome: 0 });
  assert.ok(f.col(20, 19) && f.at(f.part) > 0);
  assert.ok(!f.col(-20, 19) || f.at(f.part) < 0);
  const crown = height(f, 4, 0);
  assert.ok(crown - height(flat, 4, 0) > 10);
  assert.ok(crown - height(f, 24, 0) > 9);
  assert.ok(height(f, 4, 0, true) < .1);
  for (const [x, y] of [[4, 0], [12, 4], [0, -7], [-15, 0]]) {
    assert.ok(Math.abs(height(f, x, y, true) - height(flat, x, y, true)) < .01);
  }
  // A long madeleine still has a round rise, independent of the rib count.
  for (const len of [78, 106]) {
    const long = form('madeleine', { len });
    const x = .098 * len / 2;
    assert.ok(Math.abs(height(long, x + 9, 0) - height(long, x, 9)) < 1);
  }
});

test('madeleine ribs face down, with supporting contact across seeds and rib counts', () => {
  const f = form('madeleine');
  assert.ok(height(f, 4, 3, true) - height(f, 4, 0, true) > 2);
  assert.ok(height(f, 4, 3) > height(f, 4, 0) - 1);
  for (const [seed, cuts] of [[3, 9], [4, 8], [7, 13], [53, 4]]) {
    const m = PN.build({ ...PN.defaults('madeleine'), seed, cuts }, .6, { check: true });
    let contacts = 0;
    for (let i = 2; i < m.pos.length; i += 3) {
      assert.ok(m.pos[i] >= 0);
      if (m.pos[i] < .04) contacts++;
    }
    assert.ok(contacts > 10);
    assert.equal(m.info.catches, 0);
    assert.equal(m.info.open, 0);
  }
});

test('palmier retains a solid bridge, twin lobes and folded relief on both faces', () => {
  const f = form('palmier');
  assert.ok(!f.col(0, 26) || f.at(f.part) < 0);
  for (const sign of [-1, 1]) {
    assert.ok(f.col(28 * sign, 26) && f.at(f.part) > 0);
    assert.ok(height(f, 20 * sign, 0) > height(f, 0, 0) + 3);
    assert.ok(height(f, 20 * sign, 0, true) < height(f, 0, 0, true) - 1);
  }
  for (const y of [-34, -26, -16, -4, 5]) assert.ok(height(f, 0, y) - height(f, 0, y, true) > 3);
});

test('small cannelé accepts a custom tube and keeps it off when explicitly disabled', () => {
  const p = { ...PN.defaults('cannele'), len: 38, spareD: 10, spareLen: 16 };
  const m = PN.build({ ...p, pour: true }, .45, { check: true, keep: true });
  assert.ok(m.info.spare && m.info.open === 0 && m.info.catches === 0);
  assert.equal(m.E.Rsp, 5);
  assert.equal(m.E.Lsp, 16);
  assert.equal(PN.build({ ...p, pour: false }, .45).info.spare, null);
});
