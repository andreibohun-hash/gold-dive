/* Золотой заплыв • first person game, clock and screen flow */
(function(){
'use strict';
const frame=document.getElementById('frame'),canvas=document.getElementById('world');
const loading=document.getElementById('load');
const {min,max,abs,hypot,floor,sin,PI}=Math;
const {step,clamp,smooth,mix}=GoldArt;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let renderer,mint,film,hall,matchCoin,fx,ui,controls;
let save=load(),view='load',g,v,H=420,W=840,width=840,top=0,bottom=0,pixel=1,edge=0;
let layout={W,H,rotated:false,scale:1,left:0,right:0};
let dialogs=[],debug=false,active=false,manual=false,hidden=document.hidden,scrubbing=false;
let origin=performance.now(),anchor=0,rate=1,screenStart=0,lastPaint=-1,noticeEnd=0;
let tilt=0,contextLost=false,lastRAF=0,draws=0,lastMove=0;
let bufferCap=CFG.MAX_DPR,sampleStart=0,sampleFrames=0,smoothSince=0;
const HOLD=()=>manual||hidden||dialogs.length||contextLost;
const now=()=>anchor+(HOLD()?0:(performance.now()-origin)*.001*rate);
function setTime(t){anchor=t;origin=performance.now();lastPaint=-1;}
function log(kind,name,info){
  if(scrubbing&&kind!=='screen')return;
  const row={t:+now().toFixed(3),kind,name};
  if(info!==undefined)row.info=info;
  console.log('[game] '+JSON.stringify(row));
}
function report(name,info){log('event',name,info);}
const sound=createSound(log);
sound.mute(save.muted);
function buzz(ms){if(save.muted||motion.matches||scrubbing)return;try{navigator.vibrate?.(ms);}catch{}}
function blank(){return {open:1,current:1,muted:false,unlockAll:false,records:[],rooms:[],played:false};}
function load(){
  const s=blank();
  try{
    const b=JSON.parse(localStorage.getItem(CFG.SAVE));
    if(!b||typeof b!=='object'){
      const old=JSON.parse(localStorage.getItem('gold-dive.v1'));
      if(old){s.muted=!!old.muted;s.open=bound(old.open|0,1,LEVELS.length);}
      return s;
    }
    s.muted=!!b.muted;s.unlockAll=!!b.unlockAll;s.played=!!b.played;
    s.open=bound(b.open|0,1,LEVELS.length);
    s.current=bound(b.current|0,1,s.unlockAll?LEVELS.length:s.open);
    if(Array.isArray(b.records))s.records=b.records.slice(0,LEVELS.length).map(Boolean);
    if(Array.isArray(b.rooms))s.rooms=LEVELS.map((l,i)=>{
      const data=b.rooms[i];
      return data?.seed===l.seed&&Array.isArray(data.bank)&&Array.isArray(data.slots)?data:null;
    });
  }catch{}
  return s;
}
let storageError=false;
function persist(){
  if(scrubbing)return;
  try{localStorage.setItem(CFG.SAVE,JSON.stringify(save));storageError=false;}
  catch{
    if(!storageError&&ui)toast('Браузер не даёт сохранить игру',3);
    storageError=true;
  }
}
function checkpoint(){
  if(!g||v.preview||!v.dirty||scrubbing)return;
  save.rooms[g.n-1]=progressOf(g);save.current=g.n;
  v.dirty=false;v.savedAt=now();persist();
}
function changed(){v.dirty=true;v.activity=now();checkpoint();}
function toast(text,span=CFG.TOAST){ui.message(text);noticeEnd=now()+span;}
function change(name,t=now()){
  view=name;screenStart=t;lastPaint=-1;lastMove=t;ui.show(name,g.n,save,g);
  log('screen',name,{room:g.n});dev();
}
function dev(){ui.dev(debug,rate,v.auto,save.unlockAll);}
function release(){
  controls?.clear();
  if(!g)return;
  v.turn=null;v.follow=-1;v.walk=0;
  g.player.vx=g.player.vz=0;
}
function dialog(name,push=true){
  const t=now();
  if(name&&push)dialogs.push(name);
  if(!name)dialogs.pop();
  setTime(t);
  const showing=dialogs.at(-1);
  if(showing){
    release();checkpoint();sound.stop();ui.message('');
  }
  ui.modal(showing,g.n,save,g);
  document.getElementById('screen').inert=!!showing;
  log('screen',showing||view);
}
function clearDialog(){
  if(!dialogs.length)return;
  const t=now();dialogs=[];setTime(t);ui.modal(null);
  document.getElementById('screen').inert=false;
}
// The canvas is always horizontal. A narrow, orientation-locked touch
// browser rotates the whole scene clockwise; input uses the inverse transform.
function resize(force=false){
  const rect=frame.getBoundingClientRect();
  if(rect.width<=0||rect.height<=0)return;
  const css=getComputedStyle(frame);
  const rotated=css.getPropertyValue('--rotated').trim()==='1';
  const w=rotated?rect.height:rect.width,h=rotated?rect.width:rect.height;
  const inset=(s,gap)=>max(0,(parseFloat(css.getPropertyValue('--s'+s))||0)-gap);
  const l=inset('l',rect.left),r=inset('r',innerWidth-rect.right);
  const u=inset('t',rect.top),d=inset('b',innerHeight-rect.bottom);
  const [x0,x1,y0,y1]=rotated?[u,d,r,l]:[l,r,u,d];
  // Leave two thumb zones and the inventory clear even on a short tablet.
  const scale=min(h/bound(h/CFG.UI_SCALE,CFG.W,CFG.UI_HEIGHT),(w-x0-x1)/610,(h-y0-y1)/378);
  if(scale<=0)return;
  const nw=w/scale,nh=h/scale;
  const dpr=min(CFG.MAX_DPR,devicePixelRatio||1,Math.sqrt(CFG.VIEW_PIXELS/(w*h)));
  const left=x0/scale,right=x1/scale,safeTop=y0/scale,safeBottom=y1/scale;
  if(!force&&rotated===layout.rotated&&abs(width-w)<.01&&abs(nh-H)<.01&&abs(nw-W)<.01&&
     abs(pixel-dpr)<.001&&safeTop===top&&safeBottom===bottom&&left===layout.left&&right===layout.right)return;
  W=nw;H=nh;top=safeTop;bottom=safeBottom;width=w;pixel=dpr;edge=max(left,right);
  layout={W,H,rotated,scale,left,right,top,bottom,edge};
  for(const [key,value] of Object.entries({scale,vw:W+'px',vh:H+'px',top:top+'px',bottom:bottom+'px',
      left:left+'px',right:right+'px',edge:edge+'px'}))frame.style.setProperty('--'+key,value);
  frame.classList.toggle('tight',W-left-right<732);
  frame.classList.toggle('large',H-top-bottom>512);
  // On 4:3 screens put the guide below the chest lids, clear of the symbols.
  frame.classList.toggle('low-guide',W*.5-left-H*.29<242);
  renderer.setDrawingBufferSize(w,h,min(dpr,bufferCap));
  fx.resize(W,H,floor(w*dpr),floor(h*dpr));
  release();lastPaint=-1;
}
function makeView(t,preview=false){
  return {entered:t,activity:t,aim:-1,aimAt:-10,target:null,reduced:motion.matches,arrived:g.banked.slice(),hits:[-15,-15,-15],
    wrong:[-15,-15,-15],pickAt:-15,tossAt:-15,swapAt:-15,turnAt:-15,walk:0,step:0,swayX:0,swayY:0,
    turn:null,follow:-1,airborne:new Set(),exposed:[],flights:[],rewardAt:-15,unlock:Infinity,winAt:Infinity,
    hasPlayed:save.played,rewatch:false,auto:false,autoAt:Infinity,autoDelay:.35,short:false,filmAt:-1,
    shipped:false,closed:g.banked.map((q,m)=>q===g.totals[m]),preview,dirty:false,savedAt:t,lastStep:0};
}
function endFlight(f,cancelled=false){log('fx.end',f.kind,{coin:f.id,cancelled});}
function stopFX(){
  if(v){
    if(view==='intro')log('fx.end','swim');
    for(const f of v.flights)endFlight(f,true);
    if(v.shipped&&view==='game')log('fx.end','unlock');
  }
  fx.reset();sound.stop();
}
function setup(n,data,preview=false){
  clearDialog();release();stopFX();
  g=restoreState(n,data);v=makeView(now(),preview);
}
function home(){
  checkpoint();
  const n=save.unlockAll?save.current:min(save.current,save.open);
  setup(n,save.rooms[n-1]);change('title');
}
function newGame(n,mode='direct',data=null,preview=false){
  checkpoint();
  setup(n,data,preview);
  const t=now();
  if(!preview){save.current=g.n;persist();}
  if(mode==='direct'||(v.reduced&&mode!=='replay')){
    change('game',t);sound.play('deal');
  }else{
    v.short=mode==='short';
    v.filmAt=v.short?CFG.INTRO-CFG.SHORT-.0001:-.01;
    v.entered=t+(v.short?CFG.SHORT:CFG.INTRO);
    change('intro',t);log('fx.start','swim',{short:v.short});
    if(v.short)sound.play('surface');
  }
  report('start',{room:g.n,resume:!!data,preview});
}
function enter(n,mode='full'){
  if(view==='game'&&n===g.n){clearDialog();return;}
  const stored=save.rooms[n-1];
  newGame(n,stored?'direct':mode,stored);
}
function restart(){
  if(view!=='win'&&(g.count||heldCount(g)||g.history.length||save.rooms[g.n-1]?.drops?.length))dialog('restart');
  else restartConfirmed();
}
function restartConfirmed(){
  v.dirty=false;
  if(!v.preview){save.rooms[g.n-1]=null;persist();}
  newGame(g.n,'direct',null,v.preview);
}
function replay(){
  if(view!=='game')return;
  clearDialog();release();
  v.rewatch=true;v.short=false;v.filmAt=-.01;
  change('intro');log('fx.start','swim',{replay:true});
}
function skip(){
  if(view!=='intro')return;
  log('fx.end','swim',{skipped:true});sound.stop();
  if(!v.rewatch)sound.play('deal');
  v.rewatch=false;v.entered=now();change('game');
}
const cues=[[0,'diveReady'],[.56,'spring'],[1.16,'hang'],[1.76,'swoop'],[2.26,'splash'],[3.02,'surface'],
  [3.62,'swim'],[4.56,'swim'],[5.46,'swim'],[5.87,'toss'],[6.22,'match'],[6.63,'deal']];
function reel(t){
  const u=t-screenStart+(v.short?CFG.INTRO-CFG.SHORT:0);
  for(const [at,key] of cues){
    if(at>v.filmAt&&at<=u&&u-at<.24){
      sound.play(key,key==='swim'?{stroke:at<4?0:at<5?1:2,pan:at<4?-.24:.27}:{});if(key==='splash')buzz(39);if(key==='spring')buzz(13);
    }
  }
  v.filmAt=u;
  if(u>=CFG.INTRO){
    log('fx.end','swim');change('game',t);v.rewatch=false;v.entered=t;
  }
  return u;
}
function winner(t){
  const n=g.n;
  if(!v.preview){
    save.records[n-1]=true;save.rooms[n-1]=null;v.dirty=false;
    while(save.open<LEVELS.length&&save.records[save.open-1])save.open++;
    save.current=min(save.open,n+1);
    save.played=true;persist();
  }
  if(v.shipped)log('fx.end','unlock');
  sound.play('prize');buzz([14,50,24]);
  report('win',{room:n,coins:g.count,gem:LEVELS[n-1].gem,preview:v.preview});
  v.auto=false;v.winAt=Infinity;v.aim=-1;v.target=null;
  change('win',t);
  fx.start('prize',t,W*.285,H*.56,0,1,v.reduced);
}
function toggleUnlock(value){
  save.unlockAll=value===undefined?!save.unlockAll:!!value;
  if(!save.unlockAll&&save.current>save.open)save.current=save.open;
  persist();
  if(dialogs.at(-1)==='levels')ui.modal('levels',g.n,save,g);
  dev();report('unlockAll',save.unlockAll);return save.unlockAll;
}
function reset(){
  const muted=save.muted;v.dirty=false;
  save=blank();save.muted=muted;persist();home();report('reset');
}
function canTouch(){return !dialogs.length&&view==='game'&&!isWin(g)&&!contextLost&&!hidden;}
function userInput(){
  v.activity=now();
  if(v.auto){v.auto=false;dev();}
  ui.message('');noticeEnd=0;
}
function eye(){
  return cameraView(g,W/H,CFG.EYE+(v.reduced?0:.017*v.walk*sin(v.step*2)));
}
function turn(dx,dy){
  if(!canTouch()||!(dx||dy))return;
  const p=g.player;
  v.turn=null;v.follow=-1;
  p.yaw=wrapAngle(p.yaw+dx*CFG.TURN);
  p.pitch=bound(p.pitch-dy*CFG.VERTICAL,CFG.LOOK_DOWN,CFG.LOOK_UP);
  v.swayX=clamp(dx*.062,-1,1);v.swayY=clamp(dy*.062,-1,1);
  v.activity=v.turnAt=now();v.dirty=true;
}
function navigation(){
  const m=metal(g);
  if(m>=0)return station(g,m);
  if(v.aim>=0||isWin(g))return null;
  const near=nearestChest(g)>=0;
  if(!near&&!g.count&&!g.history.length&&!v.hasPlayed)return null;
  // Don't flicker a guide every time the reticle crosses a thin gap.
  if(!near&&now()-v.aimAt<.5)return null;
  const closest=g.coins[nearestFace(g)];
  if(!closest)return null;
  const old=v.target;
  if(old&&isTop(g,old.id)&&flatDist(g.player,old)<flatDist(g.player,closest)+.65)return old;
  return closest;
}
function face(){
  if(!canTouch())return false;
  const c=navigation()||g.coins[nearestFace(g)];
  if(!c)return false;
  const p=g.player,a=turnTo(g,c);
  v.follow=metal(g);
  v.turn={at:now(),yaw:p.yaw,pitch:p.pitch,dx:wrapAngle(a.yaw-p.yaw),dy:a.pitch-p.pitch};
  advance();sound.play('tap');return true;
}
function advance(t=now()){
  const dt=max(0,t-lastMove);lastMove=t;
  if(view!=='game'||dialogs.length||v.auto||isWin(g)||!controls)return;
  const p=g.player,d=controls.direction();
  if((d.yaw||d.pitch)&&dt)turn(d.yaw*dt*353,-d.pitch*dt*318);
  if(v.turn){
    const a=v.turn,q=v.reduced?1:smooth(step(a.at,a.at+CFG.FACE,t));
    p.yaw=wrapAngle(a.yaw+a.dx*q);p.pitch=a.pitch+a.dy*q;
    if(q>=1)v.turn=null;
    v.dirty=true;
  }
  const moved=walk(g,d.x,d.z,dt);
  // Only an explicit compass press engages tracking. Forward travel is
  // still entirely manual. It keeps a side chest framed along the front
  // wall, and a look/strafe/back step disengages the tracking immediately.
  if(v.follow!==metal(g)||abs(d.x)>.22||d.z<-.01)v.follow=-1;
  if(!v.turn&&v.follow>=0&&moved>0){
    const facing=turnTo(g,station(g,v.follow));
    const k=1-Math.exp(-dt*13);
    p.yaw=wrapAngle(p.yaw+k*wrapAngle(facing.yaw-p.yaw));
    p.pitch=mix(p.pitch,facing.pitch,k);
  }
  v.walk=min(1,hypot(p.vx,p.vz)/CFG.SPEED);
  if(moved>1e-5){
    v.step+=moved*PI/1.53;v.dirty=true;v.activity=t;
    if(v.step-v.lastStep>=PI){
      v.lastStep=v.step;
      const nearby=g.coins[nearestFace(g)];
      sound.play('step',{pan:Math.cos(v.step)*.12,coins:nearby&&flatDist(p,nearby)<.53});
    }
  }
  if(v.dirty&&t-v.savedAt>1.5)checkpoint();
}
function screenPoint(target,view=eye()){
  const p=project(view,target);
  if(!p||p.d<.19)return {x:.5,y:.53,size:.1};
  return {x:clamp(p.x,-.14,1.14),y:clamp(p.y,-.06,1.08),size:clamp(p.size,.003,.55)};
}
function burst(name,t,target,m){
  let pt=screenPoint(target);
  const pos=project(eye(),target);
  if(!pos||pt.x<.03||pt.x>.97||pt.y<.03||pt.y>.96){
    pt={x:(217+layout.left)/W,y:(top+126)/H};
  }
  fx.start(name,t,pt.x*W,pt.y*H,m,1,v.reduced);
}
function retract(){
  for(let i=v.flights.length-1;i>=0;i--){
    if(v.flights[i].kind!=='take')continue;
    endFlight(v.flights[i],true);v.flights.splice(i,1);
  }
  v.pickAt=v.swapAt=v.tossAt=-15;
}
function launch(kind,t,c,to,span,from){
  const screen=screenPoint(to);
  if(kind!=='take'&&!project(eye(),to)){
    const angle=wrapAngle(turnTo(g,to).yaw-g.player.yaw);
    screen.x=angle>0?1.19:-.19;screen.y=kind==='drop'?1.09:.52;
  }
  const f={kind,at:t,id:c.id,coin:c,to:{...to},span,from,screen};
  v.flights.push(f);
  log('fx.start',kind,{coin:f.id,type:c.type});
}
function targetAt(u=.5,w=.5){
  const id=aimCoin(g,u,w,eye());
  return v.airborne.has(id)?-1:id;
}
function take(id=targetAt(),t=now()){
  if(!canTouch())return false;
  if(heldCount(g)>=CFG.SLOTS){
    toast('Все три ячейки заняты');return false;
  }
  if(id<0||v.airborne.has(id)){
    toast('Подойди ближе и наведи прицел на монету');return false;
  }
  const c=g.coins[id],pile=c?.pile;
  if(!collect(g,id))return false;
  retract();v.exposed[pile]=t;v.pickAt=t;
  launch('take',t,c,c,CFG.PICK);
  const n=heldCount(g),m=c.type,p=screenPoint(c);
  burst('pick',t,c,m);
  sound.play('grab',{n,type:m,amount:1,pan:p.x-.5});
  if(n===CFG.SLOTS){sound.play('full');buzz(14);}
  else buzz(6);
  report('collect',{id,type:m,slot:g.active});changed();return true;
}
function choose(index){
  if(!canTouch()||!selectSlot(g,index))return false;
  retract();v.swapAt=now();v.turn=null;v.follow=-1;
  sound.play('clink',{pan:(index-1)*.25});buzz(5);
  report('select',{slot:index,type:metal(g)});changed();return true;
}
function send(m=nearestChest(g),t=now()){
  if(!canTouch())return false;
  const c=activeCoin(g);
  if(!c){toast('Сначала возьми монету');return false;}
  if(m<0||m!==nearestChest(g)){
    toast('Подойди к сундуку '+METALS[c.type].label);return false;
  }
  const s=station(g,m);
  if(!deposit(g,m)){
    v.wrong[m]=t;burst('wrong',t,s,m);
    sound.play('wrong');buzz([7,42,7]);
    const slot=g.slots.findIndex(id=>g.coins[id]?.type===m);
    toast(slot>=0?'Выбери монету в ячейке '+(slot+1):'Сюда нужна монета '+METALS[m].label);
    log('input','wrong',{target:m,held:c.type});return false;
  }
  retract();v.tossAt=t;v.turn=null;
  launch('bank',t,c,hall.coffers[m].landing(g.banked[m],g.totals[m]),CFG.FLIGHT,{...hall.hand});
  sound.play('throw',{pan:screenPoint(s).x-.5});
  if(!v.preview)save.played=true;
  v.hasPlayed=true;report('deposit',{type:m,id:c.id});changed();
  return true;
}
function drop(t=now()){
  if(!canTouch())return false;
  const c=activeCoin(g);
  if(!c||!dropCoin(g))return false;
  retract();v.tossAt=t;v.turn=null;v.airborne.add(c.id);
  launch('drop',t,c,c,CFG.DROP,{...hall.hand});
  sound.play('throw');report('drop',{id:c.id,pile:c.pile});changed();
  return true;
}
function undo(){
  if(!canTouch())return false;
  const op=undoMove(g);if(!op)return false;
  v.auto=false;v.turn=null;
  for(const f of v.flights)endFlight(f,true);
  v.flights=[];v.airborne.clear();fx.reset();
  v.pickAt=v.tossAt=v.rewardAt=-15;v.swapAt=now();
  v.arrived=g.banked.slice();v.closed=g.banked.map((q,m)=>q===g.totals[m]);
  v.hits.fill(-15);v.wrong.fill(-15);
  if(op.kind==='take')burst('return',now(),g.coins[op.id],g.coins[op.id].type);
  sound.play('undo');report('undo',{kind:op.kind,id:op.id});changed();return true;
}
function settle(t){
  for(let i=v.flights.length-1;i>=0;i--){
    const f=v.flights[i];if(t<f.at+f.span)continue;
    const m=f.coin.type,pan=screenPoint(f.to).x-.5;
    if(f.kind==='bank'){
      v.arrived[m]++;v.hits[m]=v.rewardAt=f.at+f.span;
      sound.play('bank',{pan,n:1,type:m});buzz(10);
      burst('hit',t,f.to,m);report('bank',{type:m,total:v.arrived[m]});
    }else if(f.kind==='drop'){
      v.airborne.delete(f.id);v.exposed[f.coin.pile]=t;
      sound.play('clink',{pan});burst('return',t,f.to,m);
    }
    endFlight(f);v.flights.splice(i,1);
  }
  for(let m=0;m<3;m++){
    if(v.closed[m]||v.arrived[m]!==g.totals[m]||t-v.hits[m]<.47)continue;
    v.closed[m]=true;
    const s=station(g,m);
    burst('sealed',t,s,m);
    sound.play('seal',{type:m,pan:screenPoint(s).x-.5});buzz(22);report('chest closed',{metal:m});
  }
  if(isWin(g)&&!v.flights.length&&v.unlock===Infinity){
    v.unlock=t+CFG.END;v.winAt=v.unlock+CFG.OPEN;
    v.auto=false;release();
  }
  if(t>=v.unlock&&!v.shipped){
    v.shipped=true;
    log('fx.start','unlock');sound.play('lock');
    fx.start('lock',t,W/2,H*.49,0,1,v.reduced);
  }
  if(t>=v.winAt)winner(t);
}
function chestAt(x,y,view=eye()){
  let match=-1,dist=Infinity;
  for(const s of g.stations){
    const p=project(view,{...s,y:1.35});
    if(!p||p.d<.35)continue;
    const dx=abs(p.x-x)*view.aspect/p.size,dy=abs(p.y-y)/p.size;
    if(dx<1.53&&dy<1.37&&dx+dy<dist){dist=dx+dy;match=s.type;}
  }
  return match;
}
function onTap(x,y){
  if(!canTouch())return;
  const m=chestAt(x,y),id=targetAt(x,y);
  // A tall pile can be in front of the bottom edge of a chest.
  if(id>=0&&m>=0){
    const camera=eye(),coin=project(camera,g.coins[id]),chest=project(camera,station(g,m));
    if(coin&&chest&&coin.d<chest.d-.65){take(id);paint(true);return;}
  }
  if(m>=0)send(m);
  else take(id);
  paint(true);
}
function speed(x){const t=now();rate=clamp(Number(x)||1,.5,4);setTime(t);dev();return rate;}
function auto(delay=390){
  if(view!=='game')return false;
  release();
  v.auto=delay>0;v.autoAt=now();v.autoDelay=max(.06,delay/1000);dev();return v.auto;
}
function botStep(t){
  if(!v.auto||isWin(g)||t<v.autoAt)return;
  const op=nextAction(g);
  if(!op){v.auto=false;return;}
  const target=op.kind==='take'?g.coins[op.id]:station(g,metal(g));
  g.player.x=op.x;g.player.z=op.z;Object.assign(g.player,turnTo(g,target));
  if(op.kind==='take')take(op.id,t);else send(target.type,t);
  v.autoAt=t+v.autoDelay;
}
function handle(key,arg){
  log('input',key,arg);sound.unlock();
  if(!['audio','take','put','slot','face','undo'].includes(key))sound.play('tap');
  if(['take','put','slot','face','undo'].includes(key)){
    if(!canTouch())return;
    userInput();advance();
  }
  switch(key){
  case 'audio':
    save.muted=!save.muted;sound.mute(save.muted);persist();ui.sound(save.muted);
    if(!save.muted)sound.play('tap');break;
  case 'start':enter(g.n);break;
  case 'reel':replay();break;
  case 'skip':skip();break;
  case 'pause':case 'help':case 'levels':dialog(key);break;
  case 'close':dialog(null);break;
  case 'level':if(+arg<=save.open||save.unlockAll)enter(+arg,+arg===1?'full':'short');break;
  case 'unlock':toggleUnlock();break;
  case 'take':take();break;
  case 'slot':choose(+arg);break;
  case 'put':if(nearestChest(g)>=0)send();else drop();break;
  case 'face':face();break;
  case 'undo':undo();break;
  case 'home':home();break;
  case 'restart':restart();break;
  case 'confirmRestart':restartConfirmed();break;
  case 'next':enter(min(save.unlockAll?LEVELS.length:save.open,g.n+1),'short');break;
  case 'askReset':dialog('reset');break;
  case 'confirmReset':reset();break;
  case 'dev':debug=!debug;dev();break;
  case 'speed':speed(+arg/10);break;
  case 'bot':auto(v.auto?0:340);break;
  }
  paint(true);
}
function keyEvent(e){
  if(!active)return;
  const k=e.code;
  if((e.target instanceof HTMLButtonElement)&&(k==='Enter'||k==='Space')&&e.target.matches(':focus-visible'))return;
  sound.unlock();
  if(k==='Escape'||k==='KeyP'){
    if(dialogs.length)handle('close');
    else if(view==='game'&&!isWin(g))handle('pause');
    else if(view==='intro')handle('skip');
    else if(view==='title')handle('levels');
    else if(view==='win')handle('home');
    return;
  }
  if(dialogs.length)return;
  if(k==='KeyM'){handle('audio');return;}
  if(k==='Backquote'){handle('dev');return;}
  if(k==='Space'||k==='Enter'){
    e.preventDefault();
    if(view==='title'){handle('start');return;}
    if(view==='intro'){handle('skip');return;}
    if(view==='win'){handle(g.n===LEVELS.length?'home':'next');return;}
  }
  if(!canTouch())return;
  if(/^Digit[1-3]$/.test(k)){handle('slot',Number(k.at(-1))-1);return;}
  const action={KeyR:'restart',KeyZ:'undo',KeyU:'undo',KeyE:'take',KeyF:'face',Space:'put',Enter:'put',KeyH:'help'}[k];
  if(action)handle(action);
}
function drawRoom(t){
  const camera=eye();
  v.aim=heldCount(g)>=CFG.SLOTS?-1:targetAt();
  if(v.aim>=0)v.aimAt=t;
  v.target=navigation();
  hall.draw(g,v,t,camera);
}
function paint(force=false){
  if(!active||contextLost)return;
  const t=now();
  if(!force){
    if(HOLD()&&lastPaint!==-1)return;
    const resting=view==='game'&&!controls?.busy&&!v.auto&&!isWin(g)&&t-v.activity>5;
    const interval=view==='title'||view==='win'||resting?1/33:1/120;
    if(lastPaint>=0&&t-lastPaint<interval*rate)return;
  }
  lastPaint=t;draws++;renderer.info.reset();
  if(noticeEnd&&t>noticeEnd){noticeEnd=0;ui.message('');}
  mint.update(t);
  let frameTime=0;
  if(view==='intro'){frameTime=reel(t);ui.chapter(frameTime,v.short);}
  if(view==='game'){advance(t);botStep(t);settle(t);}
  if(view==='title')film.draw('title',t-screenStart+1.12,W/H,tilt);
  else if(view==='intro'){
    if(frameTime>=CFG.INTRO-CFG.INTRO_MATCH)drawRoom(t);
    else film.draw('intro',frameTime,W/H,0,g.n);
    if(frameTime>5.935){
      const medallion=LEVELS[g.n-1].medallion;
      const c=g.coins[targetAt()];
      const point=c&&c.type===medallion?screenPoint(c):{x:.5,y:.5,size:.03};
      matchCoin(frameTime,H,{x:W*point.x,y:H*point.y,size:H*point.size,coin:c?.type===medallion?c:null,player:g.player},medallion,W);
    }
  }else if(view==='game'){
    drawRoom(t);ui.update(g,v,t);
  }else if(view==='win')film.draw('win',t-screenStart,W/H,0,g.n);
  fx.draw(view,t,g,v,frameTime);
}
// Only the 3D drawing buffer changes. Never resize the interaction space or
// the overlay. Prefer reallocating between gestures except on very long walks.
function adaptQuality(ms){
  if(HOLD()||contextLost||view==='title'||view==='win'||pixel<=CFG.MIN_DPR||ms-lastRAF>320){
    sampleStart=sampleFrames=smoothSince=0;return;
  }
  if(!sampleStart){sampleStart=ms;return;}
  sampleFrames++;
  const span=ms-sampleStart;
  if(span<1100||(controls.busy&&span<3000))return;
  const fps=1000*sampleFrames/span;
  sampleStart=ms;sampleFrames=0;
  if(fps<54)smoothSince=0;
  else if(!smoothSince)smoothSince=ms;
  const before=min(bufferCap,pixel);
  if(fps<CFG.SLOW_FPS)bufferCap=max(CFG.MIN_DPR,before-CFG.DPR_STEP);
  else if(smoothSince&&ms-smoothSince>7700)bufferCap=min(CFG.MAX_DPR,bufferCap+CFG.DPR_STEP);
  const after=min(bufferCap,pixel);
  if(abs(after-before)<.01)return;
  smoothSince=0;
  renderer.setDrawingBufferSize(width,H*width/W,after);
  lastPaint=-1;
  report('resolution',{dpr:after,fps:Math.round(fps)});
}
function loop(){const ms=performance.now();adaptQuality(ms);lastRAF=ms;paint();requestAnimationFrame(loop);}
function drive(seconds){
  if(dialogs.length)return state();
  let time=now();
  const end=time+clamp(Number(seconds)||0,0,3600),old=manual;
  manual=true;scrubbing=true;sound.scrub(true);
  try{
    while(time<end&&(v.auto||view==='intro'||v.flights.length||(isWin(g)&&view==='game'))){
      time=min(end,time+.05);setTime(time);
      if(view==='intro')reel(time);
      if(view==='game'){advance(time);botStep(time);settle(time);}
    }
    setTime(end);paint(true);
  }finally{
    manual=old;setTime(end);sound.scrub(false);scrubbing=false;
    if(!v.preview){checkpoint();persist();}
  }
  return state();
}
function state(){
  return {screen:dialogs.at(-1)||view,view,room:g.n,level:g.n,title:LEVELS[g.n-1].name,t:+now().toFixed(3),
    total:g.coins.length,remaining:g.coins.length-g.count,sorted:g.count,delivered:v.arrived.reduce((a,b)=>a+b,0),
    banked:g.banked.slice(),totals:g.totals.slice(),held:heldCount(g),metal:metal(g),active:g.active,
    slots:g.slots.slice(),metals:g.slots.map(id=>g.coins[id]?.type??-1),undo:g.history.length,
    aim:v.aim,near:nearestChest(g),player:{...g.player},target:v.target?{x:v.target.x,z:v.target.z,type:v.target.type}:null,
    auto:v.auto,won:isWin(g),open:save.open,unlockAll:save.unlockAll,records:save.records.slice(),
    sound:sound.status(),frozen:!!HOLD(),speed:rate,flights:v.flights.length,layout:{...layout},
    renderer:{draws,width:canvas.width,height:canvas.height,calls:renderer.info.render.calls,
      triangles:renderer.info.render.triangles,coins:hall.visible,dpr:min(bufferCap,pixel)}};
}
function goto(name,n=g.n){
  if(name==='menu'||name==='title')home();
  else if(name==='intro')newGame(n,'replay',null,true);
  else if(name==='game')newGame(n,'direct',null,true);
  else if(name==='win'){
    newGame(n,'direct',null,true);
    const data=progressOf(g);data.bank=g.coins.map(c=>c.id);
    setup(n,data,true);winner(now());
  }else if(name==='dev'){
    newGame(n,'direct',null,true);debug=true;dev();
  }else if(name==='unlock'){
    toggleUnlock(true);home();dialog('levels');
  }else if(['levels','help','pause','reset','restart'].includes(name)){
    clearDialog();
    if(view!=='game'&&name!=='levels'&&name!=='reset')newGame(n,'direct',null,true);
    dialog(name);
  }
  paint(true);return state();
}
function useHash(){
  const [route,room]=location.hash.slice(1).split('/');
  if(route)goto(route,Number(room)||g.n);
}
function debugApi(){
  const call=fn=>(...args)=>{const ok=fn(...args);paint(true);return ok;};
  return {state,play(n=1,data=null){newGame(n,'direct',data,true);paint(true);return state();},goto,drive,
    get G(){return g;},
    faces(){
      const camera=eye(),list=[];
      for(const pile of g.piles){
        const id=pile.ids.at(-1),c=g.coins[id];
        if(!c||!accessible(g,id))continue;
        const p=project(camera,c);
        if(!p||p.x<0||p.y<0||p.x>1||p.y>1||targetAt(p.x,p.y)!==id)continue;
        list.push({id,type:c.type,x:p.x*W,y:p.y*H,size:p.size*H});
      }
      return list;
    },
    bin(m){const q=station(g,m),p=project(eye(),q);return {x:p?p.x*W:null,y:p?p.y*H:null,world:{...q}};},
    tap:call(take),take:call(take),deposit:call(send),select:call(choose),drop:call(drop),undo:call(undo),
    face:call(face),aim:targetAt,progress:()=>progressOf(g),
    move(x,z,yaw=g.player.yaw,pitch=g.player.pitch){
      release();
      Object.assign(g.player,{x:bound(x,-CFG.WALL,CFG.WALL),z:bound(z,CFG.FRONT,CFG.BACK),
        yaw:wrapAngle(yaw),pitch:bound(pitch,CFG.LOOK_DOWN,CFG.LOOK_UP)});
      paint(true);return state();
    },
    solve:()=>solve(g),reset,unlockAll:toggleUnlock,auto,speed,
    freeze(on=true){const t=now();manual=!!on;setTime(t);paint(true);return manual;},
    get viewTime(){return now()-screenStart;},
    seek(t){if(view!=='intro'||v.short)newGame(g.n,'replay',null,true);manual=true;setTime(screenStart+clamp(t,0,CFG.INTRO));paint(true);return state();},
    resize:()=>resize(true),
  };
}
function contextProblem(reason){
  console.warn('Graphics initialization',reason);
  loading.hidden=false;
  loading.innerHTML='<img src="assets/icon.svg?v=13b8826392ba" width="72" alt=""><span>Для хранилища нужен WebGL 2.<br>Открой игру в Safari или Chrome.</span><button class="smallAction"><span>Попробовать ещё раз</span></button>';
  loading.querySelector('button').onclick=()=>location.reload();
}
function boot(){
  try{
    ui=createUI(handle);fx=createEffects(document.getElementById('effects'),log);
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.info.autoReset=false;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
    const start=performance.now();
    mint=createMint(THREE);film=createCinema(renderer,mint);hall=createHall(renderer,mint);
    matchCoin=createMatchCoin(renderer,mint);
    resize(true);home();
    active=true;
    // Prewarm the room's shaders before the camera enters the vault.
    drawRoom(now());
    window.GOLD_DIVE=debugApi();
    useHash();paint(true);
    loading.hidden=true;
    report('ready',{ms:Math.round(performance.now()-start)});
  }catch(err){
    active=false;contextProblem(err);console.error(err);return;
  }
  frame.addEventListener('pointerdown',sound.unlock,{capture:true});
  controls=createControls(canvas,frame,{layout:()=>layout,ready:canTouch,advance,input:userInput,turn,tap:onTap,key:keyEvent,
    tilt(p){if(view==='title')tilt=clamp(p.x/W*2-1,-1,1);}});
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();setTime(now());contextLost=true;release();checkpoint();sound.stop();loading.hidden=false;
    loading.querySelector('span').textContent='Возвращаемся в хранилище…';
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    setTime(now());contextLost=false;resize(true);paint(true);loading.hidden=true;
  });
  motion.addEventListener?.('change',()=>{v.reduced=motion.matches;paint(true);});
  addEventListener('hashchange',useHash);
  addEventListener('resize',()=>resize());
  addEventListener('orientationchange',()=>setTimeout(()=>resize(),145));
  new ResizeObserver(()=>resize()).observe(frame);
  document.addEventListener('visibilitychange',()=>{
    const t=now();hidden=document.hidden;setTime(t);
    if(hidden){
      release();checkpoint();sound.stop();sound.suspend();
      if(view==='game'&&!dialogs.length&&!isWin(g))dialog('pause');
    }else{
      resize();if(!save.muted)sound.unlock();paint(true);
    }
  });
  window.addEventListener('pagehide',()=>{release();checkpoint();sound.stop();});
  requestAnimationFrame(loop);setInterval(()=>{if(performance.now()-lastRAF>=36)paint();},40);setInterval(()=>resize(),810);
}
requestAnimationFrame(boot);
})();
