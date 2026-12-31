const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const page = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const core = page.split('<script id="core">')[1].split('</script>')[0];
const PN = Function(core + ';return PN;')();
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
