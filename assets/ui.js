/* DOM menus and accessible controls. All text here is trusted local game data. */
(function(){
'use strict';
const svg={
  pause:'<rect x="5" y="3" width="8" height="26" rx="3"/><rect x="19" y="3" width="8" height="26" rx="3"/>',
  play:'<path d="M5 5Q5 1 9 3L28 14Q31 16 28 18L9 29Q5 31 5 27Z"/>',
  next:'<path d="M2 5Q2 2 5 4L20 14Q23 16 20 18L5 28Q2 30 2 27ZM24 5Q24 3 26 3H28Q30 3 30 5V27Q30 29 28 29H26Q24 29 24 27Z"/>',
  close:'<path d="M6 6 26 26M6 26 26 6" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  audio:'<path d="M2 12Q2 10 5 10H9L16 4Q18 2 18 5V27Q18 30 16 28L9 22H5Q2 22 2 20Z"/><path d="M22 10Q27 16 22 22M26 5Q35 16 26 27" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  muted:'<path d="M2 12Q2 10 5 10H9L16 4Q18 2 18 5V27Q18 30 16 28L9 22H5Q2 22 2 20Z"/><path d="M22 12 30 20M22 20 30 12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  undo:'<path d="M12 4Q12 1 9 4L1 12Q0 14 2 15L10 22Q12 24 12 21V17H18Q25 17 25 25V27Q25 30 28 27Q35 11 19 10H12Z"/>',
  reset:'<path d="M10 7A11 11 0 1 0 24 9" fill="none" stroke="currentColor" stroke-width="4.3" stroke-linecap="round"/><path d="M12 1Q14 0 14 2V12Q14 14 12 14H2Q0 14 1 12Z"/>',
  help:'<path d="M8 10C8.5 0 25 1 24 11C24 16 16 16 16 21" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/><circle cx="16" cy="27.5" r="3"/>',
  levels:'<rect x="2" y="2" width="12" height="12" rx="3.3"/><rect x="18" y="2" width="12" height="12" rx="3.3"/><rect x="2" y="18" width="12" height="12" rx="3.3"/><rect x="18" y="18" width="12" height="12" rx="3.3"/>',
  lock:'<path d="M8 14V10A8 8 0 0 1 24 10V14" fill="none" stroke="currentColor" stroke-width="4"/><path fill-rule="evenodd" d="M4 15Q4 12 7 12H25Q28 12 28 15V27Q28 30 25 30H7Q4 30 4 27ZM14 21V25H18V21A3 3 0 1 0 14 21"/>',
  home:'<path d="M1 14 14 3Q16 1 18 3L31 14Q33 17 29 17H27V28Q27 30 25 30H19V21H13V30H7Q5 30 5 28V17H3Q0 17 1 14Z"/>',
  movie:'<path d="M3 9Q3 6 6 6H21Q23 6 23 9V23Q23 26 21 26H6Q3 26 3 23Z M25 13 30 9Q32 8 32 10V22Q32 24 30 23L25 19Z"/>',
  chest:'<path fill-rule="evenodd" d="M1 13V9Q1 3 8 3H24Q31 3 31 9V13H21V11H11V13ZM1 16H11V20H21V16H31V26Q31 29 28 29H4Q1 29 1 26ZM14 14H18V17H14Z"/>',
  take:'<path d="M7.5 16V9a2 2 0 0 1 4 0v5.5V6a2 2 0 0 1 4 0v8V4a2 2 0 0 1 4 0v10V7a2 2 0 0 1 4 0v11l3-3.5c2-2.1 5 .4 3.5 2.5L23 27q-2 3-6 3h-3q-5 0-7-5l-3.7-7.5c-1.6-3 1-4.7 4.2-1.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  navigate:'<path d="M15 3Q16.2.9 17 3L29 27Q30 30 27 29L16 23 5 29Q2 30 3 27Z"/>',
  drop:'<path d="M16 3V21M8 14l8 8 8-8M5 28h22" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  look:'<path d="M2 16Q16-5 30 16Q16 37 2 16Z" stroke="currentColor" stroke-width="3" fill="none"/><circle cx="16" cy="16" r="6"/>',
  stick:'<circle cx="16" cy="16" r="13.5" stroke="currentColor" fill="none" stroke-width="3"/><circle cx="16" cy="16" r="6.8"/>',
  trophy:'<path d="M6 4H26V9Q26 19 18 21V25H24V29H8V25H14V21Q6 19 6 9Z"/><path d="M9 7H2Q1 15 11 17M23 7H30Q31 15 21 17" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>'
};
const emblem=(name,cls='')=>'<svg class="'+cls+'" viewBox="0 0 32 32" focusable="false" aria-hidden="true">'+svg[name]+'</svg>';
const btn=(key,label,name,cls='round')=>'<button type="button" class="'+cls+'" data-act="'+key+'" aria-label="'+label+'">'+emblem(name)+'</button>';
const action=(key,title,name='',cls='action')=>'<button type="button" class="'+cls+'" data-act="'+key+'">'+(name?emblem(name):'')+'<span>'+title+'</span></button>';
function cutGem(tint){
  return '<svg class="earned" viewBox="0 0 42 39" aria-hidden="true"><g fill="'+tint+'"><path stroke="#1b3646" stroke-width="4" stroke-linejoin="round" d="M3 14 12 4H30L39 14 21 35Z"/><path d="M3 14 12 4H30L39 14 21 35Z"/></g><path fill="#fff" opacity=".78" d="M12 4 15 14 21 4ZM21 4 28 14 30 4Z"/><path fill="#fff" opacity=".52" d="M3 14H15L21 35Z"/><path fill="#310f58" opacity=".38" d="M28 14H39L21 35Z"/><path fill="none" stroke="#fffacc" stroke-width="1.5" d="M3 14 12 4H30L39 14 21 35ZM3 14H39"/></svg>';
}
const number=n=>n.toLocaleString('ru-RU');
const token=m=>'<i aria-hidden="true" class="coin metal'+m+'"></i>';
window.createUI=function(callback){
  const $=id=>document.getElementById(id);
  const el=$('screen'),sheet=$('overlay'),frame=$('frame'),toast=$('toast');
  const desktop=matchMedia('(pointer:fine)');
  const quick=new Set(['take','put','slot','face','undo']);
  function dispatch(ev,down){
    const button=ev.target.closest('button[data-act]');
    if(!button||button.disabled||button.closest('[inert]'))return;
    const [key,arg]=button.dataset.act.split('.');
    // Pointerdown gives immediate feedback, including with another finger
    // held on the stick. Keep keyboard and screen-reader clicks available.
    if(down&&!quick.has(key)||!down&&quick.has(key)&&ev.detail!==0)return;
    if(down){if(ev.button>0)return;ev.preventDefault();}
    callback(key,arg);
  }
  frame.addEventListener('pointerdown',ev=>dispatch(ev,true));
  frame.addEventListener('click',ev=>dispatch(ev,false));
  const volume=(off,big=false)=>btn('audio',off?'Включить звук':'Выключить звук',off?'muted':'audio',big?'round big':'round');
  let status='',progress=-1,face=-1,navText='',angle=-99,previousSlots=[];
  function show(view,n,save,g){
    el.dataset.screen=view;
    status='';progress=-1;face=-1;navText='';angle=-99;previousSlots=[];toast.hidden=true;
    sheet.hidden=true;sheet.replaceChildren();
    if(view==='title'){
      const room=save.rooms[n-1];
      el.innerHTML='<div class="launcher"><img class="title-logo" src="assets/logo.svg?v=13b8826392ba" draggable="false" alt="Золотой заплыв">'+
       '<div class="homebar">'+btn('levels','Все залы','levels','round big')+
       action('start',room?'Продолжить':'Нырнуть!','play','action play'+(room?' resume':''))+volume(save.muted,true)+
       '<span class="tag">Зал '+n+(room?' · '+number(g.count)+' / '+number(g.coins.length):'')+'</span></div></div>';
    }else if(view==='intro'){
      el.innerHTML='<div id="chapter" hidden><span>ЗАЛ '+n+'</span><strong>'+LEVELS[n-1].name+'</strong></div>'+action('skip','Пропустить','next','skip');
    }else if(view==='game'){
      el.innerHTML='<header class="hud">'+btn('pause','Пауза','pause')+
       '<div class="meter"><div class="cameo" aria-hidden="true"><div id="baron"></div></div><div class="level">Зал '+n+'</div><div class="fill"><b id="fill"></b><output id="quantity"></output></div></div>'+
       volume(save.muted)+'</header><div class="direction"><div id="hint" hidden></div>'+
       '<button id="compass" data-act="face" hidden>'+emblem('navigate','arrow')+'<span></span><i class="coin" aria-hidden="true"></i></button></div>'+
       '<div id="stick" aria-hidden="true"><b></b></div><div class="use">'+
       action('put','На пол','drop','tool put')+action('take','Взять','take','tool take')+'</div>'+
       '<footer class="foot">'+btn('undo','Отменить действие','undo')+
       '<div id="slots">'+g.slots.map((_,i)=>'<button data-act="slot.'+i+'" class="slot"><small>'+(i+1)+'</small></button>').join('')+'</div>'+
       btn('help','Как играть','help')+'</footer>';
    }else if(view==='win'){
      const last=n===LEVELS.length,all=LEVELS.every((_,i)=>save.records[i]);
      const stats=number(g.count)+' монет в сундуках';
      el.innerHTML='<div class="win"><div class="launcher"><h2>'+(all?'Все залы пройдены!':'Зал '+n+' пройден!')+'</h2>'+
        '<div class="prizeLabel">'+cutGem(LEVELS[n-1].hue)+'<div><strong>'+LEVELS[n-1].gem+'</strong><div class="stats">'+stats+'</div></div></div>'+
        '<div class="homebar">'+btn('levels','Все залы','levels','round big')+
        action(last?'home':'next',last?'На главную':'Дальше',last?'home':'play')+
        btn('restart','Ещё раз','reset','round big')+'</div></div></div>';
    }else el.replaceChildren();
  }
  function chapter(t,short){
    const target=$('chapter');if(!target)return;
    const k=GoldArt.smooth(GoldArt.step(short?3.53:3.63,short?3.83:3.96,t))*GoldArt.smooth(GoldArt.step(5.83,5.47,t));
    target.hidden=k<=.012;
    if(!target.hidden){target.style.opacity=k;target.style.transform='translateY('+(-11*(1-k))+'px)';}
  }
  function expression(g,v,t){
    if(v.reduced)return 0;
    const wrong=t-Math.max(...v.wrong),reward=t-v.rewardAt;
    if(wrong<.62)return 8;
    if(reward<.64)return reward<.27?7:9;
    if(heldCount(g)===CFG.SLOTS)return 6;
    if(g.active>=0)return [4,3,5][g.active];
    const cycle=(t-v.entered)%7.3;
    if(cycle>5.3&&cycle<5.68)return 2;
    if(cycle>2.32&&cycle<2.53)return cycle<2.37||cycle>2.49?10:1;
    return cycle>4.1?11:0;
  }
  function indicator(g,v,t,m,near){
    const compass=$('compass'),hint=$('hint'),target=v.target;
    let label='',tip='',type=-1,turn=0,here=false;
    const first=!v.hasPlayed&&!g.count;
    if(target&&!isWin(g)){
      const meters=Math.max(1,Math.round(flatDist(g.player,target)));
      turn=Math.round(wrapAngle(turnTo(g,target).yaw-g.player.yaw)*180/Math.PI);
      type=m<0?target.type:m;
      here=m>=0&&near===m;
      label=m<0?'К монетам':METALS[m].name;
      label+=' · '+(here?number(v.arrived[m])+' / '+number(g.totals[m]):meters+' м');
      if(first&&m>=0){
        if(here)tip=desktop.matches?'Пробел — положить в сундук':'Нажми «В сундук»';
        else if(heldCount(g)===CFG.SLOTS||v.walk>.1||t-v.pickAt>3){
          if(desktop.matches)tip='WASD — идти · F — повернуться';
          else tip=Math.abs(turn)>10&&v.follow<0?'Нажми на стрелку':'Веди джойстик к сундуку';
        }
        else tip='Можно взять ещё '+(CFG.SLOTS-heldCount(g));
      }
    }else if(first&&!isWin(g)){
      tip=desktop.matches?'WASD — идти · E — взять':v.aim>=0?'Коснись монеты на полу':'Проведи по залу пальцем';
    }
    const key=[label,tip,type,here].join('/');
    if(navText!==key){
      navText=key;compass.hidden=!label;hint.hidden=!tip;
      hint.textContent=tip;
      if(label){
        compass.querySelector('span').textContent=label;
        compass.lastElementChild.className='coin metal'+type;
        compass.style.setProperty('--signal',METALS[type].color);
        compass.setAttribute('aria-label',(m>=0?'Повернуться к сундуку. ':'Повернуться к монетам. ')+label);
        compass.classList.toggle('here',here);
      }
    }
    if(label&&angle!==turn){
      angle=turn;compass.firstElementChild.style.transform='rotate('+turn+'deg)';
    }
  }
  function update(g,v,t){
    if(el.dataset.screen!=='game')return;
    const mood=expression(g,v,t);
    if(face!==mood){
      face=mood;
      const head=$('baron');
      head.style.backgroundPosition=((face%4)*100/3)+'% '+(Math.floor(face/4)*50)+'%';
      head.className=face===7?'happy':face===8?'oops':face===6?'full':'';
    }
    const delivered=v.arrived[0]+v.arrived[1]+v.arrived[2];
    if(delivered!==progress){
      $('fill').style.width=(delivered/g.coins.length*100)+'%';
      $('quantity').textContent=number(delivered)+' / '+number(g.coins.length);progress=delivered;
    }
    const m=metal(g),near=nearestChest(g),full=heldCount(g)===CFG.SLOTS;
    indicator(g,v,t,m,near);
    const key=[...g.slots,g.active,near,v.aim>=0,!!g.history.length,isWin(g)].join('/');
    if(key===status)return;
    status=key;
    el.classList.toggle('cleared',isWin(g));
    el.querySelector('[data-act=undo]').disabled=!g.history.length||isWin(g);
    const take=el.querySelector('[data-act=take]'),put=el.querySelector('[data-act=put]');
    take.classList.toggle('inactive',full||v.aim<0);
    take.lastElementChild.textContent=full?'Полно':'Взять';
    put.disabled=m<0;
    const chest=near>=0;
    if(put.dataset.chest!==String(chest)){
      put.dataset.chest=String(chest);
      put.innerHTML=emblem(chest?'chest':'drop')+'<span>'+(chest?'В сундук':'На пол')+'</span>';
    }
    put.classList.toggle('ready',chest&&near===m);
    g.slots.forEach((id,i)=>{
      const b=$('slots').children[i],sel=g.active===i;
      b.classList.toggle('picked',sel);
      b.disabled=id===-1;b.setAttribute('aria-pressed',String(sel));
      if(previousSlots[i]===id)return;
      previousSlots[i]=id;
      const metal=g.coins[id]?.type;
      b.innerHTML=id<0?'<small>'+(i+1)+'</small>':token(metal);
      b.setAttribute('aria-label','Ячейка '+(i+1)+(id<0?' пуста':'. '+METALS[metal].name));
    });
  }
  function modal(name,n,save,g){
    sheet.hidden=!name;sheet.replaceChildren();
    if(!name)return;
    let html='';
    const close=btn('close','Закрыть','close','round close');
    const small=(act,word,symbol)=>action(act,word,symbol,'smallAction');
    const title=word=>'<h2 id="modalHeading">'+word+'</h2>';
    const controls=inner=>'<div class="panelControls">'+inner+'</div>';
    if(name==='pause'){
      html=title('Пауза')+'<div class="summary"><p>Зал '+n+'</p><strong>'+LEVELS[n-1].name+'</strong>'+
        '<div class="breakdown">'+g.banked.map((q,m)=>'<div>'+token(m)+'<b>'+number(q)+' / '+number(g.totals[m])+'</b></div>').join('')+'</div></div>'+
        controls(action('close','Продолжить','play')+small('levels','Все залы','levels')+
        small('reel','Смотреть заплыв','movie')+small('restart','Начать заново','reset')+
        action('home','На главный экран','home','textAction'));
    }else if(name==='levels'){
      const list=LEVELS.map((l,i)=>{
        const id=i+1,r=save.records[i],open=save.unlockAll||id<=save.open,room=save.rooms[i];
        const amount=room?.bank?.length||0,total=l.totals.reduce((a,b)=>a+b,0);
        const info=room?number(amount)+' / '+number(total):r?'Пройден':number(total);
        return '<button aria-label="Зал '+id+'. '+l.name+(open?'. '+info:'. Закрыт')+'" data-act="level.'+id+'" class="levelTile'+(id===n&&open?' next':'')+'"'+(open?'':' disabled')+'>'+(r?cutGem(l.hue):'')+'<span class="number">'+id+'</span>'+(open?'<small>'+info+'</small>':emblem('lock','lock'))+'</button>';
      }).join('');
      html=title('Залы')+'<div class="levels">'+list+'</div><div class="collection"><p class="scores">'+cutGem(LEVELS[n-1].hue)+'Самоцветы · '+save.records.filter(Boolean).length+' / '+LEVELS.length+'</p>'+
        action('unlock',save.unlockAll?'Вернуть замки':'Открыть все уровни','levels','cheat'+(save.unlockAll?' on':''))+
        action('askReset','Сбросить прогресс','','textAction clearSave')+'</div>';
    }else if(name==='help'){
      const line=(pic,s)=>'<div class="rule"><div class="symbol">'+pic+'</div><div>'+s+'</div></div>';
      html=title('Как играть')+'<div class="rules">'+
        line(emblem('stick'),'Иди <strong>джойстиком</strong> слева. Проведи по залу, чтобы осмотреться.')+
        line(token(0),'Коснись монеты или нажми <strong>«Взять»</strong>. В руке три места.')+
        line(emblem('navigate'),'Выбери монету внизу. Нажми на <strong>стрелку</strong>, чтобы повернуться к сундуку.')+
        line(emblem('chest'),'Подойди к такому же знаку. Каждое нажатие кладёт <strong>одну монету</strong>.')+
        '</div><p class="keys">WASD — шаги · мышь или стрелки — обзор<br>E — взять · 1–3 — выбор · F — повернуться<br>Пробел — положить · Z — отменить</p>'+controls(action('close','Понятно'));
    }else if(name==='reset'||name==='restart'){
      const all=name==='reset';
      html=title(all?'Сбросить?':'Начать заново?')+'<p>'+(all?'Прогресс и самоцветы во всех залах на этом устройстве будут удалены.':'Все монеты вернутся на пол в этом зале. Остальные залы сохранятся.')+'</p>'+
        controls(action(all?'confirmReset':'confirmRestart',all?'Сбросить':'Начать заново','','action red')+small('close','Отмена','undo'));
    }
    sheet.innerHTML='<div role="dialog" aria-modal="true" aria-labelledby="modalHeading" class="panel modal-'+name+'">'+html+close+'</div>';
  }
  function sound(off){
    const button=el.querySelector('[data-act=audio]');
    if(button){
      button.innerHTML=emblem(off?'muted':'audio');
      button.setAttribute('aria-label',off?'Включить звук':'Выключить звук');
    }
  }
  function dev(enabled,speed,auto,unlock){
    $('devbar')?.remove();
    if(enabled)el.insertAdjacentHTML('beforeend','<div id="devbar">'+[.5,1,2,4].map(k=>action('speed.'+(k*10),k+'×','',speed===k?'on':'')).join('')+
      action('bot','Бот','',auto?'on':'')+action('unlock','Все','',unlock?'on':'')+action('dev','×','','')+'</div>');
  }
  function message(s){toast.textContent=s;toast.hidden=!s;}
  return {show,modal,update,dev,sound,message,chapter};
};
})();
