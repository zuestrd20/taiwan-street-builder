import assert from 'node:assert/strict';
import {W,H,EMPTY,HOUSE,TREE,inBounds,buildable,blank,demo,get,build,street,counts,encode,decode,plane,project,unproject} from './world.mjs';
let b=blank();
assert.equal(b.length,W*H);
assert(!inBounds(-1,0));
assert(!buildable(0,1));
assert.equal(build(b,0,1,HOUSE),b);
assert.equal(build(b,0,0,'x'),b);
b=build(b,1,2,HOUSE); b=build(b,2,2,HOUSE);
assert.equal(counts(b).rows,0);
b=build(b,3,2,HOUSE); assert.equal(counts(b).rows,1);
assert.deepEqual(street(b,2,2),{left:true,right:true,length:3});
assert.equal(get(b,5,0),EMPTY);
b=build(b,2,2,EMPTY); assert.equal(counts(b).rows,0);
b=build(b,2,2,TREE); assert.deepEqual(counts(b),{homes:2,rows:0,trees:1});
assert.deepEqual(decode(encode(b,true)),{cells:b,night:true});
assert.equal(decode('garbage'),null);
assert.equal(decode('1d'+'0'.repeat(W)+'h'+'0'.repeat(W*(H-1)-1)),null);
assert.equal(counts(demo()).rows,1);
for(let angle=-6.1;angle<=6.2;angle+=.13)for(const [w,h] of [[352,410],[1100,560]])for(let x=0;x<W;x++)for(let z=0;z<H;z++){
  const cam=plane(w,h,angle);const p=project(cam,x+.5,z+.5), q=unproject(cam,p[0],p[1]);
  assert(Math.abs(q[0]-x-.5)<1e-9&&Math.abs(q[1]-z-.5)<1e-9);
}
console.log('25+ rules and 6,650+ camera projections passed');
