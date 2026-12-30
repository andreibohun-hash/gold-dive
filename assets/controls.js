/* Each thumb owns its pointer until release. A tap has one target only. */
(function(){
'use strict';
window.createControls=function(canvas,frame,events){
  const fingers=new Map(),keys=new Set();
  const axes=['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  let stick=null,look=null,horizontal=0,vertical=0;
  function point(e){
    const b=frame.getBoundingClientRect(),{W,H,rotated,left}=events.layout();
    const u=(e.clientX-b.left)/b.width,w=(e.clientY-b.top)/b.height;
    return {x:(rotated?w:u)*W,y:(rotated?1-u:w)*H,W,H,left};
  }
  function display(dx=0,dy=0){
    const pad=document.getElementById('stick');
    if(!pad)return;
    const knob=pad.firstElementChild;
    if(stick?.moved){
      pad.classList.add('driving');
      pad.style.left=stick.start.x+'px';pad.style.top=stick.start.y+'px';
      knob.style.transform='translate('+dx+'px,'+dy+'px)';
    }else{
      pad.classList.remove('driving');
      pad.style.left='';pad.style.top='';knob.style.transform='';
    }
  }
  function begin(e){
    if(e.button>0||!events.ready())return;
    e.preventDefault();
    const p=point(e),b=document.getElementById('stick')?.getBoundingClientRect();
    const onPad=b&&e.clientX>b.left&&e.clientX<b.right&&e.clientY>b.top&&e.clientY<b.bottom;
    const left=onPad||(e.pointerType!=='mouse'&&p.x<Math.min(p.W*.39,p.left+240)&&p.y>p.H*.52);
    if(left?stick:look)return;
    const info={id:e.pointerId,start:p,prev:p,moved:false,onPad};
    if(left)stick=info;else look=info;
    fingers.set(info.id,info);
    events.input();
    try{canvas.setPointerCapture(info.id);}catch{}
  }
  function through(info,p){
    const dx=p.x-info.start.x,dy=p.y-info.start.y,length=Math.hypot(dx,dy);
    if(!info.moved&&length<CFG.TAP)return;
    info.moved=true;
    events.advance();
    if(info===stick){
      const size=Math.max(CFG.STICK,length);
      horizontal=dx/size;vertical=-dy/size;
      display(horizontal*CFG.STICK,-vertical*CFG.STICK);
    }else{
      events.turn(p.x-info.prev.x,p.y-info.prev.y);
    }
    info.prev=p;
  }
  function move(e){
    const info=fingers.get(e.pointerId);
    if(!info){if(e.pointerType==='mouse')events.tilt(point(e));return;}
    e.preventDefault();through(info,point(e));
  }
  function end(e){
    const info=fingers.get(e.pointerId);if(!info)return;
    const up=e.type==='pointerup';
    const p=up?point(e):null;
    if(up)through(info,p);
    events.advance();
    fingers.delete(info.id);
    if(info===stick){stick=null;horizontal=vertical=0;display();}
    if(info===look)look=null;
    try{canvas.releasePointerCapture(info.id);}catch{}
    if(up&&!info.moved&&!info.onPad&&events.ready())events.tap(p.x/p.W,p.y/p.H);
  }
  function clear(){
    const ids=[...fingers.keys()];
    fingers.clear();keys.clear();stick=look=null;horizontal=vertical=0;display();
    for(const id of ids)try{canvas.releasePointerCapture(id);}catch{}
  }
  function press(e){
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(axes.includes(e.code)){
      if(!events.ready())return;
      e.preventDefault();
      if(!keys.has(e.code)){events.input();events.advance();keys.add(e.code);}
    }else if(!e.repeat)events.key(e);
  }
  function lift(e){
    if(keys.has(e.code)){events.advance();keys.delete(e.code);}
  }
  function direction(){
    return {x:horizontal+keys.has('KeyD')-keys.has('KeyA'),z:vertical+keys.has('KeyW')-keys.has('KeyS'),
      yaw:keys.has('ArrowRight')-keys.has('ArrowLeft'),pitch:keys.has('ArrowUp')-keys.has('ArrowDown')};
  }
  canvas.addEventListener('pointerdown',begin);
  canvas.addEventListener('pointermove',move);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end);
  canvas.addEventListener('contextmenu',ev=>ev.preventDefault());
  window.addEventListener('keydown',press);
  window.addEventListener('keyup',lift);
  window.addEventListener('blur',clear);
  return {clear,direction,get busy(){return !!(fingers.size||keys.size);}};
};
})();
