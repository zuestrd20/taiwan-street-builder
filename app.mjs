import {W,H,EMPTY,HOUSE,TREE,buildable,blank,demo,get,build,counts,encode,decode,plane} from './world.mjs';
import {drawScene,pointToTile} from './view.mjs?v=2';
const $=id=>document.getElementById(id);
const stash='streets-under-arcades-v1';
let saved=null, shared=null;
try { saved=decode(localStorage.getItem(stash)); } catch {}
shared=decode(new URLSearchParams(location.hash.slice(1)).get('scene'));
const initial=shared||saved||{cells:demo(),night:false};
let cells=initial.cells, night=initial.night, tool=HOUSE, history=[], yaw=.43, zoom=1, selection=null, keyboard=[3,4], camera;
let liveAmount=night?1:0, lag=night?1200:0, last=0, request=0, pointer=null, lastWidth=0,lastHeight=0;
const canvas=$('map'), ctx=canvas.getContext('2d',{alpha:false});
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const status=(s)=>{$('status').textContent=s;};
const fit=(x,a,b)=>Math.max(a,Math.min(x,b));
function persist(){
  try{localStorage.setItem(stash,encode(cells,night));}catch{}
  if(location.hash.startsWith('#scene=')){
    // The incoming link is a snapshot. Editing it is local until another explicit share.
    try{historyReplace(location.pathname+location.search);}catch{}
  }
}
function historyReplace(url){window.history.replaceState(null,'',url);}
function renderStats(){
  const c=counts(cells);
  $('counts').textContent=`${c.homes} 棟街屋　·　${c.rows} 排連街　·　${c.trees} 棵樹`;
  $('undo').disabled=!history.length;
  $('night').setAttribute('aria-pressed',String(night));
  $('night').textContent=night?'☀  切回日景':'☾  切換夜景';
  $('time-label').textContent=night?'街區夜景':'街區日景';
  $('scene-label').textContent=night?'看騎樓慢慢亮起來':'拖曳街區看不同角度';
  $('hint').textContent=(tool===HOUSE?'點空地建街屋':tool===TREE?'點地塊種樹':'點街屋或樹拆除')+' · 拖曳旋轉';
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===tool));
}
function draw(now){
  request=0;
  const bounds=canvas.getBoundingClientRect(), w=bounds.width,h=bounds.height;
  if(!ctx||w<2||h<2)return;
  const dpr=fit(devicePixelRatio||1,1,2);
  if(lastWidth!==w||lastHeight!==h||canvas.width!==Math.round(w*dpr)){
    canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr); lastWidth=w;lastHeight=h;
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const delta=last?fit(now-last,0,40):16; last=now;
  const target=night?1:0;
  if(reduce.matches){liveAmount=target;lag=night?2400:0;}
  else {liveAmount+=Math.sign(target-liveAmount)*Math.min(Math.abs(target-liveAmount),delta/530); lag=night?lag+delta:0;}
  camera=drawScene(ctx,w,h,cells,{yaw,zoom,night,nightAmount:liveAmount,nightElapsed:lag,selection});
  if(Math.abs(target-liveAmount)>.005||(night&&lag<2150)) queue(); else last=0;
}
function queue(){if(!request)request=requestAnimationFrame(draw);}
function setBoard(next,label){
  if(next===cells)return false;
  history.push(cells);if(history.length>36)history.shift();
  cells=next;persist();renderStats();queue();status(label);
  return true;
}
function place(x,z){
  if(!buildable(x,z)){status('灰色路面不能建造。請點有格線的地塊。');return;}
  const prev=get(cells,x,z);
  if(prev===tool){if(tool!==EMPTY)status('這一格已經放好了，試試旁邊的一格。');return;}
  if(prev!==EMPTY&&tool!==EMPTY){status('這一格已使用。先拆除，就能換成別的建物。');return;}
  const next=build(cells,x,z,tool), before=counts(cells).rows, after=counts(next).rows;
  if(tool===HOUSE)setBoard(next,after>before?'三格連成一排，街屋掛上招牌了！':'新街屋蓋好了。相鄰三棟會長成連街。');
  if(tool===TREE)setBoard(next,'種下一棵樹。');
  if(tool===EMPTY)setBoard(next,'已拆除。');
}
function tileAt(x,y){
  const b=canvas.getBoundingClientRect();
  const cam=camera||plane(b.width,b.height,yaw,zoom);
  return pointToTile(cam,x-b.left,y-b.top);
}
function rotate(amount){
  yaw=(yaw+amount)%(2*Math.PI); selection=null;queue();
}
function magnify(amount){zoom=fit(zoom+amount,.69,1.54);queue();}
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointer)return;
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,old:e.clientX,dragging:false};
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(pointer?.id===e.pointerId){
    if(!pointer.dragging&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>7){
      pointer.dragging=true;canvas.classList.add('drag');
    }
    if(pointer.dragging){rotate((e.clientX-pointer.old)*.012);pointer.old=e.clientX;return;}
  }
  if(e.pointerType==='mouse'){selection=tileAt(e.clientX,e.clientY);queue();}
});
canvas.addEventListener('pointerup',e=>{
  if(pointer?.id!==e.pointerId)return;
  const drag=pointer.dragging; pointer=null;canvas.classList.remove('drag');
  if(!drag){const [x,z]=tileAt(e.clientX,e.clientY); selection=[x,z];place(x,z);queue();}
});
const cancel=(e)=>{if(pointer?.id===e.pointerId){pointer=null;canvas.classList.remove('drag');}};
canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('lostpointercapture',cancel);
canvas.addEventListener('pointerleave',()=>{if(!pointer) {selection=null;queue();}});
canvas.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();magnify(-Math.sign(e.deltaY)*.08);},{passive:false});
canvas.addEventListener('focus',()=>{selection=keyboard;queue();});
canvas.addEventListener('blur',()=>{selection=null;queue();});
canvas.addEventListener('keydown',e=>{
  const maps={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-2],ArrowDown:[0,2]};
  if(maps[e.key]){e.preventDefault();const d=maps[e.key];keyboard=[fit(keyboard[0]+d[0],0,W-1),fit(keyboard[1]+d[1],0,H-1)];selection=keyboard;status(`選到第 ${keyboard[1]/2+1} 排、第 ${keyboard[0]+1} 格。`);queue();}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();place(...keyboard);}
});
for(const b of document.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>{tool=b.dataset.mode;renderStats();});
$('night').addEventListener('click',()=>{night=!night;if(night)lag=0;persist();renderStats();queue();status(night?'天黑了，騎樓的燈會依序亮起。':'切回白天。');});
$('left').addEventListener('click',()=>rotate(-Math.PI/6)); $('right').addEventListener('click',()=>rotate(Math.PI/6));
$('zoom-in').addEventListener('click',()=>magnify(.14)); $('zoom-out').addEventListener('click',()=>magnify(-.14));
$('example').addEventListener('click',()=>setBoard(demo(),'已載入範例街景。下一步可以試著加入街屋或切換夜景。'));
$('reset').addEventListener('click',()=>{setBoard(blank(),'已清空街區。可用「復原」找回剛才的街景。');});
$('undo').addEventListener('click',()=>{if(history.length){cells=history.pop();persist();renderStats();queue();status('已復原上一步。');}});
$('share').addEventListener('click',async()=>{
  const u=new URL(location.href);u.hash='scene='+encode(cells,night);
  const input=document.createElement('input');input.readOnly=true;input.value=u.href;
  input.setAttribute('aria-label','你的街景分享連結');
  const label=document.createElement('span');label.textContent='把這個街景連結貼給朋友： ';
  $('status').replaceChildren(label,input);
  try{await navigator.clipboard.writeText(u.href);label.textContent='街景連結已複製： ';}
  catch{input.focus();input.select();}
});
renderStats();
if(shared) status('已打開分享的街景。改動只存在自己的瀏覽器。');
else if(saved) status('已還原上次的街區。');
new ResizeObserver(queue).observe(canvas);
queue();
