const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const page = fs.readFileSync(process.env.STUDIO_PAGE || path.join(__dirname, '..', 'index.html'), 'utf8');
const core = page.split('<script id="core">')[1].split('</script>')[0];
const PN = Function(core.replace('return { build, molds,', 'return { model, moldGrid, build, molds,') + ';return PN;')();

test('deep pockets taper at the crust on both sides while the centre stays linear', () => {
  const p = { ...PN.defaults('mie'), seed: 3 };
  const fields = [0, .1, 1].map(crumbDepth => PN.model({ ...p, crumbDepth }));
  for (const z of [0, p.sliceT]) {
    let tapered = 0, detailed = 0;
    for (let x = -45; x <= 45; x += .5) for (let y = -45; y <= 45; y += .5) {
      const [base, low, full] = fields.map(f => { assert.ok(f.col(x, y)); return -f.at(z); });
      const linear = base + 10 * (low - base), r = Math.max(Math.abs(x), Math.abs(y));
      if (r < 37) {
        assert.ok(Math.abs(linear - full) < .0001);
        if (full > 1) detailed++;
      } else if (r >= 42 && linear - full > .04) tapered++;
    }
    assert.ok(detailed > 100 && tapered > 25, JSON.stringify({ z, detailed, tapered }));
  }
});

test('the exported cavity follows the master lattice and bounds the memory for a large loaf', () => {
  const g = PN.moldGrid([-30,-30,-30], [130,130,44], [0,0,0], [100,100,14], .3, 1, 28e6);
  assert.equal(g.hm, .3);
  for (const a of g.axes) {
    assert.ok(a.some(t => Math.abs(t) < 1e-9));
    assert.ok(a.some(t => Math.abs(t - 3.9) < 1e-9));
  }
  const large = PN.moldGrid([-60,-60,-60], [560,280,280], [0,0,0], [500,220,220], .3, 1, 28e6);
  assert.ok(large.hm > .3 && large.N.reduce((a,b) => a*b) <= 28e6);
  const toast = PN.build({ ...PN.defaults('mie'), width: 60, scale: .8 }, .5, { keep: true });
  for (const block of PN.molds(toast.E)) {
    assert.equal(block.step, .5);
    assert.ok(block.volume > 0 && block.pos.every(Number.isFinite) && block.nor.every(Number.isFinite));
  }
});
