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
  assert.ok(m.info.pleated);
  // Compare actual facet normals across every paired triangle in the
  // pleated band. Preview normals used to hide the grid's sawtooth.
  const v = m.pos, f = m.idx, len = m.E.crown.xyz.length;
  const offset = (v.length-len)/3;
  const normals = new Float32Array(f.length);
  const edges = new Map();
  let pairs=0, worst=1;
  for(let i=0;i<f.length;i+=3) {
    const a=f[i]*3, b=f[i+1]*3, c=f[i+2]*3;
    if(v[a+2]<35 || Math.hypot(v[a],v[a+1])>32)continue;
    const ux=v[b]-v[a],uy=v[b+1]-v[a+1],uz=v[b+2]-v[a+2];
    const vx=v[c]-v[a],vy=v[c+1]-v[a+1],vz=v[c+2]-v[a+2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    const d=Math.hypot(x,y,z);
    assert.ok(z>0);
    normals[i]=x/d;normals[i+1]=y/d;normals[i+2]=z/d;
    for(let e=0;e<3;e++){
      const u=f[i+e],w=f[i+(e+1)%3];
      const key=Math.min(u,w)*(v.length/3)+Math.max(u,w);
      const j=edges.get(key);
      if(j===undefined)edges.set(key,i);
      else {
        worst=Math.min(worst,(x*normals[j]+y*normals[j+1]+z*normals[j+2])/d);
        pairs++;edges.delete(key);
      }
    }
  }
  assert.ok(pairs>100000);
  assert.ok(worst>Math.cos(40*Math.PI/180),'No teeth above 40 degrees on the test crown');
  assert.deepEqual(v.subarray(3*offset),m.E.crown.xyz);
  const tools = PN.molds(m.E);
  const top=tools.find(b=>b.name==='top');
  assert.deepEqual(top.pos.subarray(top.pos.length-len),v.subarray(3*offset));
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
  assert.notDeepEqual(a.pos,b.pos);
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


test('a narrow, strongly twisted baozi keeps its folds and optional feed on the whole master', () => {
  const p={...PN.defaults('baozi'),seed:2,len:60,cuts:36,pleatWidth:.8,twist:3,step:8,irr:1,pour:true,spareD:8};
  const m=PN.build(p,.4,{check:true,keep:true});
  assert.equal(m.info.pleated,true);
  assert.equal(m.info.catches,0);
  assert.equal(m.info.open,0);
  assert.ok(m.info.spare.ok);
  const [top,bottom]=PN.molds(m.E);
  assert.deepEqual(top.pos.subarray(-m.E.crown.xyz.length),m.E.crown.xyz);
  assert.equal(PN.meshFaults(top)+PN.meshFaults(bottom),0);
});
