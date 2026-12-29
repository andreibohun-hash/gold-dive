/* Close-up of the sorting table. All positions are projected from the same
   virtual 420-wide frame that input uses. The player can pick any top face. */
(function(){
'use strict';
const {T,TAU,PI,clamp,mix,step,smooth,ease,V,color,light,mesh,group,solid,paint,box,rounded,tile,slab,tube,
  ring,bead,fuse,canvasMap,glowMap,halo,shadow,coinBatch,jewel}=GoldArt;
const {sin,cos,hypot,sqrt,min,max,abs,exp}=Math;
const GOLD=['#fff5b4','#ffc454','#fe8f12','#7f2e12','#f09d17','#fff399','#e08a13','#ffffd2'];
const TRIM=[
  ['#fff8a4','#ffcb21','#ff9611','#993805','#ed7707','#fff7a4','#ffb10c','#ffffe0'],
  ['#f8fcff','#bde5ff','#74a9d8','#214571','#86bedf','#fff','#6898ca','#e9ffff'],
  ['#ffdec6','#ff9c6a','#d6562f','#762239','#cd482d','#ffe3c3','#f27a46','#fff3c9']
];
const ENAMEL=[0xf28d13,0x2175ac,0xe54432],SHADE=[0x94400a,0x123863,0x8a2031];
// A narrow warm strip light, window and dark cabinet reflected in each band.
function metalCap(stops){
  return new T.MeshMatcapMaterial({matcap:canvasMap(256,256,(c,w,h)=>{
    const g=c.createLinearGradient(98,0,155,h);
    const pos=[0,.24,.455,.535,.615,.79,.925,1];
    pos.forEach((v,i)=>g.addColorStop(v,stops[i]));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    let lamp=c.createRadialGradient(64,68,1,64,68,65);
    lamp.addColorStop(0,'rgba(255,255,255,.92)');lamp.addColorStop(.33,'rgba(255,252,238,.64)');lamp.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=lamp;c.fillRect(0,0,w,h);
    const side=c.createLinearGradient(0,0,w,0);
    for(const [x,a] of [[0,.5],[.09,0],[.22,.3],[.35,0],[.65,0],[.83,.24],[.94,0],[1,.52]])side.addColorStop(x,'rgba(55,19,3,'+a+')');
    c.fillStyle=side;c.fillRect(0,0,w,h);
  })});
}
// Arched lid, rounded corner bands, velvet pockets, hardware, a real minted
// medallion and a small stack that fills up as the player makes deposits.
function chest(scene,mint,m){
  const root=group(scene),body=group(root),lid=group(root,0,1.3,-32);
  const gold=metalCap(GOLD),trim=metalCap(TRIM[m]),bodyMat=solid(ENAMEL[m],.36,.1);
  const dark=solid(SHADE[m],.59,.18),edge=solid(0x5b281c,.62),black=paint(0x150f21);
  const linings=[0x753000,0x0e2e53,0x630e20],felt=paint(linings[m]);
  const bright=solid(0xffeaae,.31,.2);
  // Chest lower box. The middle of the opening is kept empty for thrown coins.
  slab(body,edge,110,9,65,10,0,-34,0,2.4);
  slab(body,trim,113,6,68,10,0,-30,0,2.1);
  slab(body,dark,109,23,63,8,0,-17.5,0,2);
  slab(body,bodyMat,108,19,65,8,0,-17.2,0,1.5);
  slab(body,edge,115,8,70,10,0,-4,0,2.1);
  slab(body,trim,115,7,70,10,0,0,0,2.12);
  slab(body,bright,111,.8,66,8.2,0,3.54,0,.29);
  slab(body,dark,103,1.5,58,8,0,3.66,0,.4);
  slab(body,felt,96,1.1,50,7,0,4.24,2,.48);
  slab(body,black,88,.8,39,7,0,4.64,.7,.28);
  for(const s of [-1,1]){
    for(const h of [-1,1]){
      slab(body,dark,14,7,13,4,43*s,-38,22*h,1.4);
      slab(body,trim,16,5.7,14,4,43*s,-36,22*h,1.2);
    }
    tile(body,edge,14,31,6,3,39*s,-15,32,1);
    tile(body,trim,11.5,31,7,3,39*s,-14.5,32.4,1.5);
    for(const y of [-7,-22]){
      const rivet=bead(body,gold,2.18,s*39,y,36.4);rivet.scale.z=.53;
    }
    const handle=ring(body,trim,8,2.4,s*55,-11.5,-1);
    handle.rotation.set(0,PI/2,0);
    const hinge=tube(body,gold,3.7,24,32*s,4,-32);
    hinge.rotation.z=PI/2;
    for(const z of [-25.5,24.5])bead(body,bright,1.69,49*s,3.34,z).scale.y=.5;
  }
  // Lock plate with hand-built keyhole.
  tile(body,edge,25,24,5,6,0,-14,34,1.7);
  tile(body,gold,23,22,6,5,0,-13,36,1.8);
  const hole=tube(body,black,3.3,1,0,-11,39.1);
  hole.rotation.x=PI/2;
  tile(body,black,3.35,7,.65,1,0,-15,39.2,.22);
  // The lid's crest and side rails all follow its spring.
  tile(lid,edge,111,61,12,16,0,31,-1,3.6);
  tile(lid,trim,111,61,10.5,15,0,32,1.3,3.38);
  tile(lid,dark,101.4,51,5,12,0,32,5.5,1.8);
  tile(lid,bodyMat,96,46,3.6,10,0,31.8,6.7,1.4);
  tile(lid,dark,85,32,2.8,7,0,32,7.44,1.23);
  for(const s of [-1,1]){
    tile(lid,trim,8,55,7,3,39*s,31,7.71,1.48);
    for(const y of [8,54])bead(lid,bright,1.94,s*39,y,11.28);
    tile(lid,gold,5.9,5.9,1.5,1.5,s*30,33,10.3,.52).rotation.z=PI/4;
  }
  const mount=tube(lid,edge,30,7.3,0,34,9.3,40);
  mount.rotation.x=PI/2;
  const band=ring(lid,trim,28.7,2.26,0,34,13);
  band.rotation.x=0;
  // The outside of the lid is a second piece of furniture. Its embossed
  // check becomes visible only after the last coin of the metal lands.
  tile(lid,dark,109,61,6.6,12,0,31,-6.5,2);
  tile(lid,trim,105,58,7.8,11,0,31,-8.22,2);
  tile(lid,bodyMat,97,51,5,8,0,31,-11,1.9);
  for(const s of [-1,1]){
    tile(lid,trim,8,55,7,3,38*s,31,-12.1,1);
    for(const y of [10,52])bead(lid,bright,1.94,s*38,y,-16);
  }
  const lock=group(lid,0,31,-14);
  const seal=tube(lock,gold,23,4,0,0,-1.2,32);
  seal.rotation.x=PI/2;
  const sealInset=tube(lock,solid(0x129065,.4),19,5,0,0,-3.3,32);
  sealInset.rotation.x=PI/2;
  tile(lock,bright,8.4,16,2.4,2.5,-7,-3.8,-6.35,1).rotation.z=-PI*.23;
  tile(lock,bright,8.4,26,2.4,2.5,4,.02,-6.4,1).rotation.z=PI*.21;
  fuse(body);fuse(lid);
  const coin=mesh(lid,mint.geometry,mint.materials[m],0,34,15.25);
  coin.rotation.x=PI/2;coin.scale.setScalar(54);
  const glow=halo(lid,METALS[m].color,106,0,32,14,.32);
  const shine=halo(lid,0xfffcde,25,-17,52,22,1,true);
  const filling=coinBatch(root,mint,24,true,[m]),rnd=mulberry32(702+m),heap=[];
  for(let i=0;i<20;i++){
    const j=i%5,k=(i/5)|0;
    heap.push({x:(j-2)*14+(rnd()-.5)*8,y:5.21+k*2.7,z:(rnd()-.5)*20,
      r:20+rnd()*5,ax:(rnd()-.5)*.51,ay:(rnd()-.5)*1.5,az:(rnd()-.5)*.48});
  }
  let prev=-1;
  function show(t,bounce,selection,progress,hit,closing,wrong){
    const hinge=smooth(step(.115,.472,closing));
    const tap=closing>=.47?exp(-11*(closing-.47))*sin((closing-.47)*33):0;
    lid.rotation.x=mix(-.48-.12*selection-.13*bounce-.025*sin(t*2.84+m*2.32),PI/2,hinge)-tap*.13;
    lid.position.y=1.3+hinge*5;
    coin.visible=hinge<.65;
    const pulse=.5+.5*sin(t*5.2);
    coin.scale.setScalar(54+selection*(4+3*pulse)+7*bounce);
    coin.rotation.z=.074*selection*sin(t*6.4)+wrong*.22;
    glow.visible=hinge<.5&&(selection>0||hit>.01);
    glow.material.opacity=selection*(.24+.17*pulse)+hit*.4;
    const glint=((t*1.1+m*1.14)%4.31)/.62;
    shine.visible=(glint<1||hit>.1)&&hinge<.54;shine.scale.setScalar((glint<1?sin(PI*glint)*26:0)+hit*31);
    shine.material.rotation=glint*2;
    const num=progress<=0?0:Math.ceil(progress*20);
    filling.batches[m].visible=num>0&&hinge<.84;
    if(num!==prev){
      filling.begin();
      for(let i=0;i<num;i++){
        const o=heap[i];filling.add(m,o.x,o.y,o.z,o.r,o.ax,o.ay,o.az);
      }
      filling.end();prev=num;
    }
  }
  return {root,body,lid,coin,show};
}
// Sunburst inlaid velvet and the stepped metal surround. Drawn once at each
// aspect ratio, it remains behind all projected geometry and dynamic shadows.
function inlay(W,H,L,n){
  const rnd=mulberry32(9501+n);
  const hues=[['#178786','#05535f','#022237'],['#176f91','#124465','#051e35'],
    ['#984561','#5a2848','#281329'],['#0b927a','#005d5a','#082d38'],
    ['#655299','#423867','#1e213e'],['#226192','#114077','#121e41'],
    ['#178175','#075552','#082b37'],['#983779','#53356a','#251839'],['#208f9d','#084964','#061b32']][n-1];
  return canvasMap(W*2,Math.ceil(H*2),c=>{
    c.scale(2,2);
    const y0=L.start-24,y1=L.bottom+26,mid=(y0+y1)/2;
    let base=c.createRadialGradient(W/2,mid,32,W/2,mid,H*.49);
    base.addColorStop(0,hues[0]);base.addColorStop(.72,hues[1]);base.addColorStop(1,hues[2]);
    c.fillStyle=base;c.fillRect(0,0,W,H);
    // Faint fabric nap, never a texture over coins.
    for(let i=0;i<19000;i++){
      c.fillStyle=i%2?'rgba(246,242,209,.061)':'rgba(0,0,15,.11)';
      c.fillRect(rnd()*W,rnd()*H,.8+rnd()*.59,.54);
    }
    function circle(x,y,r,width,col){
      c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
    }
    function line(x,y,x2,y2,width,col){
      c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();
    }
    function lozenge(x,y,w,h,fill){
      c.beginPath();c.moveTo(x,y-h);c.lineTo(x+w,y);c.lineTo(x,y+h);c.lineTo(x-w,y);c.closePath();c.fillStyle=fill;c.fill();
    }
    c.save();c.translate(W/2,mid);c.scale(1,.878);
    for(let i=0;i<60;i++){
      c.rotate(TAU/60);c.beginPath();c.moveTo(-2,88);c.lineTo(-3,340);c.lineTo(3,354);c.lineTo(.9,80);
      c.fillStyle='rgba(233,239,175,.031)';c.fill();
    }
    for(const [s,k] of [[184,1],[142,1.3],[134,2],[127,1],[112,1],[88,3],[81,1],[69,1.4]]){
      circle(0,0,s,k,'rgba(255,221,134,.24)');
    }
    for(let i=0;i<24;i++){c.rotate(TAU/24);lozenge(0,100,3,i%3===0?10:5,'rgba(255,226,137,.32)');}
    for(let i=0;i<8;i++){c.rotate(PI/4);lozenge(0,44,10,33,'rgba(255,229,144,.18)');}
    c.restore();
    // The top arcade slots into a thick brass rail.
    const top=c.createLinearGradient(0,0,0,y0+10);
    top.addColorStop(0,'#093849');top.addColorStop(1,'#021923');
    c.fillStyle=top;c.fillRect(0,0,W,y0);
    for(let x=0;x<W+50;x+=37){
      line(x,0,x+20,y0,1.25,'rgba(114,204,212,.081)');
    }
    for(let i=0;i<3;i++){
      const x=L.x[i],y=L.bin-18;
      for(const [r,w,col] of [[78,6,'#111f28'],[76,2,'#c68634'],[71,4,'#1c5d73'],[67,1,'#f8ca77']])circle(x,y,r,w,col);
    }
    function strip(y,w){
      const gr=c.createLinearGradient(0,y,0,y+w);
      [[0,'#402313'],[.11,'#ffec9f'],[.24,'#e69b33'],[.43,'#814523'],[.72,'#3f2825'],[.88,'#ca8033'],[1,'#271a1e']].forEach(([f,v])=>gr.addColorStop(f,v));
      c.fillStyle=gr;c.fillRect(0,y,W,w);
    }
    strip(y0-18,15);strip(y1-5,14);
    for(const side of [-1,1]){
      c.save();if(side>0){c.translate(W,0);c.scale(-1,1);}
      const shade=c.createLinearGradient(0,0,34,0);
      shade.addColorStop(0,'rgba(5,9,22,.75)');shade.addColorStop(1,'rgba(5,9,22,0)');
      c.fillStyle=shade;c.fillRect(0,y0-4,38,y1-y0);
      const end=y1-9;
      for(const [dx,w,col] of [[0,16,'#241822'],[1,8,'#945129'],[3.5,3,'#fec567'],[6.1,1,'#fff5c3'],[9,1.2,'#6b4d34'],[14,1,'#cb974f']]){
        line(dx+6,y0-4,dx-6,end,w,col);
      }
      for(const y of [y0+11,y0+25,end-18,end-4]){
        const x=14-((y-y0)/(end-y0))*10;lozenge(x,y,3.5,6,'#ffd174');
      }
      c.restore();
    }
    const underside=c.createLinearGradient(0,y1,0,H);
    underside.addColorStop(0,'#0a2939');underside.addColorStop(.36,'#16405a');underside.addColorStop(1,'#041928');
    c.fillStyle=underside;c.fillRect(0,y1+9,W,H-y1-9);
  });
}
function contactMap(){
  return canvasMap(96,96,c=>{
    const f=c.createRadialGradient(48,48,0,48,48,47);
    f.addColorStop(0,'#fff');f.addColorStop(.615,'#fff');f.addColorStop(.75,'rgba(255,255,255,.5)');f.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=f;c.fillRect(0,0,96,96);
  });
}
function shadePool(scene,limit){
  const mat=new T.MeshBasicMaterial({map:contactMap(),transparent:true,opacity:.65,depthWrite:false,color:0x160c20});
  const geo=new T.PlaneGeometry(1,1);geo.rotateX(-PI/2);
  const bank=new T.InstancedMesh(geo,mat,limit);
  bank.frustumCulled=false;bank.instanceMatrix.setUsage(T.DynamicDrawUsage);bank.count=0;scene.add(bank);
  const d=new T.Object3D();
  return {
    begin(){bank.count=0;},
    add(x,y,z,sz,depth=sz,rx=0,rz=0){
      d.position.set(x,y,z);d.rotation.set(rx,0,rz);d.scale.set(sz,1,depth);d.updateMatrix();
      bank.setMatrixAt(bank.count++,d.matrix);
    },
    end(){bank.instanceMatrix.needsUpdate=true;}
  };
}
// Fixed-width perspective camera. A screen ray hits any requested height h
// above the felt at exactly the input coordinates. k is world units per pixel.
function projection(cam,h){
  const pitch=.966,si=sin(pitch),co=cos(pitch);
  const D=h/(2*Math.tan(36*PI/360));
  cam.position.set(0,D*si,D*co);cam.lookAt(0,0,0);
  cam.aspect=CFG.W/h;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const tmp={x:0,y:0,z:0,k:1};
  return function(x,y,height=0){
    const v=h/2-y;
    const k=(D*si-height)/(D*si-v*co);
    tmp.x=(x-CFG.W/2)*k;tmp.y=height;tmp.z=D*co-(D*co+v*si)*k;tmp.k=k;
    return tmp;
  };
}
function dimensions(H,top,bottom){
  const height=H-top-bottom;
  const scale=clamp((height-140)/615,.76,1.022);
  const bin=top+62+106*scale+clamp((height-810)*.1,0,20);
  const start=bin+80*scale+clamp((height-820)*.16,0,24);
  const last=H-bottom-82-clamp((height-850)*.12,0,25);
  return {H,top,foot:bottom,x:[73,210,347],bin,scale,start,bottom:last,span:last-start,gate:bin+68*scale};
}
// The tipping point of the live stack trails the hand slightly on turns.
function stackPlace(hand,i,N,t,id){
  const f=(i+.5)/max(N,1),height=min(5.8,75/max(1,N-1));
  const dt=max(0,t-(hand.at||0)),damp=exp(-dt*13)*cos(dt*14);
  const lean=clamp(hand.leadX||0,-18,18)*damp,stretch=clamp(hand.leadY||0,-8,8)*damp;
  const sway=sin(i*.28+t*5)*f*2.7;
  return {x:clamp(hand.x+f*f*lean+sway,35,385),
    y:hand.y-i*height+f*f*stretch-2.4*sin(5*t+i*.52),
    yaw:sin(id*2.7)*.135,roll:clamp(lean*.007,-.15,.15)*f};
}
function airPoint(f,i,t,L){
  const prog=step(f.at+i*CFG.POUR,f.at+i*CFG.POUR+CFG.FLIGHT,t);
  const phase=smooth(prog),from=f.origins[i],x=L.x[f.slot],y=L.bin;
  const height=min(117,28+hypot(x-from.x,y-from.y)*.18);
  return {x:mix(from.x,x+sin(i*4.77)*16,phase)+sin(i*2.4)*12*sin(PI*prog),
    y:mix(from.y,y+cos(i*4.38)*6,phase)-height*sin(PI*prog),prog,phase};
}
window.createTable=function(renderer,mint){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,.47,1,3300);
  light(scene);
  const cases=[0,1,2].map(m=>chest(scene,mint,m));
  const chips=coinBatch(scene,mint,175),under=coinBatch(scene,mint,350,true),shade=shadePool(scene,530);
  const hands=new T.Scene(),sky=coinBatch(hands,mint,350);
  const gleam=halo(scene,0xfffcdd,33,0,0,0,.98,true);
  const haloLight=halo(hands,0xffefa9,180,0,0,0,.7);
  const rays=halo(scene,0xffdc86,450,0,0,0,.66);
  const treasure=group(scene);
  const gems=LEVELS.map((l,i)=>jewel(treasure,l.hue,6+(i%4)));
  // A small replica of the lock behind the diving board, set into the felt.
  const setting=group(scene),rim=metalCap(GOLD);
  const brass=solid(0xbd8940,.4,.18),enamel=solid(0x065478,.35,.23),navy=solid(0x04243e,.68,.2);
  tube(setting,navy,56,4.2,0,-3,0,48);
  tube(setting,enamel,50,5,0,-1.25,0,48);
  ring(setting,brass,54,1.9,0,-.8,0);
  ring(setting,rim,48,1.1,0,1.9,0);
  ring(setting,navy,39,3,0,1,0);
  ring(setting,rim,36,1.7,0,2.5,0);
  for(let i=0;i<10;i++){
    const a=TAU*i/10,spoke=group(setting);
    spoke.rotation.y=a;
    slab(spoke,brass,3.8,3,16,1.4,0,2.2,28,.76);
    slab(spoke,navy,7.9,2,6,1.2,0,3.1,37,.62);
    slab(spoke,rim,7.1,2.5,4.2,.9,0,4.2,37,.64);
    bead(spoke,rim,1.73,0,1.8,44.1);
  }
  const s=new T.Shape();
  for(let i=0;i<10;i++){
    const a=TAU*i/10,r=i%2?14.8:25;
    if(!i)s.moveTo(0,r);else s.lineTo(r*sin(a),r*cos(a));
  }
  s.closePath();
  const star=mesh(setting,new T.ExtrudeGeometry(s,{depth:2.6,bevelSize:1.55,bevelThickness:1.5,bevelSegments:2}),rim,0,3.8,0);
  star.rotation.x=-PI/2;
  tube(setting,navy,5,1.2,0,8.25,-2,24);
  slab(setting,navy,4.8,1,11,1.5,0,8.31,4,.48);
  fuse(setting);
  let L,point,room,active,state,points=[],motions=[],motionEnd=-Infinity;
  function projectLocations(g){
    const by=clamp(L.span/CFG.BOARD,.79,1.16);
    return g.coins.map(c=>{
      const a=locationOf(g,c.id);
      const y=L.start+a.y*L.span/CFG.BOARD-c.h*(1.12+1.71*clamp((L.span-344)/141));
      const front=clamp((y-L.start)/L.span);
      const size=CFG.COIN*c.size*clamp(.967+.121*(front-.5)+.46*(by-1),.824,1.075);
      const x=clamp(a.x,5+size*.475,CFG.W-5-size*.475);
      return {x,y,size,tilt:0,turn:0};
    });
  }
  function arrange(g,t,instant=false){
    state=g;const targets=projectLocations(g);
    motions=[];motionEnd=-Infinity;
    for(const c of g.coins){
      const o=points[c.id],z=targets[c.id],d=hypot(z.x-o.x,z.y-o.y);
      if(instant||d<1||!g.piles[c.p].ids.includes(c.id)){
        points[c.id]=z;continue;
      }
      const at=t+.028+.011*(8-g.piles[c.p].row);
      const span=CFG.SETTLE+min(.111,d*.00042);
      motions.push({id:c.id,from:{...o},to:z,at,span,d});
      motionEnd=max(motionEnd,at+span);
    }
    return motions.length;
  }
  function updatePositions(t){
    if(!motions.length)return;
    for(const {id,from,to,at,span,d} of motions){
      const p=step(at,at+span,t),q=clamp(p/.78);
      const f=1-(1-q*q)**2;
      const kick=sin(PI*clamp((p-.75)/.25));
      const b=min(1,d/61),s=sin(PI*f);
      const o=points[id];
      o.x=mix(from.x,to.x,f)+sin(1.33*id)*s*5*b;
      o.y=mix(from.y,to.y,f)-kick*4*b;
      o.size=mix(from.size,to.size,f);
      o.tilt=(s*.31-kick*.09)*b;
      o.turn=s*sin(id*2.14)*.37*b;
    }
    if(t>=motionEnd)motions=[];
  }
  function prepare(g,H,top=0,bottom=0){
    if(!L||L.H!==H||L.top!==top||L.foot!==bottom||room!==g.n){
      L=dimensions(H,top,bottom);
      point=projection(camera,H);
      room=g.n;
      if(scene.background)scene.background.dispose();
      scene.background=inlay(CFG.W,H,L,g.n);
      gems.forEach((v,i)=>{v.visible=i===room-1;});
      const mid=point(210,L.start+L.span*.5,-8);
      setting.position.set(mid.x,mid.y-1.6,mid.z+1);setting.scale.setScalar(mid.k);
    }
    state=g;active=LEVELS[g.n-1];
    points=projectLocations(g);motions=[];motionEnd=-Infinity;
    return {L,points};
  }
  function drawChests(t,v,m){
    const {x,bin,scale}=L;
    for(let i=0;i<3;i++){
      const chest=cases[i],slot=active.order.indexOf(i);
      const isTarget=m===i?1:0,sel=v.focus?.[i]??isTarget;
      const elapsed=t-(v.hits?.[i]??-10),errTime=t-(v.wrong?.[i]??-10);
      const bounce=exp(-10*elapsed)*sin(elapsed*24),hit=exp(-5*elapsed),wrong=exp(-10*errTime)*sin(errTime*57);
      const held=v.hover===i&&isTarget;
      const k=scale*(1+.055*sel+.069*bounce+(held?.07:0));
      const arrived=state.banked[i]-(v.flights||[]).filter(f=>f.type===i).reduce((count,f)=>{
        const delivered=clamp(Math.floor((t-f.at-CFG.FLIGHT)/CFG.POUR)+1,0,f.ids.length);
        return count+f.ids.length-delivered;
      },0);
      const p=point(x[slot]+wrong*8,bin-6*sel+4*bounce,86);
      const z=chest.root;
      z.position.set(p.x,p.y,p.z);
      z.scale.set(p.k*k,p.k*k*(1-.09*bounce),p.k*k);
      z.rotation.set(-.187,(1-slot)*.085,wrong*.045,'YXZ');
      chest.show(t,bounce,sel,clamp(arrived/state.totals[i]),hit,arrived===state.totals[i]?elapsed:-1,wrong);
      const sh=point(x[slot],bin+26*scale,2);
      shade.add(sh.x,sh.y,sh.z,sh.k*163,sh.k*141);
    }
  }
  function layCoins(t,v,m){
    const {piles,coins}=state;
    for(const pile of piles){
      const ids=pile.ids;
      if(!ids.length)continue;
      const p=points[ids[0]],base=point(p.x+1,p.y+5,.06);
      shade.add(base.x,base.y,base.z,p.size*1.35*base.k);
      for(let j=0;j<ids.length;j++){
        const id=ids[j],o=points[id],c=coins[id],isTop=j===ids.length-1;
        const wait=.115*o.y/L.H+.083*(1+sin(id*3.1))*.5;
        const landed=v.reduced?1:step(v.entered+wait,v.entered+CFG.DEAL+wait,t);
        const fall=(1-landed)**3;
        const bounce=max(0,sin((landed-.65)*PI/.355))*(landed>.65?1:0);
        const touched=t-(v.reveal?.[pile.i]??-5);
        const wiggle=isTop&&touched<.5?sin(touched*25)*exp(-9*touched):0;
        const y=o.y-fall*(112+o.y*.55)-bounce*6-wiggle*7;
        const x=o.x+fall*38*sin(id*1.22)+wiggle*6*cos(id);
        // Four interleaved depth bands keep tilted neighbors from cutting
        // through a face. Each higher pile layer covers all four bands below.
        const cell=state.piles[state.spots[c.p]];
        const band=((cell.col&1)*2)^((cell.row&1)*3);
        const altitude=13+j*83+band*20.8+fall*102+5*bounce+wiggle*6;
        const pos=point(x,y,altitude);
        const size=o.size*pos.k;
        const pick=m===c.type&&isTop;
        const ax=c.pitch*.83+fall*2.36+wiggle*.31+o.tilt;
        const rz=c.roll+fall*3.13+wiggle*.25;
        const lum=(isTop?(pick?1.13:1):.66)*(m!==-1&&c.type!==m?.71:1);
        (isTop?chips:under).add(c.type,pos.x,pos.y,pos.z,size,ax,c.yaw+o.turn,rz,lum);
        if(landed>.5)shade.add(pos.x+.8,pos.y-size*.098,pos.z+2,size*1.24,size*1.24,ax,rz);
      }
    }
  }
  function handCoins(t,v,m){
    const n=state.held.length;
    haloLight.visible=n>0;
    for(let i=0;i<n;i++){
      const id=state.held[i],o=points[id];
      const entry=v.picked[id],k=step(entry.at,entry.at+CFG.PICK,t),f=ease(k);
      const now=stackPlace(v.hand,i,n,t,id),start=entry.from||o;
      const x=mix(start.x,now.x,f),y=mix(start.y,now.y,f)-sin(k*PI)*24;
      const h=mix(38,210+i*10.24,f),pos=point(x,y,h);
      const size=mix(o.size,72,f)*pos.k;
      sky.add(m,pos.x,pos.y,pos.z,size,-.19*f+sin(PI*k)*.83,now.yaw,now.roll,1.07);
      if(i===0){
        haloLight.position.set(pos.x,pos.y-18,pos.z);haloLight.scale.setScalar(pos.k*146);
        haloLight.material.color.set(METALS[m].color);haloLight.material.opacity=.52;
        const sh=point(x,y+21,84);
        shade.add(sh.x,sh.y,sh.z,sh.k*108);
      }
    }
    for(const f of v.flights){
      for(let i=0;i<f.ids.length;i++){
        const o=airPoint(f,i,t,L);if(o.prog>=1)continue;
        const pos=point(o.x,o.y,245+sin(o.prog*PI)*86+i*8);
        const s=pos.k*mix(71,26,o.phase);
        sky.add(f.type,pos.x,pos.y,pos.z,s,TAU*o.prog-.21,i*.29,o.prog*.63,1.08);
      }
    }
  }
  function finishFx(t,v){
    const dt=t-v.unlock;
    const prize=dt>=0;
    treasure.visible=rays.visible=prize;
    gleam.visible=false;
    setting.rotation.y=prize?PI*2*ease(dt/CFG.OPEN):0;
    if(!prize){
      const faces=state.piles.filter(p=>p.ids.length);
      const q=t/1.26,u=(q%1)*2.12;
      if(faces.length&&u<1&&t-v.entered>.54){
        const id=faces[(Math.floor(q)*43+12)%faces.length].ids.at(-1),o=points[id],c=state.coins[id];
        const p=point(o.x-o.size*.254,o.y-o.size*.277,79+c.h*9);
        gleam.position.set(p.x,p.y,p.z);gleam.scale.setScalar(30*p.k*sin(PI*u));gleam.material.rotation=u*1.56;
        gleam.visible=true;
      }
      return;
    }
    const p=ease(step(.19,.97,dt));
    const winH=L.H*.555;
    const loc=point(CFG.W/2,mix(L.start+L.span*.5,winH,p)+sin(3*t)*4,112+141*p);
    treasure.position.set(loc.x,loc.y,loc.z);treasure.scale.setScalar(max(.001,p*(76+8*sin(p*PI))*loc.k));
    treasure.rotation.set(-.84+.17*sin(4*t),4*PI*ease(p)+dt*.84,.08*sin(t*2.4),'ZXY');
    rays.position.set(loc.x,loc.y-74,loc.z-38);rays.scale.setScalar(loc.k*(324+43*sin(t*4.62))*p);
    rays.material.color.set(active.hue);
    gleam.visible=true;
    gleam.position.set(loc.x-37*loc.k,loc.y+64*loc.k,loc.z+31*loc.k);
    gleam.scale.setScalar(loc.k*p*(33+22*sin(t*7)));
    gleam.material.rotation=t;
  }
  function draw(g,t,v){
    state=g;
    const heldMetal=metal(g);
    updatePositions(t);shade.begin();chips.begin();under.begin();sky.begin();
    drawChests(t,v,heldMetal);layCoins(t,v,heldMetal);handCoins(t,v,heldMetal);finishFx(t,v);
    shade.end();chips.end();under.end();sky.end();
    renderer.render(scene,camera);
    if(g.held.length||v.flights.length){
      const ac=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(hands,camera);renderer.autoClear=ac;
    }
  }
  return {prepare,arrange,updatePositions,draw,scene,camera,stackPlace,airPoint,get layout(){return L;},get points(){return points;},cases};
};
})();
