/* Золотой заплыв • game clock, player input and screen flow */
(function(){
'use strict';
const frame=document.getElementById('frame'),canvas=document.getElementById('world');
const loading=document.getElementById('load');
const {min,max,abs,hypot,exp,floor}=Math;
const {step,clamp,smooth,mix,ease}=GoldArt;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let renderer,mint,film,table,matchCoin,fx,ui;
let save=load(),view='load',g,v,layout,H=860,width=420,top=0,bottom=0,pixel=1;
let dialogs=[],debug=false,active=false,manual=false,hidden=document.hidden,serial=0;
let origin=performance.now(),anchor=0,rate=1,screenStart=0,lastPaint=-1,noticeEnd=0;
let pointer=null,tilt=0,contextLost=false,lastRAF=0,draws=0;
let bufferCap=CFG.MAX_DPR,sampleStart=0,sampleFrames=0,smoothSince=0;
const HOLD=()=>manual||hidden||dialogs.length;
const now=()=>anchor+(HOLD()?0:(performance.now()-origin)*.001*rate);
function setTime(t){anchor=t;origin=performance.now();lastPaint=-1;}
function log(kind,name,info){
  const row={t:+now().toFixed(3),kind,name};
  if(info!==undefined)row.info=info;
  console.log('[game] '+JSON.stringify(row));
}
function report(name,info){log('event',name,info);}
const sound=createSound(log);
sound.mute(save.muted);
function buzz(ms){if(save.muted||motion.matches)return;try{navigator.vibrate?.(ms);}catch{}}
function blank(){return {open:1,muted:false,unlockAll:false,records:[],played:false};}
function load(){
  const s=blank();
  try{
    const b=JSON.parse(localStorage.getItem(CFG.SAVE));
    if(!b||typeof b!=='object')return s;
    s.muted=!!b.muted;s.unlockAll=!!b.unlockAll;s.played=!!b.played;
    s.open=Math.max(1,Math.min(LEVELS.length,b.open|0));
    if(Array.isArray(b.records))s.records=b.records.slice(0,LEVELS.length).map(x=>x&&x.moves>0?{moves:x.moves|0,stars:Math.min(3,Math.max(1,x.stars|0))}:null);
  }catch{}
  return s;
}
function persist(){try{localStorage.setItem(CFG.SAVE,JSON.stringify(save));}catch{}}
function toast(text,span=CFG.TOAST){ui.message(text);noticeEnd=now()+span;}
function change(name,t=now()){
  view=name;screenStart=t;lastPaint=-1;ui.show(name,g.n,save,g);
  log('screen',name,{room:g.n});dev();
}
function dev(){ui.dev(debug,rate,v.auto,save.unlockAll);}
function dialog(name,push=true){
  const t=now();
  if(name&&push)dialogs.push(name);
  if(!name)dialogs.pop();
  setTime(t);
  const showing=dialogs.at(-1);
  ui.modal(showing,g.n,save);
  if(showing){
    releasePointer();sound.stop();
    document.getElementById('screen').inert=true;
  }else{
    document.getElementById('screen').inert=false;
  }
  log('screen',showing||view);
}
function clearDialog(){
  if(!dialogs.length)return;
  const t=now();dialogs=[];setTime(t);ui.modal(null);
  document.getElementById('screen').inert=false;
}
function resize(force=false){
  const rect=frame.getBoundingClientRect();
  if(rect.width<=0||rect.height<=0)return;
  const scale=rect.width/CFG.W,nh=rect.height/scale,dpr=min(CFG.MAX_DPR,devicePixelRatio||1);
  const css=getComputedStyle(frame);
  const safeTop=(parseFloat(css.getPropertyValue('--st'))||0)/scale,safeBottom=(parseFloat(css.getPropertyValue('--sb'))||0)/scale;
  if(!force&&abs(width-rect.width)<.01&&abs(nh-H)<.01&&pixel===dpr&&safeTop===top&&safeBottom===bottom)return;
  const oldH=H;H=nh;top=safeTop;bottom=safeBottom;width=rect.width;pixel=dpr;
  for(const [key,value] of Object.entries({scale:scale,vh:H+'px',top:top+'px',bottom:bottom+'px'}))frame.style.setProperty('--'+key,value);
  renderer.setDrawingBufferSize(rect.width,rect.height,min(dpr,bufferCap));
  fx.resize(H,floor(rect.width*dpr),floor(rect.height*dpr));
  if(g){
    layout=table.prepare(g,H,top,bottom);
    if(v.hand)v.hand.y=clamp(v.hand.y*H/oldH,layout.L.gate,H-bottom-75);
    releasePointer();
  }
  lastPaint=-1;
}
function makeView(t){
  return {entered:t,idle:t,hand:{x:210,y:H*.58,leadX:0,leadY:0},down:false,
    picked:[],flights:[],hits:[-10,-10,-10],wrong:[-10,-10,-10],reveal:[],focus:[0,0,0],hover:-1,
    delivered:0,rewardAt:-10,unlock:Infinity,winAt:Infinity,hasPlayed:save.played,keyboard:null,reduced:motion.matches,
    rewatch:false,auto:false,autoAt:Infinity,autoDelay:.35,short:false,filmAt:-1,land:null,shipped:false,closed:[false,false,false]};
}
function stopFX(){
  if(v){
    if(v.sliding)log('fx.end','settle');
    if(view==='intro')log('fx.end','swim');
    for(const f of v.flights)log('fx.end','throw',{id:f.id,cancelled:true});
    if(v.unlock<Infinity&&view==='game')log('fx.end','unlock');
  }
  fx.reset();sound.stop();
}
function setup(n){
  clearDialog();releasePointer();stopFX();
  g=createState(n);v=makeView(now());layout=table.prepare(g,H,top,bottom);
}
function home(){
  setup(save.open);change('title');
}
function newGame(n,mode='direct'){
  setup(n);
  const t=now();
  if(mode==='direct'||(v.reduced&&mode!=='replay')){
    change('game',t);sound.play('deal');report('start',{room:g.n});
  }else{
    v.short=mode==='short';
    v.filmAt=v.short?CFG.INTRO-CFG.SHORT-.0001:-.01;
    v.entered=t+(v.short?CFG.SHORT:CFG.INTRO)-CFG.INTRO_MATCH;
    change('intro',t);log('fx.start','swim',{short:v.short});report('start',{room:g.n});
    if(v.short)sound.play('surface');
  }
}
// The pause menu can replay the film without resetting a live board, the
// player's current selection, undo history, or any in-flight deposits.
function replay(){
  if(view!=='game')return;
  clearDialog();releasePointer();
  v.rewatch=true;v.short=false;v.filmAt=-.01;v.land=null;
  change('intro');log('fx.start','swim',{replay:true});
}
function skip(){
  if(view!=='intro')return;
  log('fx.end','swim',{skipped:true});sound.stop();
  if(!v.rewatch){v.entered=now()-.29;sound.play('deal');}
  v.rewatch=false;v.idle=now();change('game');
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
    log('fx.end','swim');change('game',v.rewatch?t:v.entered);v.rewatch=false;v.idle=t;
  }
  return u;
}
function winner(t,preview=false){
  const n=g.n;
  if(!preview){
    const r=save.records[n-1];
    if(!r||g.history.length<r.moves)save.records[n-1]={moves:g.history.length,stars:stars(g)};
    if(n===save.open)save.open=min(LEVELS.length,n+1);
    save.played=true;persist();
    log('fx.end','unlock');sound.play('prize');buzz([14,50,24]);
    report('win',{room:n,throws:g.history.length,stars:stars(g),gem:LEVELS[n-1].gem});
  }
  v.auto=false;v.winAt=Infinity;
  change('win',t);
  fx.start('prize',t,210,H*.36,0,1,v.reduced);
}
function toggleUnlock(value){
  save.unlockAll=value===undefined?!save.unlockAll:!!value;persist();
  if(dialogs.at(-1)==='levels')ui.modal('levels',g.n,save);
  dev();report('unlockAll',save.unlockAll);return save.unlockAll;
}
function reset(){
  const muted=save.muted;
  save=blank();save.muted=muted;persist();home();report('reset');
}
function handle(key,arg){
  log('input',key,arg);sound.unlock();
  if(key!=='audio')sound.play('tap');
  switch(key){
  case 'audio':
    save.muted=!save.muted;sound.mute(save.muted);persist();ui.sound(save.muted);
    if(!save.muted)sound.play('tap');break;
  case 'start':newGame(g.n,'full');break;
  case 'reel':replay();break;
  case 'skip':skip();break;
  case 'pause':case 'help':case 'levels':dialog(key);break;
  case 'close':dialog(null);break;
  case 'level':if(+arg<=save.open||save.unlockAll)newGame(+arg,+arg===1&&!save.played?'full':'short');break;
  case 'unlock':toggleUnlock();break;
  case 'undo':undo();break;
  case 'home':home();break;
  case 'restart':newGame(g.n);break;
  case 'next':newGame(min(LEVELS.length,g.n+1),'short');break;
  case 'askReset':dialog('reset');break;
  case 'confirmReset':reset();break;
  case 'dev':debug=!debug;dev();break;
  case 'speed':speed(+arg/10);break;
  case 'bot':auto(v.auto?0:340);break;
  }
  paint(true);
}
function canTouch(){return !dialogs.length&&view==='game'&&!isWin(g)&&now()-v.entered>.09;}
function pointAt(ev){
  const b=frame.getBoundingClientRect(),s=CFG.W/b.width;
  return {x:(ev.clientX-b.left)*s,y:(ev.clientY-b.top)*s};
}
function slotFor(x){return clamp(floor(x/(CFG.W/3)),0,2);}
function chestAt(x,y){return y<=layout.L.gate?LEVELS[g.n-1].order[slotFor(x)]:-1;}
function moveHand(x,y,down=true){
  const L=layout.L,h=v.hand;
  const m=metal(g),slot=LEVELS[g.n-1].order.indexOf(m);
  const target=slot<0?x:L.x[slot];
  const dist=hypot((x-target)*1.25,max(0,y-L.bin-18));
  const strength=m<0||!down?0:1-smooth(step(38,118,dist));
  const height=min(5.8*max(0,g.held.length-1),75);
  const far=clamp(y-(down?clamp((y-L.gate)*.44,0,49):16),L.bin+height+14,H-bottom-46);
  const ty=mix(far,L.bin+height+29,strength);
  const tx=clamp(mix(x,target,strength*.76),39,381);
  const t=now();
  if(g.held.length){
    const decay=exp(-max(0,t-(h.at||0))*20);
    h.leadX=clamp(h.leadX*decay+(h.x-tx)*.28,-17,17);
    h.leadY=clamp(h.leadY*decay+(h.y-ty)*.3,-10,10);
  }else h.leadX=h.leadY=0;
  h.x=tx;h.y=ty;h.at=t;
  v.hover=chestAt(x,y);v.idle=h.at;
}
function pickup(ids,t=now()){
  if(!ids.length)return;
  const m=metal(g),n=g.held.length,origin=layout.points[ids[0]];
  if(!v.down&&n===ids.length)moveHand(origin.x,origin.y,false);
  for(const [j,id] of ids.entries()){
    const p=layout.points[id];
    v.picked[id]={at:t+(v.reduced?0:j*.012),from:{...p}};
    v.reveal[g.coins[id].p]=t;
    if(j<5)fx.start('pick',t,p.x,p.y,m,1,v.reduced);
  }
  log('input','collect',{ids,type:m,stack:n});
  sound.play('grab',{n,type:m,amount:ids.length,pan:origin.x/300-.7});
  if(n===CFG.STACK){sound.play('full');buzz(21);fx.start('full',t,v.hand.x,v.hand.y,m,n,v.reduced);}
  else buzz(7);
  v.idle=t;
}
function takeAt(x,y){
  if(g.held.length===CFG.STACK)return;
  table.updatePositions(now());
  const {L,points}=layout;
  if(y<L.start-13||y>L.bottom+21)return;
  const reach=clamp(L.span/CFG.BOARD,.86,1.08);
  const ids=sweep(g,x,y,points,reach);
  if(ids.length)pickup(ids);
}
function send(m,t=now()){
  if(!g.held.length||m<0||m>2)return false;
  const slot=LEVELS[g.n-1].order.indexOf(m),x=layout.L.x[slot],y=layout.L.bin;
  if(m!==metal(g)){
    v.wrong[m]=t;fx.start('wrong',t,x,y,m,1,v.reduced);
    log('input','wrong',{target:m,held:metal(g)});sound.play('wrong');buzz([7,42,7]);
    v.hand.x=x;v.hand.y=layout.L.gate+110;v.hand.leadX=0;v.hand.leadY=0;
    v.hover=-1;return false;
  }
  // The top coin leaves first, along the exact path previewed while aiming.
  const ids=g.held,origins=ids.map((id,i)=>table.stackPlace(v.hand,i,ids.length,t,id)).reverse();
  if(!deposit(g,m))return false;
  const shifted=table.arrange(g,t,v.reduced);
  if(shifted>0){
    sound.play('slide',{n:shifted});
    if(!v.sliding)log('fx.start','settle');
    v.sliding=t+CFG.SETTLE+.26;
  }
  const id=++serial;
  v.flights.push({id,at:t,slot,type:m,ids,origins,arrived:0});
  log('fx.start','throw',{id,type:m,n:ids.length});
  log('input','deposit',{type:m,count:ids.length});
  sound.play('throw',{pan:slot*.4-.4});v.hover=-1;v.idle=t;
  if(!save.played){save.played=true;persist();}
  v.hasPlayed=true;
  return true;
}
function undo(){
  if(view!=='game'||dialogs.length||isWin(g))return false;
  const held=!!g.held.length,last=g.history.at(-1);
  const ids=undoMove(g);
  if(!ids)return false;
  v.auto=false;v.hover=-1;
  table.arrange(g,now(),v.reduced);
  if(!held){
    const f=v.flights.find(x=>x.ids===ids);
    if(f){v.flights.splice(v.flights.indexOf(f),1);log('fx.end','throw',{id:f.id,cancelled:true});}
    v.hits[last.type]=-10;v.closed[last.type]=false;v.rewardAt=-10;
  }
  const t=now();
  for(const id of ids){
    const p=layout.points[id];v.reveal[g.coins[id].p]=t;
    fx.start('return',t,p.x,p.y,g.coins[id].type,1,v.reduced);
  }
  v.delivered=g.count-v.flights.reduce((s,f)=>s+f.ids.length-f.arrived,0);
  v.idle=t;v.keyboard=null;sound.play('undo');report('undo',{ids});return true;
}
function settle(t){
  if(v.sliding&&t>=v.sliding){v.sliding=0;log('fx.end','settle');}
  for(let i=v.flights.length-1;i>=0;i--){
    const f=v.flights[i];
    const elapsed=t-f.at-CFG.FLIGHT;
    const arrived=clamp(floor(elapsed/CFG.POUR)+1,0,f.ids.length);
    if(arrived>f.arrived){
      const pan=(f.slot-1)*.52;
      v.delivered+=arrived-f.arrived;f.arrived=arrived;
      v.hits[f.type]=t;
      if(arrived===f.ids.length){
        v.rewardAt=t;
        sound.play('bank',{pan,n:arrived,type:f.type});buzz(min(18,6+arrived));
        fx.start('hit',t,layout.L.x[f.slot],layout.L.bin,f.type,arrived,v.reduced);
        v.flights.splice(i,1);
        log('fx.end','throw',{id:f.id});
        report('bank',{type:f.type,n:arrived,total:v.delivered});
      }else sound.play('clink',{pan});
    }
  }
  for(let m=0;m<3;m++){
    if(v.closed[m]||g.banked[m]!==g.totals[m]||t-v.hits[m]<.47||v.flights.some(f=>f.type===m))continue;
    v.closed[m]=true;
    const slot=LEVELS[g.n-1].order.indexOf(m);
    fx.start('sealed',t,layout.L.x[slot],layout.L.bin,m,1,v.reduced);
    sound.play('seal',{type:m,pan:(slot-1)*.52});buzz(22);report('chest closed',{metal:m});
  }
  if(isWin(g)&&!v.flights.length&&v.unlock===Infinity){
    v.unlock=t+CFG.END;v.winAt=v.unlock+CFG.OPEN;
    v.auto=false;releasePointer();
  }
  if(t>=v.unlock&&!v.shipped){
    v.shipped=true;
    log('fx.start','unlock');sound.play('lock');
    fx.start('lock',t,210,layout.L.start+layout.L.span*.5,0,1,v.reduced);
  }
  if(t>=v.winAt)winner(t);
}
function releasePointer(){
  if(pointer){try{canvas.releasePointerCapture(pointer.id);}catch{}}
  pointer=null;
  if(v){v.down=false;v.hover=-1;}
}
function down(ev){
  if(pointer||ev.isPrimary===false||ev.button>0)return;
  sound.unlock();
  if(!canTouch())return;
  ev.preventDefault();v.auto=false;v.keyboard=null;
  const p=pointAt(ev),at=performance.now();
  pointer={id:ev.pointerId,start:p,prev:p,trace:[{...p,at}],moved:false,initial:g.held.length};
  v.down=true;
  try{canvas.setPointerCapture(ev.pointerId);}catch{}
  if(chestAt(p.x,p.y)<0){moveHand(p.x,p.y);takeAt(p.x,p.y);}
  v.idle=now();
}
function through(p,ev){
  const a=pointer.prev;
  const d=hypot(p.x-a.x,p.y-a.y);
  if(hypot(p.x-pointer.start.x,p.y-pointer.start.y)>=CFG.TAP)pointer.moved=true;
  if(!pointer.moved)return;
  const at=performance.now();
  pointer.trace.push({...p,at});
  while(pointer.trace.length>2&&pointer.trace[1].at<at-118)pointer.trace.shift();
  if(d>.15){
    // Interpolate coalesced input in board space, so fast swipes do not tunnel.
    const n=min(48,Math.ceil(d/17));
    for(let i=1;i<=n;i++)takeAt(mix(a.x,p.x,i/n),mix(a.y,p.y,i/n));
    moveHand(p.x,p.y);
  }
  pointer.prev=p;
}
function move(ev){
  if(view==='title'&&ev.pointerType==='mouse')tilt=clamp(pointAt(ev).x/210-1,-1,1);
  if(!pointer||ev.pointerId!==pointer.id)return;
  ev.preventDefault();
  const events=ev.getCoalescedEvents?.();
  if(events&&events.length>1)for(const e of events)through(pointAt(e),e);
  else through(pointAt(ev),ev);
}
function up(ev){
  if(!pointer||ev.pointerId!==pointer.id)return;
  const p=pointAt(ev);
  if(ev.type==='pointercancel'||ev.type==='lostpointercapture'){
    releasePointer();return;
  }
  through(p,ev);
  const t=now(),L=layout.L;
  if(g.held.length){
    let target=chestAt(p.x,p.y);
    if(target===-1&&pointer.moved&&!v.reduced){
      const a=pointer.trace[0],dt=max(23,performance.now()-a.at);
      const vertical=a.y-p.y,speed=1000*vertical/dt;
      if(speed>CFG.FLICK&&vertical>31&&p.y<L.start+L.span*.64){
        const slope=clamp((p.x-a.x)/vertical,-2.8,2.8);
        const x=p.x+(p.y-L.bin)*slope;
        const order=LEVELS[g.n-1].order;
        const expected=L.x[order.indexOf(metal(g))];
        if(abs(x-expected)<99)target=metal(g);
        else if(p.y<=L.start+54&&x>=0&&x<=CFG.W)target=order[slotFor(x)];
      }
    }
    if(target!==-1)send(target,t);
    else v.hand.y=clamp(v.hand.y,L.gate+92,H-bottom-51);
  }else if(!pointer.moved&&chestAt(p.x,p.y)>=0)toast('Сначала собери монеты');
  v.idle=t;
  releasePointer();
}
function speed(x){const t=now();rate=clamp(Number(x)||1,.5,4);setTime(t);dev();return rate;}
function auto(delay=390){
  if(view!=='game')return false;
  v.auto=delay>0;v.autoAt=now();v.autoDelay=max(.06,delay/1000);dev();return v.auto;
}
function botStep(t){
  if(!v.auto||isWin(g)||t<v.autoAt)return;
  if(g.held.length)send(metal(g),t);
  else{
    const ids=nextGrab(g);
    if(!ids.length)return;
    const c=layout.points[ids[0]];
    v.hand.x=c.x;v.hand.y=c.y;
    for(const id of ids)collect(g,id);
    pickup(ids,t);
  }
  v.autoAt=t+v.autoDelay;
}
function keyEvent(e){
  if(e.metaKey||e.ctrlKey||e.altKey||!active)return;
  const k=e.key.toLowerCase();
  if(e.repeat&&!k.startsWith('arrow'))return;
  if((e.target instanceof HTMLButtonElement)&&(k==='enter'||k===' '))return;
  sound.unlock();
  if(k==='escape'||k==='m'||k==='p'){
    if(dialogs.length)handle('close');
    else if(view==='game')handle('pause');
    else if(view==='intro')handle('skip');
    else if(view==='title')handle('levels');
    else if(view==='win')handle('home');
    return;
  }
  if(dialogs.length)return;
  if(k==='s'){handle('audio');return;}
  if(k==='`'){handle('dev');return;}
  if(k===' '||k==='enter'){
    e.preventDefault();
    if(view==='title'){handle('start');return;}
    if(view==='intro'){handle('skip');return;}
    if(view==='win'){handle(g.n===LEVELS.length?'home':'next');return;}
  }
  if(view!=='game')return;
  if(k==='r'){handle('restart');return;}
  if(k==='z'||k==='u'){handle('undo');return;}
  if(!canTouch())return;
  v.auto=false;
  const faces=legalMoves(g);
  if(k==='enter'&&g.held.length){send(metal(g));v.keyboard=null;return;}
  if(['1','2','3'].includes(k)){
    const kind=LEVELS[g.n-1].order[+k-1];
    if(g.held.length)send(kind);
    else{
      const id=faces.find(i=>g.coins[i].type===kind);
      if(id!==undefined){const p=layout.points[id];takeAt(p.x,p.y);}
    }
    return;
  }
  if(!faces.length)return;
  if(k===' '||k==='enter'||k.startsWith('arrow')){
    e.preventDefault();
    if(!faces.includes(v.keyboard))v.keyboard=faces[0];
    const pt=layout.points[v.keyboard];
    if(k===' '||k==='enter'){
      const ids=sweep(g,pt.x,pt.y,layout.points);
      pickup(ids);v.keyboard=legalMoves(g)[0]??null;
    }else{
      const dx=k==='arrowright'?1:k==='arrowleft'?-1:0,dy=k==='arrowdown'?1:k==='arrowup'?-1:0;
      let best=Infinity,idx=v.keyboard;
      for(const id of faces){
        const o=layout.points[id],xx=o.x-pt.x,yy=o.y-pt.y,dot=xx*dx+yy*dy;
        const cost=hypot(xx,yy)+abs(yy*dx-xx*dy)*2;
        if(dot>8&&cost<best){best=cost;idx=id;}
      }
      v.keyboard=idx;
      if(g.held.length){const p=layout.points[idx];moveHand(p.x,p.y);}
    }
  }
}
function drawBoard(t){
  const m=metal(g);
  for(let i=0;i<3;i++)v.focus[i]=m===i?1:0;
  table.draw(g,t,v);
}
function paint(force=false){
  if(!active||contextLost)return;
  const t=now();
  if(!force){
    if(HOLD()&&lastPaint!==-1)return;
    const interval=view==='title'||view==='win'?1/33:1/120;
    if(lastPaint>=0&&t-lastPaint<interval*rate)return;
  }
  lastPaint=t;draws++;renderer.info.reset();
  if(noticeEnd&&t>noticeEnd){noticeEnd=0;ui.message('');}
  mint.update(t);
  let frameTime=0;
  if(view==='intro'){frameTime=reel(t);ui.chapter(frameTime,v.short);}
  if(view==='title')film.draw('title',t-screenStart+1.12,CFG.W/H,tilt);
  else if(view==='intro'){
    if(frameTime>=CFG.INTRO-CFG.INTRO_MATCH)drawBoard(t);
    else film.draw('intro',frameTime,CFG.W/H,0,g.n);
    if(frameTime>5.935){
      if(v.land===null){
        const possible=g.piles.map(p=>p.ids.at(-1)).filter(id=>g.coins[id]?.type===LEVELS[g.n-1].medallion);
        const d=id=>hypot(layout.points[id].x-210,layout.points[id].y-H*.54);
        v.land=possible.sort((a,b)=>d(a)-d(b))[0];
      }
      const {medallion,order}=LEVELS[g.n-1],L=layout.L;
      const landing=layout.points[v.land]||{x:L.x[order.indexOf(medallion)],y:L.bin,size:32};
      matchCoin(frameTime,H,landing,medallion);
    }
  }else if(view==='game'){
    botStep(t);settle(t);
    drawBoard(t);
    ui.update(g,v,v.delivered,t);
  }else if(view==='win')film.draw('win',t-screenStart,CFG.W/H,0,g.n);
  fx.draw(view,t,g,v,table,frameTime);
}
// Only the 3D drawing buffer changes. Never resize the interaction space or
// the overlay, and wait for pointer release before reallocating GPU storage.
function adaptQuality(ms){
  if(HOLD()||contextLost||view==='title'||view==='win'||pixel<=CFG.MIN_DPR||ms-lastRAF>320){
    sampleStart=sampleFrames=smoothSince=0;return;
  }
  if(!sampleStart){sampleStart=ms;return;}
  sampleFrames++;
  const span=ms-sampleStart;
  if(span<1100||pointer)return;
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
  renderer.setDrawingBufferSize(width,H*width/CFG.W,after);
  lastPaint=-1;
  report('resolution',{dpr:after,fps:Math.round(fps)});
}
function loop(){const ms=performance.now();adaptQuality(ms);lastRAF=ms;paint();requestAnimationFrame(loop);}
function drive(seconds){
  const end=now()+clamp(Number(seconds)||0,0,1800);
  const old=manual;
  let time=now();manual=true;sound.scrub(true);
  while(time<end&&((v.auto&&!isWin(g))||view==='intro'||v.flights.length||(isWin(g)&&view==='game'))){
    time=min(end,time+.05);setTime(time);
    if(view==='intro')reel(time);
    if(view==='game'){botStep(time);settle(time);}
  }
  manual=old;setTime(end);paint(true);sound.scrub(false);return state();
}
function state(){
  return {screen:dialogs.at(-1)||view,view,room:g.n,level:g.n,title:LEVELS[g.n-1].name,t:+now().toFixed(3),
    total:g.coins.length,remaining:g.coins.length-g.count,sorted:g.count,delivered:v.delivered,
    banked:g.banked.slice(),held:g.held.length,metal:metal(g),moves:g.history.length,
    stars:stars(g),goal:LEVELS[g.n-1].par,auto:v.auto,won:isWin(g),open:save.open,unlockAll:save.unlockAll,
    sound:sound.status(),frozen:!!HOLD(),speed:rate,flights:v.flights.length,layout:layout.L,
    renderer:{draws,width:canvas.width,height:canvas.height,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}};
}
function goto(name,n=g.n){
  if(name==='menu'||name==='title')home();
  else if(name==='intro')newGame(n,'replay');
  else if(name==='game')newGame(n);
  else if(name==='win'){
    newGame(n);
    for(const ids of solve(g))applyMove(g,ids);
    v.delivered=g.count;v.unlock=now()-CFG.OPEN;
    winner(now(),true);
  }else if(name==='dev'){
    newGame(n);debug=true;dev();
  }else if(name==='unlock'){
    toggleUnlock(true);home();dialog('levels');
  }else if(['levels','help','pause','reset'].includes(name)){
    clearDialog();
    if(view!=='game'&&name!=='levels'&&name!=='reset')newGame(n);
    dialog(name);
  }
  paint(true);return state();
}
function useHash(){
  const [route,room]=location.hash.slice(1).split('/');
  if(route)goto(route,Number(room)||g.n);
}
function debugApi(){
  return {state,play(n=1){return goto('game',n);},goto,drive,
    get G(){return g;},
    faces(){return g.piles.flatMap(p=>p.ids.length?[p.ids.at(-1)]:[]).map(id=>({id,type:g.coins[id].type,...layout.points[id]}));},
    bin(m){const slot=LEVELS[g.n-1].order.indexOf(m);return {x:layout.L.x[slot],y:layout.L.bin};},
    tap(id){if(view!=='game'||!collect(g,id))return false;pickup([id]);paint(true);return true;},
    sweep(x,y){takeAt(x,y);paint(true);return state();},
    deposit(m=metal(g)){const ok=send(m);paint(true);return ok;},
    solve:()=>solve(g),undo,reset,unlockAll:toggleUnlock,auto,speed,
    freeze(on=true){const t=now();manual=!!on;setTime(t);paint(true);return manual;},
    get viewTime(){return now()-screenStart;},
    seek(t){if(view!=='intro'||v.short)newGame(g.n,'replay');manual=true;setTime(screenStart+clamp(t,0,CFG.INTRO));paint(true);return state();},
    resize:()=>resize(true),
  };
}
function contextProblem(reason){
  console.warn('Graphics initialization',reason);
  loading.hidden=false;
  loading.innerHTML='<img src="assets/icon.svg?v=14e68f5a2d73" width="72" alt=""><span>Для хранилища нужен WebGL 2.<br>Открой игру в Safari или Chrome.</span><button class="smallAction"><span>Попробовать ещё раз</span></button>';
  loading.querySelector('button').onclick=()=>location.reload();
}
function boot(){
  try{
    ui=createUI(handle);fx=createEffects(document.getElementById('effects'),log);
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.info.autoReset=false;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
    const start=performance.now();
    mint=createMint(THREE);film=createCinema(renderer,mint);table=createTable(renderer,mint);
    matchCoin=createMatchCoin(renderer,mint);
    resize(true);home();
    active=true;
    // Prewarm table programs so the first match cut does not stall.
    table.draw(g,now(),v);
    window.GOLD_DIVE=debugApi();
    useHash();paint(true);
    loading.hidden=true;
    report('ready',{ms:Math.round(performance.now()-start)});
  }catch(err){
    active=false;contextProblem(err);console.error(err);return;
  }
  frame.addEventListener('pointerdown',sound.unlock,{capture:true});
  canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);
  canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('lostpointercapture',up);
  canvas.addEventListener('contextmenu',ev=>ev.preventDefault());
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();contextLost=true;releasePointer();loading.hidden=false;
    loading.querySelector('span').textContent='Возвращаемся в хранилище…';
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    contextLost=false;resize(true);paint(true);loading.hidden=true;
  });
  addEventListener('keydown',keyEvent);
  addEventListener('hashchange',useHash);
  addEventListener('resize',()=>resize());
  addEventListener('orientationchange',()=>setTimeout(()=>resize(),145));
  new ResizeObserver(()=>resize()).observe(frame);
  document.addEventListener('visibilitychange',()=>{
    const t=now();hidden=document.hidden;setTime(t);
    if(hidden){
      releasePointer();sound.stop();sound.suspend();
      if(view==='game'&&!dialogs.length&&!isWin(g))dialog('pause');
    }else{
      resize();if(!save.muted)sound.unlock();paint(true);
    }
  });
  window.addEventListener('pagehide',()=>{releasePointer();sound.stop();});
  requestAnimationFrame(loop);setInterval(()=>{if(performance.now()-lastRAF>=36)paint();},40);setInterval(()=>resize(),810);
}
requestAnimationFrame(boot);
})();
