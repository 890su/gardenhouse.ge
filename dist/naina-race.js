import {track, attribution, markLeadSent} from './lead-utils.mjs';

const configNode = document.getElementById('naina-race-data');
if (configNode) initPromo(JSON.parse(configNode.textContent));

function initPromo(config) {
  const dialog = document.getElementById('naina-promo'), c = config.text;
  const $ = name => dialog.querySelector(`[data-nr-${name}]`);
  const app = dialog.querySelector('.nr-app');
  const video = $('video'), film = $('film'), canvas = $('canvas'), map = $('map'), road = $('road'), belt = $('belt');
  const banner = document.querySelector('[data-promo-banner]');
  const FPS = 30, DEADLINE_FRAME = 735;
  const frames = [1,65,120,175,435,480,510,585,635,705,735,976];
  const kinds = ['kit','out','ask','kit','kit','kit','kit','kit','kit','out','out','fin'];
  const times = frames.map(f => (f - 1) / FPS), N = times.length - 1;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const fmt = t => t.toFixed(1).replace('.', config.lang === 'en' ? '.' : ',');
  const text = (s, data={}) => Object.entries(data).reduce((out,[key,val])=>out.replaceAll(`{${key}}`,val),s);
  const storage = {
    get(key, local=false) {try{return (local?localStorage:sessionStorage).getItem(key);}catch{return null;}},
    set(key,value,local=false){try{(local?localStorage:sessionStorage).setItem(key,String(value));}catch{/* optional persistence */}},
  };
  const timeToX = t => {if(t <= times[0]) return 0;for(let i=0;i<N;i++) if(t<=times[i+1])return (i+(t-times[i])/(times[i+1]-times[i]))/N;return 1;};
  const xToTime = x => {const p=Math.max(0,Math.min(1,x))*N,i=Math.min(N-1,Math.floor(p));return times[i]+(p-i)*(times[i+1]-times[i]);};
  const drift = f => f - .85 * Math.sin(2*Math.PI*(f-.5))/(2*Math.PI);
  let state='idle', submittedAt=null, raceOutcome=null, anim=null, dragging=false, pending=null, seekBusy=false;
  let qs=0, ready=false, hasStarted=false, loaded3d=null, model3d=null, drawRaf=0, activeToken=0;
  let lastT=0, priorFocus=null, press=null, wasOverflow='', submitting=false, pendingStart=false;
  const form=$('form'), steps=[...form.querySelectorAll('[data-nr-step]')], go=$('go');
  const loadingText = {ru:'Загружаем видео…',en:'Loading video…',ka:'ვიდეო იტვირთება…'}[config.lang];

  frames.forEach((f,i)=>{
    const stop=document.createElement('div');stop.className='nr-stop';stop.dataset.kind=kinds[i];stop.style.left=`calc(14px + (100% - 28px) * ${i/N})`;
    const button=document.createElement('button');button.type='button';button.dataset.nrStop=i;button.disabled=true;button.setAttribute('aria-label',c.stages[i]);
    const dot=document.createElement('i');dot.setAttribute('aria-hidden','true');button.append(dot);stop.append(button);map.append(stop);
    const name=document.createElement('span');name.textContent=c.stages[i];belt.append(name);
  });
  const beltItems=[...belt.children];
  const drawBelt = t => {
    if(!belt.offsetWidth)return;
    let k=-1;for(let i=0;i<=N;i++)if(t>=times[i]-.001)k=i;
    if(calm.matches){beltItems.forEach((b,i)=>{const current=i===Math.max(0,k);b.style.visibility=current?'visible':'hidden';b.style.transform='translateX(-50%)';b.style.opacity=current?'1':'0';b.classList.toggle('mid',current);});return;}
    const stoppedAtBoundary=video.paused&&!anim&&k>=0&&Math.abs(t-times[k])<.04;
    const pos=t===0?0:stoppedAtBoundary?k:k<0?0:k>=N?N:Math.min(N,k+.5+drift((t-times[k])/(times[k+1]-times[k])));
    const gap=Math.min(170,belt.offsetWidth*.44);
    beltItems.forEach((b,i)=>{const d=i-pos,near=Math.abs(d)<2.2;b.style.visibility=near?'visible':'hidden';if(!near)return;b.style.transform=`translateX(calc(-50% + ${(d*gap).toFixed(1)}px))`;b.style.opacity=Math.max(0,1-Math.abs(d)/1.6).toFixed(3);b.classList.toggle('mid',Math.abs(d)<.5);});
  };
  const setState = s => {
    state=s;app.dataset.nrState=s;
    updateCount();
    const open=s==='done';road.tabIndex=open?0:-1;road.setAttribute('aria-disabled',String(!open));canvas.tabIndex=open?0:-1;
    map.querySelectorAll('[data-nr-stop]').forEach(b=>b.disabled=!open);
    $('hint').hidden=true;
    if(open && !loaded3d){
      loaded3d=import('./naina-race-3d.js?v=promo1').then(m=>m.createRaceModel({canvas,base:config.base,page:{video,FPS,getState:()=>state,stopAnim},isOpen:()=>dialog.open})).then(m=>{model3d=m;return m;}).catch(()=>{$('hint').textContent=c.threeError;$('hint').hidden=false;canvas.style.pointerEvents='none';return null;});
    }
  };
  const verdict = s => {$('verdict').textContent=s;$('verdict').hidden=false;};
  function draw(){
    const t=video.currentTime||0,x=timeToX(t);$('car').style.left=$('driven').style.width=`${x*100}%`;road.setAttribute('aria-valuenow',Math.round(x*100));
    let k=0;for(let i=0;i<=N;i++)if(t>=times[i]-.02)k=i;
    map.querySelectorAll('.nr-stop').forEach((el,i)=>el.classList.toggle('on',i===k));road.setAttribute('aria-valuetext',c.stages[k]);drawBelt(t);
    if(state==='race'||state==='over'){
      const f=t*FPS;$('built').textContent=f>=DEADLINE_FRAME?c.ready:text(c.built,{n:Math.floor(Math.min(1,f/DEADLINE_FRAME)*100)});$('timer').textContent=text(submittedAt!=null?c.yourTime:c.seconds,{t:fmt(submittedAt??t)});
      if(state==='race' && f>=DEADLINE_FRAME && submittedAt==null){setState('over');verdict(c.late);}
    }
    updateCount();
  }
  function loop(){if(!dialog.open)return;draw();drawRaf=requestAnimationFrame(loop);}
  function stopAnim(){if(anim){anim.cancel=true;anim=null;}video.pause();video.playbackRate=1;}
  function hide3d(){model3d?.hide();}
  function travel(target){
    stopAnim();hide3d();const from=video.currentTime,dist=target-from,me={cancel:false},token=activeToken;anim=me;
    if(calm.matches||Math.abs(dist)<.04){video.currentTime=target;draw();anim=null;return;}
    const dur=Math.min(1.4,.35+Math.abs(dist)*.06),start=performance.now();
    if(dist>0 && dist/dur<=16){
      const top=Math.max(1,dist/dur);video.playbackRate=top;video.play().catch(()=>{});
      const watch=()=>{if(me.cancel||token!==activeToken||!dialog.open)return;const want=Math.max(.5,Math.min(top,(target-video.currentTime)*5));if(Math.abs(want-video.playbackRate)>video.playbackRate*.15)video.playbackRate=want;if(video.currentTime>=target-.04||performance.now()-start>dur*1000+800){video.pause();video.playbackRate=1;video.currentTime=target;anim=null;}else requestAnimationFrame(watch);};requestAnimationFrame(watch);
    }else{
      const step=()=>{if(me.cancel||token!==activeToken||!dialog.open)return;const p=Math.min(1,(performance.now()-start)/(dur*1000)),ease=p<.5?2*p*p:1-(-2*p+2)**2/2;video.currentTime=from+dist*ease;if(p<1)video.addEventListener('seeked',step,{once:true});else anim=null;};step();
    }
  }
  async function resume(){const token=activeToken;if(model3d?.active)await model3d.back();if(token!==activeToken||!dialog.open)return;if(video.ended||video.currentTime>=video.duration-.05)video.currentTime=0;video.playbackRate=1;video.play().catch(()=>{});}
  const scrubTo=t=>{pending=t;if(!seekBusy){seekBusy=true;video.currentTime=pending;pending=null;}};
  video.addEventListener('seeked',()=>{seekBusy=false;if(pending!=null&&dragging)scrubTo(pending);draw();});
  const xFrom=e=>{const r=road.getBoundingClientRect();return(e.clientX-r.left)/r.width;};
  map.addEventListener('pointerdown',e=>{if(state!=='done'||e.target.closest('[data-nr-stop]'))return;dragging=true;stopAnim();hide3d();map.setPointerCapture(e.pointerId);scrubTo(xToTime(xFrom(e)));});
  map.addEventListener('pointermove',e=>{if(dragging)scrubTo(xToTime(xFrom(e)));});
  const release=e=>{if(!dragging)return;dragging=false;pending=null;travel(times[Math.round(timeToX(xToTime(xFrom(e)))*N)]);};
  map.addEventListener('pointerup',release);map.addEventListener('pointercancel',release);
  map.addEventListener('click',e=>{const b=e.target.closest('[data-nr-stop]');if(b&&state==='done')travel(times[+b.dataset.nrStop]);});
  road.addEventListener('keydown',e=>{if(state!=='done')return;const cur=Math.round(timeToX(video.currentTime)*N),to={ArrowRight:cur+1,ArrowLeft:cur-1,Home:0,End:N}[e.key];if(to==null)return;e.preventDefault();travel(times[Math.max(0,Math.min(N,to))]);});
  film.addEventListener('pointerdown',e=>{if(state!=='done'||!e.isPrimary||e.target.closest('button'))return;press={x:e.clientX,y:e.clientY,t:performance.now(),wasPlaying:!video.paused&&!anim};stopAnim();},true);
  film.addEventListener('pointerup',e=>{if(!press||state!=='done')return;const tap=Math.hypot(e.clientX-press.x,e.clientY-press.y)<8&&performance.now()-press.t<350;if(tap&&!press.wasPlaying)resume();press=null;},true);
  film.addEventListener('pointercancel',()=>press=null);
  canvas.addEventListener('keydown',e=>{if(state==='done'&&(e.key===' '||e.key==='Enter')){e.preventDefault();video.paused?resume():stopAnim();}});

  const setReady=()=>{ready=true;go.disabled=false;go.textContent=c.start;$('video-error').hidden=true;if(pendingStart&&dialog.open)beginRace(false);};
  video.addEventListener('canplay',setReady);
  video.addEventListener('error',()=>{ready=false;go.disabled=true;$('video-error').hidden=false;});
  $('retry').addEventListener('click',()=>{$('video-error').hidden=true;go.textContent=loadingText;video.load();});
  const focusStep=()=>{if(dialog.open)(steps[qs].querySelector('input:checked')||steps[qs].querySelector('input,button')||steps[qs]).focus({preventScroll:true});};
  function updateCount(){
    const remaining=4-qs;
    const eligible=config.promo.forAll===true||!hasStarted||(state==='race'&&video.currentTime*FPS<DEADLINE_FRAME);
    const key=eligible?'count':'leftCount';
    const message=remaining>0?text(c[remaining===1?key+'One':key],{n:remaining}):c.done;
    if($('count').textContent!==message)$('count').textContent=message;
  }
  function showStep(i,focus=true){qs=i;steps.forEach((el,j)=>el.hidden=j!==i);updateCount();$('prev').hidden=i===0||i===4;form.querySelectorAll('.nr-qdots i').forEach((el,j)=>el.classList.toggle('on',j<=i));$('error').textContent='';if(focus){focusStep();if(i<4)track('promo_step',{page:'naina-race',form:'race',step:i+1,question:['goal','place','priority','contact'][i]});}}
  function check(i){if(i===0)return!!form.querySelector('[name=goal]:checked')||c.goalError;if(i===1){const input=form.elements.place,ok=input.value.trim().length>=2;input.setAttribute('aria-invalid',String(!ok));return ok||c.placeError;}if(i===2)return!!form.querySelector('[name=priority]:checked')||c.priorityError;if(i===3){const input=form.elements.phone,ok=(input.value.match(/\d/g)||[]).length>=7;input.setAttribute('aria-invalid',String(!ok));return ok||c.phoneError;}return true;}
  function next(){const result=check(qs);if(result!==true){$('error').textContent=result;focusStep();return;}if(qs===0&&!hasStarted)beginRace(false);showStep(Math.min(3,qs+1));}
  function beginRace(focus=true){
    if(hasStarted)return;
    if(!ready){pendingStart=true;return;}pendingStart=false;hasStarted=true;lastT=0;setState('race');video.currentTime=0;video.playbackRate=1;$('verdict').hidden=true;
    const playToken=activeToken;
    video.play().then(()=>{if(playToken===activeToken&&dialog.open&&focus)focusStep();}).catch(()=>{if(playToken!==activeToken||!dialog.open)return;hasStarted=false;setState('idle');$('video-error').hidden=false;});
    track('quote_start',{page:'naina-race',form:'race',model:'naina'});
  }
  go.addEventListener('click',()=>beginRace());
  video.addEventListener('pause',()=>{if(dialog.open&&(state==='race'||state==='over')&&!video.ended)video.play().catch(()=>{});});
  video.addEventListener('timeupdate',()=>{if(state==='race'||state==='over'){if(Math.abs(video.currentTime-lastT)>1.5)video.currentTime=lastT;lastT=video.currentTime;}draw();});
  video.addEventListener('ended',()=>{if(state==='race'&&submittedAt==null)verdict(c.late);if(dialog.open){setState('done');$('verdict').hidden=true;draw();}});
  video.addEventListener('contextmenu',e=>{if(state!=='done')e.preventDefault();});

  form.querySelectorAll('[data-nr-next]').forEach(b=>b.addEventListener('click',next));
  form.addEventListener('keydown',e=>{if(e.key==='Enter'&&qs<3&&e.target.tagName==='INPUT'){e.preventDefault();if(qs===1)next();}});
  form.querySelectorAll('.nr-goals,.nr-priorities').forEach(group=>{
    group.addEventListener('change',()=>next());
    group.addEventListener('click',event=>{if(!event.target.closest('.nr-choice'))return;const origin=qs;setTimeout(()=>{if(dialog.open&&qs===origin&&group.querySelector('input:checked'))next();},0);});
  });$('prev').addEventListener('click',()=>showStep(Math.max(0,qs-1)));
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(submitting)return;for(let i=0;i<4;i++){const result=check(i);if(result!==true){showStep(i);$('error').textContent=result;return;}}
    submittedAt=hasStarted?(state==='done'?Math.max(lastT,video.duration||0):video.currentTime):null;const outcome=!hasStarted?'not started':state==='race'&&submittedAt*FPS<DEADLINE_FRAME?'won':'late';
    const eligible=outcome==='won'||config.promo.forAll===true;
    const data={...Object.fromEntries(new FormData(form)),page:'naina-race',lang:config.lang,form:'race',url:location.href,model:'naina-5x5',race:outcome,seconds:submittedAt,promo:eligible?(config.promo.code||''):'',...attribution()};
    const submitToken=activeToken;
    track('quote_submit',{page:'naina-race',form:'race',model:'naina',race:outcome,seconds:submittedAt});
    if(!config.endpoint && !config.whatsapp){$('error').textContent=c.unavailable;return;}
    submitting=true;const button=$('submit');button.disabled=true;button.textContent=c.sending;
    let sent=false,waUrl='';
    if(config.endpoint){
      try{const response=await fetch(config.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!response.ok)throw Error('Rejected');sent=true;markLeadSent();track('lead',{page:'naina-race',form:'race',model:'naina',race:outcome});}
      catch{if(submitToken===activeToken&&dialog.open)$('error').textContent=c.sendError;return;}
      finally{submitting=false;button.disabled=false;button.textContent=c.send;}
      if(submitToken!==activeToken||!dialog.open)return;
    }
    else if(config.whatsapp){const message=[c.model,`${c.phone}: ${data.phone}`,`${c.place}: ${data.place}`,`${c.goal}: ${c.goals[['personal','rental','hospitality','resale','investment'].indexOf(data.goal)]}`,`${c.priority}: ${c.priorities[['speed','budget','quality'].indexOf(data.priority)]}`,data.name?`${c.name}: ${data.name}`:'',`race: ${outcome}`,data.promo?`promo: ${data.promo}`:'',location.href].filter(Boolean).join('\n');waUrl=`https://wa.me/${config.whatsapp.replace(/\D/g,'')}?text=${encodeURIComponent(message)}`;window.open(waUrl,'_blank','noopener');track('contact_whatsapp',{page:'naina-race',form:'race',model:'naina',race:outcome});}
    submitting=false;button.disabled=false;button.textContent=c.send;raceOutcome=outcome;
    const prize=config.promo.discount?text(c.wonDiscount,{t:fmt(data.seconds||0),d:config.promo.discount}):text(c.won,{t:fmt(data.seconds||0)});
    $('thanks').textContent=sent?(eligible?prize:c.thanks):c.waOpen;
    $('thanks-text').textContent=sent?c.thanksText:c.wa;
    if(sent&&eligible){verdict(prize);if(config.promo.code){$('code').hidden=false;$('code').textContent=text(c.code,{code:config.promo.code});$('copy').hidden=false;}}
    if(waUrl){$('wa').hidden=false;$('wa').href=waUrl;}
    showStep(4);banner.hidden=true;
  });
  $('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(config.promo.code);$('copy').textContent=c.copied;track('promo_copy',{page:'naina-race'});}catch{$('copy').textContent=c.copyError;}});
  const anotherDialog=()=>!!document.querySelector('dialog[open]:not(#naina-promo)');
  function open(source,trigger){
    if(dialog.open||anotherDialog())return;priorFocus=trigger||document.activeElement;activeToken++;
    if(state!=='done'||!hasStarted){setState('idle');submittedAt=null;lastT=0;hasStarted=false;pendingStart=false;raceOutcome=null;video.currentTime=0;$('verdict').hidden=true;showStep(0,false);}
    banner.hidden=true;wasOverflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.showModal();
    if(!video.hasAttribute('src')){go.disabled=true;go.textContent=loadingText;video.src=config.base+'naina-timelapse.mp4';video.preload='auto';video.load();}else if(video.readyState>=3)setReady();
    loop();track('promo_open',{source,page:'naina-race'});go.focus({preventScroll:true});
  }
  // Phone keyboards shrink only the visual viewport: size the dialog to it and keep the step's button in view.
  const vv=window.visualViewport;
  const fitViewport=()=>{if(!vv||!dialog.open)return;dialog.style.setProperty('--nr-vvh',vv.height+'px');dialog.style.setProperty('--nr-vvt',vv.offsetTop+'px');
    const active=document.activeElement;if(active?.matches?.('.nr-quiz input:not([type=radio])')){const step=active.closest('.nr-step');const action=step?.querySelector('.nr-next,[data-nr-submit]');requestAnimationFrame(()=>{(action&&action.getBoundingClientRect().bottom>active.getBoundingClientRect().bottom?action:active).scrollIntoView({block:'nearest'});});}};
  vv?.addEventListener('resize',fitViewport);vv?.addEventListener('scroll',fitViewport);
  form.addEventListener('focusin',()=>setTimeout(fitViewport,300));
  $('close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{dialog.style.removeProperty('--nr-vvh');dialog.style.removeProperty('--nr-vvt');activeToken++;pendingStart=false;setState(state==='done'?'done':'idle');stopAnim();hide3d();cancelAnimationFrame(drawRaf);document.body.style.overflow=wasOverflow;press=null;dragging=false;pending=null;priorFocus?.focus?.({preventScroll:true});});
  document.addEventListener('click',e=>{const trigger=e.target.closest('[data-promo-open]');if(trigger){e.preventDefault();open(trigger.dataset.promoOpen||'menu',trigger);}});
  // Seeing the teaser is analytics, not a dismissal. Temporary modal/form blocking must be reversible.
  const campaign=String(config.promo.revision||'banner-30s-v2');
  const dismissalKey=`ghge-promo:${campaign}:dismissed-at`,viewKey=`ghge-promo:${campaign}:view-recorded`;
  let elapsed=0,last=performance.now(),foreground=!document.hidden,dismissedThisLoad=false,leadSentThisLoad=false,viewRecorded=!!storage.get(viewKey);
  const accrueForeground=()=>{const now=performance.now();if(foreground)elapsed+=now-last;last=now;};
  document.addEventListener('visibilitychange',()=>{accrueForeground();foreground=!document.hidden;if(document.hidden){hide3d();cancelAnimationFrame(drawRaf);}else if(dialog.open){loop();if((state==='race'||state==='over')&&!video.ended)video.play().catch(()=>{});}});
  const suppressed=()=>{
    if(dismissedThisLoad||leadSentThisLoad)return true;
    if(storage.get('ghge-lead-sent')||Date.now()-Number(storage.get('ghge-lead-sent-at',true)||0)<30*86400000)return true;
    if(Date.now()-Number(storage.get(dismissalKey,true)||0)<7*86400000)return true;
    return false;
  };
  const blocked=()=>document.hidden||!!document.querySelector('dialog[open],.navdrop[open]')||document.documentElement.classList.contains('cp-lock')||!!document.activeElement?.matches('input:not([type=checkbox],[type=radio],[type=range],[type=button],[type=submit]),select,textarea,[contenteditable=true]');
  const delay=Math.max(15000,Number(config.promo.delayMs)||30000);
  const syncBanner=()=>{
    // Calculator page: the teaser waits for the first finished calculation instead of the timer.
    const ready=document.body.dataset.promoAfter?document.body.dataset.promoReady==='true':elapsed>=delay;
    const show=ready&&!suppressed()&&!blocked();
    if(banner.hidden===show)banner.hidden=!show;
    if(show&&!viewRecorded){viewRecorded=true;storage.set(viewKey,'1');track('promo_banner_view',{source:'timer',page:document.body.dataset.page||'index',campaign});}
  };
  setInterval(()=>{accrueForeground();syncBanner();},1000);
  document.querySelector('[data-promo-dismiss]').addEventListener('click',()=>{dismissedThisLoad=true;storage.set(dismissalKey,Date.now(),true);syncBanner();track('promo_banner_close',{page:'naina-race',campaign});});
  new MutationObserver(syncBanner).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','data-promo-ready']});
  document.addEventListener('focusin',syncBanner);
  document.addEventListener('focusout',()=>setTimeout(syncBanner,0));
  document.addEventListener('ghge:lead-sent',()=>{leadSentThisLoad=true;syncBanner();});
  calm.addEventListener('change',()=>draw());
  showStep(0,false);setState('idle');
  if(location.hash==='#naina-promo')open('menu');
}
