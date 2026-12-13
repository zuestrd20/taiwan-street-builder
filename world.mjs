export const W=7, H=5, EMPTY='.', HOUSE='h', TREE='t';
const TYPES=new Set([EMPTY,HOUSE,TREE]);
export const inBounds=(x,z)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&x<W&&z>=0&&z<H;
export const buildable=(x,z)=>inBounds(x,z)&&z%2===0;
export const blank=()=>Array(W*H).fill(EMPTY);
export const get=(cells,x,z)=>inBounds(x,z)?cells[z*W+x]:EMPTY;
export function build(cells,x,z,value){
  if(!buildable(x,z)||!TYPES.has(value)||get(cells,x,z)===value)return cells;
  const next=[...cells]; next[z*W+x]=value; return next;
}
export function demo(){
  let b=blank();
  for(const [x,z,v] of [[2,2,HOUSE],[3,2,HOUSE],[4,2,HOUSE],[1,0,HOUSE],[2,0,HOUSE],[4,0,TREE],[5,4,TREE],[1,4,TREE]])b=build(b,x,z,v);
  return b;
}
export function street(cells,x,z){
  if(get(cells,x,z)!==HOUSE)return {left:false,right:false,length:0};
  let start=x,end=x;
  while(get(cells,start-1,z)===HOUSE)start--;
  while(get(cells,end+1,z)===HOUSE)end++;
  return {left:x>start,right:x<end,length:end-start+1};
}
export function counts(cells){
  let homes=0,rows=0,trees=0;
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){
    if(get(cells,x,z)===TREE)trees++;
    if(get(cells,x,z)===HOUSE){homes++; const s=street(cells,x,z); if(!s.left&&s.length>=3)rows++;}
  }
  return {homes,rows,trees};
}
export function encode(cells,night=false){return '1'+(night?'n':'d')+cells.join('').replaceAll('.','0');}
export function decode(raw){
  if(typeof raw!=='string'||raw.length!==2+W*H||!/^[1][nd][0ht]+$/.test(raw))return null;
  const cells=[...raw.slice(2)].map(v=>v==='0'?EMPTY:v);
  if(cells.some((v,i)=>v!==EMPTY&&!buildable(i%W,Math.floor(i/W))))return null;
  return {cells,night:raw[1]==='n'};
}
export function plane(width,height,yaw,zoom=1){ const s=Math.min(width/(W+2.3),height/(H*.58+3.0))*zoom;return {s,u:width/2,v:height*.59,c:Math.cos(yaw),sn:Math.sin(yaw),eye:.50,up:.866}; }
export function project(cam,x,z,y=0){
  x-=W/2;z-=H/2;
  const u=cam.c*x-cam.sn*z,d=cam.sn*x+cam.c*z;
  return [cam.u+cam.s*u,cam.v+cam.s*(d*cam.eye-y*cam.up),d*cam.up+y*cam.eye];
}
export function unproject(cam,sx,sy){
  const u=(sx-cam.u)/cam.s,d=(sy-cam.v)/(cam.s*cam.eye);
  return [u*cam.c+d*cam.sn+W/2,-u*cam.sn+d*cam.c+H/2];
}
