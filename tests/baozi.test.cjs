const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const page = fs.readFileSync(process.env.STUDIO_PAGE || path.join(__dirname, '..', 'index.html'), 'utf8');
const core = page.split('<script id="core">')[1].split('</script>')[0];
const PN = Function(core + ';return PN')();

test('fine baozi master and both cavities are closed, with no automatic tube', () => {
  const p = {...PN.defaults('baozi'), seed:3};
  assert.equal(p.cuts,28);
  assert.equal(p.pleatWidth,1.1);
  assert.equal(p.pour,false);
  const h = PN.printStep(p,[92,92,58]);
  assert.equal(h,.3);
  const m = PN.build(p,h,{check:true,keep:true});
  assert.equal(m.info.open,0);
  assert.equal(m.info.catches,0);
  assert.ok(m.idx.length/3 > 650000);
  const tools = PN.molds(m.E);
  assert.deepEqual(tools.map(b=>b.name).sort(),['bottom','top']);
  for(const b of tools) {
    assert.equal(PN.meshFaults(b),0);
    assert.ok(b.volume>0);
  }
});

test('fine creases change real geometry, keep the lower bun and support older settings', () => {
  const p = {...PN.defaults('baozi'),seed:71,len:60,cuts:36};
  const sample = opts => PN.build({...p,...opts},.3,{check:true});
  const a=sample({pleatWidth:.8}), b=sample({pleatWidth:1.8});
  assert.notEqual(a.idx.length,b.idx.length);
  for(const m of [a,b,sample({cuts:18,pleatWidth:undefined,step:4.2})]){
    assert.equal(m.info.open,0);
    assert.equal(m.info.catches,0);
    assert.ok(m.pos.every(Number.isFinite));
  }
  // Geometry below the widest point must be independent of crease width.
  const belly=m=>{
    const out=[];
    for(let i=0;i<m.pos.length;i+=3)if(m.pos[i+2]<10)out.push(m.pos[i],m.pos[i+1],m.pos[i+2]);
    return out;
  };
  assert.deepEqual(belly(a),belly(b));
});

test('print spacing keeps user selections and bounds memory for oversize loaves', () => {
  assert.equal(PN.printStep({exRes:'0.4'},[90,90,60]),.4);
  const h=PN.printStep({exRes:'0.3',pour:true,spareLen:24},[500,230,170]);
  assert.ok(h>.3 && 506*236*202/h**3 <= 80000001);
});
