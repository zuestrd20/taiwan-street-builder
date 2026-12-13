import {W,H,EMPTY,HOUSE,TREE,get,street,plane,project,unproject} from './world.mjs';

const pi=Math.PI, tau=pi*2, teal='#193a31';
const façades=[
  ['#e6be8e','#b48262','#f1d5a0','#b26541'],
  ['#91b9a8','#628d83','#c2d3b1','#315e58'],
  ['#e8a688','#b17663','#f4cdb5','#a14e4a'],
  ['#cdb2a2','#9a867e','#e6caaf','#7b605b'],
  ['#dfd2a6','#ae9d78','#f7e5b5','#9e764c'],
  ['#b0c4c2','#789795','#dce5ce','#597270']
];
const shops=[['冰果室','#a53b32','#ffda84'],['茶行','#325b4a','#ffe1a3'],['修鞋','#6e493b','#f8d8a1'],['碗粿','#956027','#ffe196'],['小書店','#405c64','#fed0a0'],['飯糰','#954e42','#ffe882'],['花室','#693e58','#ffd9ca']];
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const mix=(a,b,t)=>{
  const v=a.slice(1),w=b.slice(1);
  const component=k=>Math.round(parseInt(v.slice(k,k+2),16)*(1-t)+parseInt(w.slice(k,k+2),16)*t).toString(16).padStart(2,'0');
  return '#'+[0,2,4].map(component).join('');
};
const r=(i)=>{const n=Math.sin((i+12.1)*79.137)*14091.783;return n-Math.floor(n);};
const sh=(c,n)=>mix(c,'#132238',n*.62);
const tone=(i,j)=>i+10*j;

export function drawScene(ctx,width,height,cells,opts){
  const cam=plane(width,height,opts.yaw,opts.zoom), m=opts.nightAmount;
  const {c,sn,s}=cam;
  const P=(x,z,y=0)=>project(cam,x,z,y);
  const faces=[], hits=[];
  const vertices=(arr)=>arr.map(v=>P(v[0],v[1],v[2]||0));
  function shape(points,fill,stroke,width=.75){
    if(!points.length)return;
    ctx.beginPath();
    points.forEach(([x,y],i)=>{i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  const rect=(x,z,w,d,y=0)=>[[x,z,y],[x+w,z,y],[x+w,z+d,y],[x,z+d,y]];
  const ground=(x,z,w,d,c,edge=null,y=0)=>shape(vertices(rect(x,z,w,d,y)),c,edge);
  const cb=(pts,draw,bias=0)=>{
    const pp=vertices(pts);faces.push([pp.reduce((a,v)=>a+v[2],0)/pp.length+bias,()=>draw(pp)]);
  };
  const poly=(pts,color,edge=null,bias=0)=>cb(pts,pp=>shape(pp,color,edge),bias);
  function box(x,z,y,w,d,h,col){
    const a=x+w,b=z+d,t=y+h;
    if(sn>0)poly([[a,z,y],[a,b,y],[a,b,t],[a,z,t]],col[1]);
    else poly([[x,z,y],[x,b,y],[x,b,t],[x,z,t]],col[1]);
    if(c>0)poly([[x,b,y],[a,b,y],[a,b,t],[x,b,t]],col[0]);
    else poly([[x,z,y],[a,z,y],[a,z,t],[x,z,t]],col[0]);
    poly(rect(x,z,w,d,t),col[2]);
  }
  function panel(x,z,y,w,h,fill,edge,letter=null,ink='#ffffff',layer=.024){
    if(c<=0.018)return;
    const pts=[[x,z,y],[x+w,z,y],[x+w,z,y+h],[x,z,y+h]];
    cb(pts,pp=>{
      shape(pp,fill,edge,.65);
      if(letter && s>13){
        const [a,b]=[pp[3],pp[2]], center=P(x+w/2,z,y+h*.49);
        ctx.save();ctx.translate(center[0],center[1]);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
        ctx.font='800 '+clamp(s*h*.71,4.2,19)+'px system-ui,sans-serif';
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink;
        ctx.fillText(letter,0,0,Math.hypot(b[0]-a[0],b[1]-a[1])*.92); ctx.restore();
      }
    },layer);
  }
  function windowPane(x,z,y,w,h,lit,bars){
    panel(x-.019,z,y-.025,w+.039,h+.05,sh('#ede1bc',m),null);
    panel(x,z+.012,y,w,h,lit>0 ? mix('#3f655d','#ffbf6d',lit) : sh('#456d64',m),null);
    if(bars && c>0.018){
      cb([[x,z+.016,y],[x+w,z+.016,y+h]],()=>{ctx.beginPath();
        for (const k of [.27,.54,.81]){
          const a=P(x+w*k,z+.021,y), b=P(x+w*k,z+.021,y+h);
          ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
        }
        const a=P(x,z+.021,y+h*.52),b=P(x+w,z+.021,y+h*.52);
        ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
        ctx.strokeStyle=sh('#213d38',m);ctx.lineWidth=Math.max(.7,s*.021);ctx.stroke();
      },.052);
    }
  }
  function ellipse(x,z,y,rx,ry,fill,depthBias=0){
    cb([[x,z,y]],(pp)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(pp[0][0],pp[0][1],Math.max(.8,s*rx),Math.max(.6,s*ry),0,0,tau);ctx.fill();},depthBias);
  }
  const sky=ctx.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,mix('#aac5b7','#192c49',m));sky.addColorStop(1,mix('#e8ddae','#202f3e',m));
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  // The board sits in a little misty basin, not on a blank sheet.
  for(let i=1;i>=0;i--){
    const ridges=[];
    const base=height*(.33 + i*.054);
    for(let k=0;k<=35;k++){
      const yy=base+Math.sin(k*.51+i*1.2)*height*.033+Math.sin(k*.21+i)*height*.079;
      ridges.push([k*width/35,yy]);
    }
    shape([[0,base],...ridges,[width,base+height*.12],[0,base+height*.12]],mix(i?'#96b2a1':'#a0bbab',i?'#2b4054':'#26394f',m));
  }
  if(m>.04){
    for(let i=0;i<26;i++){
      ctx.globalAlpha=m*(.3+r(i)*.65);ctx.fillStyle='#f5eac2';
      ctx.fillRect(r(i+40)*width,height*(.04+r(i+80)*.18),1.4,1.4);
    }
    ctx.globalAlpha=1;
  }
  const moon=P(W*.88,-.4,1.7);
  ctx.fillStyle=mix('#f5d592','#ffe9ac',m);ctx.beginPath();ctx.arc(clamp(moon[0],width*.75,width*.89),height*.16,clamp(s*.4,12,30),0,tau);ctx.fill();

  const margin=.48,sz=H+2*margin+0.28;
  const slab=[[-margin,-margin,0],[W+margin,-margin,0],[W+margin,H+margin+.28,0],[-margin,H+margin+.28,0]];
  const under=slab.map(([x,z])=>[x+.26,z+.21,-.31]);
  shape(vertices(under),m>.5?'#202d3e88':'#566f5e48');
  // Layered cut edge on the diorama.
  for(let i=0;i<4;i++){
    const a=slab[i],b=slab[(i+1)%4];
    shape(vertices([a,b,[b[0],b[1],-.34],[a[0],a[1],-.34]]),sh(i%2?'#7d8f6d':'#879779',m),'#203f3928');
  }
  ground(-margin,-margin,W+margin*2,sz,sh('#a6b18e',m),'#29443a40');
  for (let z=0;z<H;z++){
    for (let x=0;x<W;x++){
      const v=get(cells,x,z), k=tone(x,z);
      if(z%2){
        ground(x,z,1,1,sh('#6c7974',m));
        ground(x+.1,z+.475,.34,.032,sh('#dbd3ac',m),null,.002);
        ground(x,z+.028,1,.053,sh('#c8c0a0',m),null,.003);
        ground(x,z+.925,1,.053,sh('#c8c0a0',m),null,.003);
      }else{
        const tile=v===HOUSE?'#d8c8a5':v===TREE?'#aeb792':r(k)>.5?'#c3c6a2':'#cbd0ad';
        ground(x+.015,z+.015,.97,.97,sh(tile,m),sh('#acb28c',m));
        if(v===EMPTY){
          const pt=P(x+.5,z+.50,.007);ctx.fillStyle=mix('#849776','#566a72',m);
          ctx.fillRect(pt[0]-1.1,pt[1]-1.1,2.2,2.2);
        }
      }
    }
  }
  ground(-margin,H-.003,W+margin*2,.42,sh('#6a7973',m),null,.003);
  for(let x=0;x<W;x++){ ground(x+.22,H+.17,.38,.025,sh('#d3cba4',m),null,.005); }
  if(opts.selection){
    const [x,z]=opts.selection;
    if(z>=0&&z<H&&x>=0&&x<W){
      ground(x+.024,z+.024,.952,.952,z%2?'#e26a6666':'#ffe8a897',z%2?'#f0ac92':'#fff6d7',.012);
    }
  }

  const ordered=[];
  for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(get(cells,x,z)===HOUSE)ordered.push(x+z*W);
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){
    const v=get(cells,x,z); if(v===EMPTY)continue;
    const seed=tone(x,z);
    if(v===TREE){
      const trunk=['#6a563d','#4b4836','#9a7752'].map(x=>sh(x,m));
      box(x+.456,z+.483,0,.086,.09,.43,trunk);
      for(let i=0;i<4;i++){const col=['#6b956e','#82a37e','#598464','#acb88a'][i];ellipse(x+.35+r(seed+i)*.27,z+.46+i*.03,.46+r(seed+6+i)*.28,.15+r(seed+i)*.10,.13+r(seed+i+17)*.09,sh(col,m));}
      continue;
    }
    const [face,side,roof,trim]=façades[(x+2*z)%façades.length].map(v=>sh(v,m));
    const sRow=street(cells,x,z), row=sRow.length>=3;
    const X=x+.07,Z=z+.09, width=.86, depth=.74, tall=1.22+r(seed)*.22;
    const front=Z+depth, wallAt=front-.122, base=.42;
    const regions=[rect(X-.031,Z-.021,width+.062,depth+.041,tall+.044)];
    const vz=c>0 ? front : Z, vx=sn>0 ? X+width : X;
    regions.push([[X,vz,0],[X+width,vz,0],[X+width,vz,tall],[X,vz,tall]],
                 [[vx,Z,0],[vx,front,0],[vx,front,tall],[vx,Z,tall]]);
    for(const reg of regions){
      const pp=vertices(reg);
      hits.push({x,z,pp,depth:pp.reduce((a,v)=>a+v[2],0)/pp.length});
    }
    const duration=opts.night===false?0:clamp((opts.nightElapsed-(ordered.indexOf(x+z*W)*82))/320,0,1);
    const lit=m*duration;
    // Shaded ground-floor shop recess and a roof covering the public arcade.
    box(X,Z,0,width,.57,base,[sh('#a79772',m),side,trim]);
    ground(sRow.left?x+.001:x+.045,z+.660,sRow.left&&sRow.right?.999:.954,.29,sh('#dac6a0',m),null,.016);
    box(X+.037,wallAt-.009,.015,width-.075,.025,.341,[mix(sh('#3d5850',m),'#de9c56',lit*.73),side,trim]);
    box(X,Z,base,width,depth,tall-base,[face,side,roof]);
    const apronX=sRow.left?x+.002:X-.035, apronEnd=sRow.right?x+.998:X+width+.035;
    box(apronX,Z+.54,.365,apronEnd-apronX,.3,.055,[trim,side,roof]);
    const column=['#eee0bb','#a29471','#f3e4c0'].map(v=>sh(v,m));
    box(X,front-.032,0,.085,.095,.369,column);
    box(X+width-.085,front-.032,0,.085,.095,.369,column);
    const zFace=front+.018;
    windowPane(X+.15,zFace,.62,.22,.31,lit*(r(seed)<.8?.88:.2),true);
    windowPane(X+.49,zFace,.62,.22,.31,lit*(r(seed+5)<.76?.87:.2),true);
    if(tall>1.36)windowPane(X+.27,zFace,1.037,.31,.173,lit*.54,true);
    if(row||r(seed)>.58){
      const [name,col,ink]=shops[(x+z*2)%shops.length];
      panel(X+.157,zFace+.027,.448,.55,.122,mix(sh(col,m),col,lit*.87),sh('#f0d899',m),name,mix(ink,'#fff4be',lit),.30);
      // On the corner of a continuous street, a second sign drops vertically beside the window.
      if(row&&!sRow.right)panel(X+.71,zFace+.024,.633,.103,.32,mix(sh('#ae4e44',m),'#ba5647',lit),sh('#fee1a2',m),null,'#ffffff',.20);
    }
    box(X-.031,Z-.021,tall,width+.062,depth+.041,.044,[trim,side,roof]);
    box(X+.04,Z+.025,tall+.044,width-.08,.07,.08,[face,side,roof]);
    box(X+.05,front-.06,tall+.044,width-.1,.064,.07,[face,side,roof]);
    if(r(seed)>.42){
      const tank=['#789a91','#577975','#bcc7aa'].map(v=>sh(v,m));
      box(X+.59,Z+.13,tall+.052,.112,.118,.092,[side,side,trim]);box(X+.562,Z+.109,tall+.14,.17,.16,.111,tank);
    }
    if(lit>.08 && c>.2){
      cb([[x+.5,z+.91,.03]],pp=>{
        const [px,py]=pp[0];ctx.save();ctx.translate(px,py);ctx.scale(1,.55);
        const glow=ctx.createRadialGradient(0,0,1,0,0,s*.29);
        glow.addColorStop(0,'rgba(255,191,102,'+lit*.45+')');glow.addColorStop(1,'rgba(255,168,65,0)');
        ctx.fillStyle=glow;ctx.fillRect(-s*.30,-s*.30,s*.6,s*.6);ctx.restore();
      },.28);
    }
  }
  faces.sort((a,b)=>a[0]-b[0]).forEach(f=>f[1]());
  cam.hits=hits.sort((a,b)=>b.depth-a.depth);
  return cam;
}

export function pointToTile(cam,x,y){
  for(const r of cam.hits||[]){
    let inside=false;
    for(let i=0,j=r.pp.length-1;i<r.pp.length;j=i++){
      const [a,b]=r.pp[i], [c,d]=r.pp[j];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
    }
    if(inside)return [r.x,r.z];
  }
  const [tx,tz]=unproject(cam,x,y);return [Math.floor(tx),Math.floor(tz)];
}
