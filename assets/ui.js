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
  trophy:'<path d="M6 4H26V9Q26 19 18 21V25H24V29H8V25H14V21Q6 19 6 9Z"/><path d="M9 7H2Q1 15 11 17M23 7H30Q31 15 21 17" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>'
};
const emblem=(name,cls='')=>'<svg class="'+cls+'" viewBox="0 0 32 32" focusable="false" aria-hidden="true">'+svg[name]+'</svg>';
const btn=(key,label,name,cls='round')=>'<button type="button" class="'+cls+'" data-act="'+key+'" aria-label="'+label+'">'+emblem(name)+'</button>';
const action=(key,title,name='',cls='action')=>'<button type="button" class="'+cls+'" data-act="'+key+'">'+(name?emblem(name):'')+'<span>'+title+'</span></button>';
function star(on){
  return '<svg viewBox="0 0 40 40" class="'+(on?'':'empty')+'" aria-hidden="true"><path d="M20 2Q21 2 22 4L27 13 37 15Q40 15 38 18L30 26 32 36Q32 39 29 37L20 32 10 37Q8 38 8 36L10 26 2 18Q0 15 3 15L13 13 18 4Q19 2 20 2Z" stroke-linejoin="round" fill="'+(on?'url(#goldFace)':'#36607a')+'" stroke="'+(on?'#ffe89a':'#5890ac')+'" stroke-width="1.7"/>'+(on?'<path d="M20 4 20 20 6 16 14 14Z" fill="#ffffb6"/><path d="M20 20 29 26 30 35 20 30Z" fill="#ff9511"/>':'')+'</svg>';
}
function medals(score){
  return '<span class="stars" aria-label="Звёзды '+score+' из 3">'+[1,2,3].map(i=>star(score>=i)).join('')+'</span>';
}
function cutGem(tint){
  return '<svg class="earned" viewBox="0 0 42 39" aria-hidden="true"><g fill="'+tint+'"><path stroke="#1b3646" stroke-width="4" stroke-linejoin="round" d="M3 14 12 4H30L39 14 21 35Z"/><path d="M3 14 12 4H30L39 14 21 35Z"/></g><path fill="#fff" opacity=".78" d="M12 4 15 14 21 4ZM21 4 28 14 30 4Z"/><path fill="#fff" opacity=".52" d="M3 14H15L21 35Z"/><path fill="#310f58" opacity=".38" d="M28 14H39L21 35Z"/><path fill="none" stroke="#fffacc" stroke-width="1.5" d="M3 14 12 4H30L39 14 21 35ZM3 14H39"/></svg>';
}
function plural(n,one,two,many){return n+' '+(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?two:many);}
const throwsLabel=n=>plural(n,'бросок','броска','бросков');
window.createUI=function(callback){
  const $=id=>document.getElementById(id);
  const el=$('screen'),sheet=$('overlay'),frame=$('frame'),toast=$('toast');
  frame.insertAdjacentHTML('beforeend','<svg class="svgDefs" width="0" height="0"><defs><linearGradient id="goldFace" x2="0" y2="1"><stop stop-color="#fff993"/><stop offset=".5" stop-color="#ffda16"/><stop offset="1" stop-color="#ff9c02"/></linearGradient></defs></svg>');
  frame.addEventListener('click',ev=>{
    const button=ev.target.closest('button[data-act]');
    if(!button||button.disabled)return;
    const [key,arg]=button.dataset.act.split('.');
    callback(key,arg);
  });
  const volume=(off,big=false)=>btn('audio',off?'Включить звук':'Выключить звук',off?'muted':'audio',big?'round big':'round');
  let status='',progress=-1,face=-1;
  function show(view,n,save,g){
    el.dataset.screen=view;
    status='';progress=-1;face=-1;toast.hidden=true;
    sheet.hidden=true;sheet.replaceChildren();
    if(view==='title'){
      el.innerHTML='<img class="title-logo" src="assets/logo.svg?v=14e68f5a2d73" draggable="false" alt="Золотой заплыв">'+
       '<div class="homebar">'+btn('levels','Все залы','levels','round big')+
       action('start','Нырнуть!','play','action play')+volume(save.muted,true)+'<span class="tag">Зал '+n+'</span></div>';
    }else if(view==='intro'){
      el.innerHTML='<div id="chapter" hidden><span>ЗАЛ '+n+'</span><strong>'+LEVELS[n-1].name+'</strong></div>'+action('skip','Пропустить','next','skip');
    }else if(view==='game'){
      el.innerHTML='<header class="hud">'+btn('pause','Пауза','pause')+
       '<div class="meter"><div class="cameo" aria-hidden="true"><div id="baron"></div></div><div class="level">Зал '+n+'</div><div class="fill"><b id="fill"></b><output id="quantity">0 / '+g.coins.length+'</output></div></div>'+
       volume(save.muted)+'</header><footer class="foot">'+btn('undo','Отменить','undo')+
       '<div class="readout" id="readout"></div>'+btn('help','Как играть','help')+'</footer>';
      document.querySelector('[data-act=undo]').disabled=true;
    }else if(view==='win'){
      const last=n===LEVELS.length,record=save.records[n-1];
      const rating=stars(g),first=g.history.length===record?.moves;
      const stats=plural(g.count,'монета','монеты','монет')+' · '+throwsLabel(g.history.length);
      const all=LEVELS.every((_,i)=>save.records[i]);
      const note=all?'Все сокровища найдены!':rating<3?'Три звезды за '+throwsLabel(LEVELS[n-1].par):first?'Лучший результат!':'Все монеты на месте!';
      el.innerHTML='<div class="win"><h2>'+(all&&last?'Всё золото собрано!':'Зал '+n+' пройден!')+'</h2>'+
        '<div class="prizeStars">'+medals(rating)+'</div><div class="prizeLabel"><strong>'+LEVELS[n-1].gem+'</strong><div class="stats">'+stats+'</div><div class="reward">'+note+'</div></div>'+
        '<div class="homebar">'+btn('levels','Все залы','levels','round big')+
        action(last?'home':'next',last?'На главную':'Дальше',last?'home':'play')+
        btn('restart','Ещё раз','reset','round big')+'</div></div>';
    }else el.replaceChildren();
  }
  function chapter(t,short){
    const target=$('chapter');if(!target)return;
    const k=GoldArt.smooth(GoldArt.step(short?3.53:3.63,short?3.83:3.96,t))*GoldArt.smooth(GoldArt.step(5.83,5.47,t));
    target.hidden=k<=.012;
    if(!target.hidden){target.style.opacity=k;target.style.transform='translateY('+(-11*(1-k))+'px)';}
  }
  // The expressions come from the same head rig as the opening shot. Only
  // swap the frame when the gaze or reaction changes, even at 120 Hz.
  function expression(g,v,t){
    if(v.reduced)return 0;
    const wrong=t-Math.max(...v.wrong),reward=t-v.rewardAt;
    if(wrong<.62)return 8;
    if(reward<.64)return reward<.27?7:9;
    if(g.held.length===CFG.STACK)return 6;
    if(g.held.length)return v.hand.x<114?4:v.hand.x>247?5:3;
    if(v.flights.length)return [4,3,5][v.flights.at(-1).slot];
    const cycle=(t-v.entered)%7.3;
    if(cycle>5.3&&cycle<5.68)return 2;
    if(cycle>2.32&&cycle<2.53)return cycle<2.37||cycle>2.49?10:1;
    return cycle>4.1?11:0;
  }
  function update(g,v,delivered,t){
    if(el.dataset.screen!=='game')return;
    const mood=expression(g,v,t);
    if(face!==mood){
      face=mood;
      const head=$('baron');
      head.style.backgroundPosition=((face%4)*100/3)+'% '+(Math.floor(face/4)*50)+'%';
      head.className=face===7?'happy':face===8?'oops':face===6?'full':'';
    }
    if(delivered!==progress){
      $('fill').style.width=(delivered/g.coins.length*100)+'%';
      $('quantity').textContent=delivered+' / '+g.coins.length;progress=delivered;
    }
    const key=[metal(g),g.held.length===CFG.STACK,g.history.length,v.hasPlayed].join('/');
    if(key===status)return;
    status=key;
    document.querySelector('[data-act=undo]').disabled=!(g.history.length||g.held.length);
    const m=metal(g),l=LEVELS[g.n-1],s=stars(g),target=s===3?l.par:Math.floor(l.par*CFG.MEDAL);
    const out=$('readout');
    out.classList.toggle('tip',m>=0||(!g.history.length&&!v.hasPlayed));
    if(m>=0){
      const sign=['со звездой','с луной','с сердцем'][m];
      out.textContent=(g.held.length===CFG.STACK?'Стопка полна! ':'')+'В сундук '+sign;
    }else if(!g.history.length&&!v.hasPlayed){
      out.textContent='Проведи по одинаковым монетам';
    }else{
      out.innerHTML=medals(s)+'<span class="goal">Броски '+g.history.length+(s>1?' / '+target:'')+'</span>';
    }
  }
  function modal(name,n,save){
    sheet.hidden=!name;sheet.replaceChildren();
    if(!name)return;
    let html='';
    const close=btn('close','Закрыть','close','round close');
    const small=(act,word,symbol)=>action(act,word,symbol,'smallAction');
    const title=word=>'<h2 id="modalHeading">'+word+'</h2>';
    const controls=inner=>'<div class="panelControls">'+inner+'</div>';
    if(name==='pause'){
      html=title('Пауза')+'<p>Зал '+n+' · '+LEVELS[n-1].name+'</p>'+
        controls(action('close','Продолжить','play')+small('restart','Начать заново','reset')+
        small('levels','Все залы','levels')+small('reel','Смотреть заплыв','movie')+
        action('home','На главный экран','home','textAction'));
    }else if(name==='levels'){
      const list=LEVELS.map((l,i)=>{
        const id=i+1,r=save.records[i],open=save.unlockAll||id<=save.open;
        return '<button aria-label="Зал '+id+'. '+l.name+(open?(r?'. '+l.gem+'. Рекорд '+throwsLabel(r.moves):''):'. Закрыт')+'" data-act="level.'+id+'" class="levelTile'+(id===save.open&&!r?' next':'')+'"'+(open?'':' disabled')+'>'+(r?cutGem(l.hue):'')+'<span class="number">'+id+'</span>'+(open?medals(r?.stars||0):emblem('lock','lock'))+'</button>';
      }).join('');
      const total=save.records.reduce((s,r)=>s+(r?.stars||0),0);
      html=title('Залы')+'<p class="scores">'+star(true)+total+' / '+LEVELS.length*3+cutGem('#29edff')+save.records.filter(Boolean).length+' / '+LEVELS.length+'</p><div class="levels">'+list+'</div>'+
        action('unlock',save.unlockAll?'Вернуть замки':'Открыть все уровни','levels','cheat'+(save.unlockAll?' on':''))+
        action('askReset','Сбросить прогресс','','textAction clearSave');
    }else if(name==='help'){
      const line=(pic,s)=>'<div class="rule"><div class="symbol">'+pic+'</div><div>'+s+'</div></div>';
      html=title('Как играть')+'<div class="rules">'+
        line('<img src="assets/icon.svg?v=14e68f5a2d73" alt="">','Веди пальцем по монетам <strong>с одним знаком</strong>. В стопку помещается до '+CFG.STACK+' штук.')+
        line(emblem('chest'),'Брось стопку в сундук <strong>с тем же знаком</strong>. Можно просто нажать на сундук.')+
        line(emblem('undo'),'Передумал? Стрелка вернёт стопку или отменит <strong>последний бросок</strong>.')+
        line(emblem('trophy'),'Убери все монеты. За <strong>'+throwsLabel(LEVELS[n-1].par)+'</strong> или меньше получишь три звезды.')+
        '</div>'+controls(action('close','Понятно'));
    }else if(name==='reset'){
      html=title('Сбросить?')+'<p>Все залы, звёзды и рекорды на этом устройстве будут сброшены.</p>'+
        controls(action('confirmReset','Сбросить','','action red')+small('close','Отмена','undo'));
    }
    sheet.innerHTML='<div role="dialog" aria-modal="true" aria-labelledby="modalHeading" class="panel">'+html+close+'</div>';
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
