const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const page = fs.readFileSync(process.env.STUDIO_PAGE || path.join(__dirname, '..', 'index.html'), 'utf8');
const core = page.split('<script id="core">')[1].split('</script>')[0];
const worker = page.split('<script id="workersrc" type="text/plain">')[1].split('</script>')[0];
const PN = Function(core + ';return PN;')();
const defaults = bread => ({ ...PN.defaults(bread), seed: 3 });

test('solid check rejects overused edges, pinched vertices, reversed faces and floating shells', () => {
  const pos = [0,0,0, 1,0,0, 0,1,0, 0,0,1];
  const tetra = [0,2,1, 0,1,3, 0,3,2, 1,2,3];
  assert.equal(PN.meshFaults({ pos, idx: tetra }), 0);
  const fails = (idx, p = pos) => assert.ok(PN.meshFaults({ pos: p, idx }));
  fails(tetra.slice(3));
  fails([2,0,1,...tetra.slice(3)]);
  fails([...tetra, ...tetra]);
  fails(tetra, [0,0,0, 1,0,0, 2,0,0, 0,0,1]);
  const mirror = [...pos, -1,0,0, 0,-1,0, 0,0,-1];
  fails([...tetra, ...tetra.map(i => i ? i + 3 : 0)], mirror);
  fails([...tetra, ...tetra.map(i => i + 4)], [...pos,...pos.map(x => x + 4)]);
});

test('each chocolate baton has relief at both ends and at different interior cuts', () => {
  let first;
  for (const [cut,cutPos] of [['whole', .5], ['half', .33], ['slice', .61]]) {
    const { E, info } = PN.build({ ...defaults('painchoc'), cut, cutPos }, .6, { keep: true, check: true });
    assert.equal(info.open, 0);
    assert.equal(E.caps.length, 2);
    for (const face of E.caps) {
      first ||= face.choc;
      assert.deepEqual(face.choc, first);
      const [left,right] = face.choc;
      assert.ok(right[0] - left[0] > 17 && right[1] - left[1] > 1);
      const at = (y,z) => face.rel[Math.round((y - E.y0) / E.h) * E.nz + Math.round((z - E.z0) / E.h)];
      face.choc.forEach(([y,z],i) => {
        const d = at(y,z), r = face.rc[i];
        assert.ok(Math.max(at(y-r,z),at(y+r,z)) > d + .5);
      });
    }
  }
});

test('the madeleine has a short heel and the shoulder rises into the bosse', () => {
  const m = PN.build(defaults('madeleine'), .4, { check: true });
  const {pos} = m;
  let left = -Infinity, right = -Infinity, rise = -Infinity;
  for (let i = 0; i < pos.length; i+=3) {
    const x = pos[i], y = Math.abs(pos[i+1]), z = pos[i+2];
    if (x < -36) left = Math.max(left, y);
    if (x > 14 && x < 17) right = Math.max(right, y);
    if (Math.abs(x+10)<.6 && y<1) rise = Math.max(rise,z);
  }
  assert.ok(left > 6 && left < 12 && right > 22);
  assert.ok(rise > 19, 'the hump should flow into the heel');
  assert.equal(m.info.open, 0);
});

test('the spiral stays low and retains its opening lines', () => {
  const m = PN.build(defaults('swirl'), .6, {check:true});
  assert.ok(m.info.size[2] > 24 && m.info.size[2] < 30);
  assert.equal(m.info.open, 0);
});

test('a defective mold cannot pass the export worker', () => {
  const part = { name: 'top', pos: [0,0,0, 1,0,0, 0,1,0], idx: [0,1,2] };
  const stub = { ...PN, build: () => ({ E: {}, info: { open:0 } }), molds: () => [part] };
  let message;
  const run = Function('PN','postMessage','let onmessage;'+worker+';return onmessage;')(stub, data => {message=data;});
  run({ data: { type:'export', p:defaults('bun'), h:.6, opt:{molds:true} } });
  assert.match(message.error, /top mold surface/);
  assert.ok(!message.res);
});

// PANIS_ALL=1 exercises every Standard model, all its tools and the cut face.
const full = process.env.PANIS_ALL === '1';
for (const key of full ? Object.keys(PN.BREADS) : ['bagel','pretzel','baozi','mantou','braid','shaobing']) {
  test(key + ' produces one closed, consistently oriented surface', () => {
    const p = defaults(key);
    for (const cut of full ? [p.cut, 'half'] : [p.cut]) {
      const m = PN.build({...p,cut}, .6, {check:true, keep:full && cut===p.cut});
      assert.equal(m.info.open,0);
      assert.equal(m.info.catches,0);
      assert.ok(PN.volume(m)>0);
      if (m.E) for (const block of PN.molds(m.E)) {
        assert.equal(PN.meshFaults(block),0,block.name);
        assert.ok(block.volume>0);
      }
    }
  });
}

test('inlet fit includes the entire disk at the seat, even on an open ring', () => {
  for (const [bread,seed,spareD,fits] of [['bagel',1,40,false], ['pretzel',4,32,false], ['bagel',1,12,true]]) {
    const p = { ...defaults(bread), seed, pour:true, spareD, spareLen:12 };
    assert.equal(PN.build(p,.6).info.spare.ok, fits, bread+' '+spareD);
  }
});

test('large two-part molds can share the exact master grid within the per-part budget', () => {
  const grid = Function(core.replace('return { build, molds,', 'return { moldGrid, build, molds,') + ';return PN.moldGrid;')();
  const m = grid([-30,-30,-30],[240,254,130],[0,0,0],[210,224,100],.6,1,28e6,() => 44);
  assert.equal(m.hm,.6);
  assert.ok(m.ranges.every(a => a.length*m.N[0]*m.N[1] <= 28e6));
  assert.ok(m.ranges[0][0]<44 && m.ranges[1].at(-1)>44);
  for (const a of m.ranges) assert.ok(a.some(z=>Math.abs(z-45)<1e-9));
});
