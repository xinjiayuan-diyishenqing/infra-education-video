'use strict';
(() => {
const $ = id => document.getElementById(id);
const all = selector => Array.from(document.querySelectorAll(selector));
const v = $('screen');
const films = JSON.parse($('catalog').textContent);
const {roadmap,domainsMeta} = films[0];
const names = ['硬件','编译','算子','通信','训练','推理'];
const fps = 30;
const rates = [.5,.75,1,1.25,1.5,2];
const pad = n => String(n).padStart(2,'0');
const time = t => pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
const chapterTime = t => time(t)+(t%1 ? '.5' : '');
const precise = t => {
  const ms=Math.round(t*1000);
  return time(ms/1000)+'.'+String(ms%1000).padStart(3,'0');
};
const domain = id => domainsMeta.find(d => d.id===id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width:870px)');
const motion = () => reduced.matches ? 'instant':'smooth';
const paths = {
  wide:'M3 5h18v14H3z',tall:'M6 2h12v20H6z',
  cube:'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  orbit:'M10 12a2 2 0 1 0 4 0 2 2 0 0 0-4 0M4 16C-1 4 15-3 20 8M20 8C26 20 8 27 4 16ZM4 13C-5 24 9 18 14 15S28 3 19 7',
  play:'M6 3.6v16.8L20 12Z', pause:'M6 4h4v16H6zm8 0h4v16h-4z',
  back:'M19 4 7 12l12 8zM4 4v16',next:'M5 4l12 8-12 8zM20 4v16',
  done:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M7 12l3 3 7-7',
  volume:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  silent:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  full:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  shrink:'M4 9h5V4m6 0v5h5M4 15h5v5m11-5h-5v5',
  repeat:'M3 11V9a4 4 0 0 1 4-4h12m-3-3 3 3-3 3M21 13v2a4 4 0 0 1-4 4H5m3-3-3 3 3 3',
  link:'M9 14l6-6M7 10l-3 3a5 5 0 0 0 7 7l3-3m-4-10 3-3a5 5 0 0 1 7 7l-3 3',
  keys:'M2 5h20v14H2zM6 15h12M5 9h1m3 0h1m4 0h1m3 0h1M5 12h1m3 0h1m4 0h1m3 0h1',
  star:'M12 2l3 6.6 7 1-5 5 1.2 7L12 18.3l-6.2 3.3 1.2-7-5-5 7-1z',
  book:'M12 6Q7 3 2 5v15q5-2 10 0 5-2 10 0V5q-5-2-10 1v14',
  target:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M10 8v8m4-8v8',
  search:'M3 10a7 7 0 1 0 14 0 7 7 0 0 0-14 0M15 15l6 6',
  copy:'M8 8h12v13H8zM5 16H3V3h12v2',arrow:'M5 19 19 5M7 5h12v12',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',x:'M5 5l14 14M5 19 19 5',plus:'M4 12h16M12 4v16'
};
function icon(name,container=document.createElement('i')) {
  container.dataset.i=name;
  container.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"'+
    (['play','pause','star'].includes(name)?' fill="currentColor"':'')+'/></svg>';
  return container;
}
all('[data-i]').forEach(node=>icon(node.dataset.i,node));
const node = (tag,cls='',text='') => {
  const n=document.createElement(tag);
  if (cls) n.className=cls;
  n.textContent=text; return n;
};
function button(label,action,cls='') {
  const b=node('button',cls,label);
  b.onclick=action;
  return b;
}
function dot(id) {
  const d=node('span','dot');
  d.style.setProperty('--domain',domain(id).color);
  d.title=domain(id).name;
  return d;
}
const mark=(el,value,attribute='pressed')=>el.setAttribute('aria-'+attribute,String(value));
let toastId;
function message(text) {
  $('toast').textContent=text; $('toast').hidden=false;
  clearTimeout(toastId);
  toastId=setTimeout(()=>$('toast').hidden=true,2800);
}

// Local media is the source of truth. A saved time is a suggestion, never an autoplay.
const key='infra.education.room.3';
let saved;
try { saved=JSON.parse(localStorage.getItem(key)); } catch {}
if (!saved || typeof saved!=='object'|| Array.isArray(saved)) saved={};
if (!rates.includes(saved.speed)) saved.speed=1;
if (!saved.history || typeof saved.history!=='object'||Array.isArray(saved.history)) saved.history={};
for (const ep of films) {
  const record=saved.history[ep.slug];
  if (!record || typeof record!=='object' || !Number.isFinite(record.time) || record.time<0 || record.time>ep.duration)
    saved.history[ep.slug]={time:0};
}
const record = ep => saved.history[ep.slug];
let noStorage=false;
function persist(){
  try {localStorage.setItem(key,JSON.stringify(saved));}
  catch {if(!noStorage) message('浏览器未允许保存，进度仅在本页保留。'); noStorage=true;}
}
let current=-1,film,vertical=false,ready=false,pending=0,started=false;
let a=null,b=null,frameId=0,lastSaved=0,autoTimer=0;
let activeCue=-1,activeChapter=-1,follow=true,reading='text';
const playlist=films.map((ep,i)=>{
  const row=button('',()=>select(i,vertical), 'episode');
  row.dataset.slug=ep.slug; row.title=ep.title;
  const thumb=node('span','thumb'),img=node('img');
  img.src=ep.thumb; img.alt=''; img.width=640;img.height=360;
  thumb.append(img,node('em'));
  const copy=node('span','epcopy'),meta=node('span','epmeta');
  const tick=icon('done');tick.className='done-mark';tick.setAttribute('aria-label','已看完');
  meta.append(pad(i+1),...ep.domains.map(dot),tick,node('span','time',time(ep.duration)));
  copy.append(meta,node('strong','',ep.short));
  row.append(thumb,copy);$('episodes').append(row);return row;
});
function updateRecord(i) {
  const ep=films[i],item=record(ep);
  playlist[i].classList.toggle('done',!!item.done);
  playlist[i].querySelector('em').style.width=(item.done?100:item.time/ep.duration*100)+'%';
  $('watched').textContent='已看完 '+films.filter(f=>record(f).done).length+' / '+films.length+' 集';
}
films.forEach((_,i)=>updateRecord(i));
function saveTime(force=false) {
  if(!film || !started || !ready || v.ended || v.seeking) return;
  if(!force && performance.now()-lastSaved < 950) return;
  lastSaved=performance.now();
  record(film).time=v.currentTime;
  updateRecord(current);persist();
}
window.addEventListener('pagehide',()=>saveTime(true));
document.addEventListener('visibilitychange',()=>{if (document.hidden) saveTime(true);});
function alignSelected(animated=true) {
  if (!mobile.matches || $('list').hidden) return;
  const rail=$('episodes'),item=playlist[current];
  rail.scrollTo({left:item.getBoundingClientRect().left-rail.getBoundingClientRect().left+
      rail.scrollLeft+(item.offsetWidth-rail.clientWidth)/2,behavior:animated?motion():'instant'});
}
window.addEventListener('resize',()=>alignSelected(false));
function revealStage(){
  if ($('stage').getBoundingClientRect().top < -30)
    $('stage').scrollIntoView({block:'start',behavior:motion()});
}
function select(index,tall,at=0,auto=false) {
  const same=index===current;
  if(same && tall===vertical) {revealStage();return;}
  saveTime(true);
  const playing=auto || (same && !v.paused && !v.ended);
  const resumeFrame=same && started && !v.ended ? (ready ? v.currentTime : pending) : at;
  stopNext();
  ready=false;v.pause();cancelAnimationFrame(frameId);
  $('scrub').max=films[index].duration*fps-1;
  $('length').textContent=time(films[index].duration);
  current=index;film=films[index];vertical=!!tall;
  saved.slug=film.slug;saved.vertical=vertical;persist();
  pending=resumeFrame;
  started=pending>0 || playing;
  $('stage').classList.toggle('vertical',vertical);
  mark($('wide'),!vertical);mark($('tall'),vertical);
  $('error').hidden=true;
  const path='./'+film.slug+'/',suffix=vertical?'-vertical':'';
  $('save').href=path+'film'+suffix+'.mp4';
  $('save').download=film.slug+suffix+'.mp4';
  $('save').querySelector('span').textContent=(vertical?'竖屏':'横屏')+' MP4';
  $('cover').href=path+'cover'+suffix+'.png';$('cover').download=film.slug+suffix+'.png';
  $('srt').href=path+'captions.srt';$('srt').download=film.slug+'.srt';
  v.setAttribute('aria-label',film.title);
  v.controls=false;
  if(started) v.removeAttribute('poster'); else v.poster=$('cover').href;
  v.onloadedmetadata=()=>{
    ready=true;
    v.playbackRate=saved.speed;
    if (pending>0) v.currentTime=pending;
    update(pending);
  };
  v.src=$('save').href;v.playbackRate=saved.speed;
  const pos=record(film).time;
  $('resume').hidden=started || pos<1 || pos>=film.duration-1;
  $('resume').textContent='从 '+time(pos)+' 继续播放';
  $('ended').hidden=true;
  activeCue=activeChapter=-1;
  if (!same) {
    setLoop(null,null);
    $('number').textContent='EP '+pad(current+1);
    $('domains').replaceChildren(...film.domains.map(id=>{
      const s=node('span');s.append(dot(id),domain(id).name);return s;
    }));
    document.documentElement.style.setProperty('--accent',domain(film.domains[0]).color);
    document.title=film.title+' · Infra Education';
    $('title').textContent=film.title;
    $('intro').textContent=film.description;
    for(const id of ['articleLink','endArticle'])$(id).setAttribute('href',film.article);
    for(const id of ['labLink','endLab'])$(id).setAttribute('href',film.lab);
    playlist.forEach((row,i)=>mark(row,i===index));
    all('#stars button').forEach((row,i)=>row.classList.toggle('current',film.domains.includes(domainsMeta[i].id)));
    fillChapters();fillQuiz();fillTranscript();fillSources();
    requestAnimationFrame(()=>alignSelected(index!==0));
  }
  update(pending);
  playState(false);
  if(playing) play();
}
function showPicture(){
  started=true;v.removeAttribute('poster');
  $('resume').hidden=true;
  $('ended').hidden=true;
  stopNext();
}
function play() {
  showPicture();
  v.play().catch(e=>{
    if(e.name==='NotAllowedError') message('请点播放继续');
    else if(e.name!=='AbortError') $('error').hidden=false;
  });
}
function togglePlay() {
  if(!v.paused) v.pause();
  else if(v.ended) seek(0,true);
  else play();
}
function seek(t,run=false) {
  showPicture();
  if(!run) playState(false);
  t=Math.min(film.duration-1/fps,Math.max(0,t));
  if(!run) v.pause();
  pending=t;
  if(ready) v.currentTime=t;
  update(t);
  if(run) play();
}
function chapterAt(t) {return Math.max(0,film.chapters.findLastIndex(([s])=>t>=s-1e-6));}
function fillChapters() {
  const starred=chapterAt(film.quiz.at);
  $('chapters').replaceChildren();$('ticks').replaceChildren();
  film.chapters.forEach(([start,title],j)=>{
    const row=button('',()=>{seek(start,true);revealStage();},'jump');
    row.append(node('time','',chapterTime(start)),title);
    if (j===starred) row.append(icon('star'));
    $('chapters').append(row);
    if(j){const tick=node('b');tick.style.left=(100*start/film.duration)+'%';$('ticks').append(tick);}
  });
}
function update(t) {
  $('scrub').value=Math.round(t*fps);
  $('track').style.setProperty('--played',(100*t/film.duration)+'%');
  $('stamp').textContent=time(t);
  const frame=Math.min(Math.floor(t*fps+.0001),film.duration*fps-1);
  $('stamp').title='第 '+frame+' 帧';
  $('frameLabel').textContent='f'+String(frame).padStart(4,'0');
  $('scrub').setAttribute('aria-valuetext',time(t)+' / '+time(film.duration));
  const chapter=chapterAt(t);
  if (chapter!==activeChapter) {
    activeChapter=chapter;
    all('.jump').forEach((row,i)=>mark(row,i===chapter,'current'));
  }
  const idx=film.captions.findLastIndex(c=>Math.round(c.start*fps)<=Math.floor(t*fps+.0001));
  if (activeCue!==idx) {activeCue=idx;highlight();}
}
function tick() {
  if(!ready || v.paused) return;
  if(b!==null && !v.seeking && v.currentTime>=b) v.currentTime=a;
  update(v.currentTime); saveTime();
  frameId=requestAnimationFrame(tick);
}
function playState(playing) {
  const label=playing?'暂停':started?'播放':'播放本集';
  $('stage').classList.toggle('playing',playing);
  $('start').replaceChildren(icon(playing?'pause':'play'),node('span','',label));
  $('start').setAttribute('aria-label',label);
}
v.addEventListener('play',()=>{showPicture();playState(true);});
v.addEventListener('playing',()=>{cancelAnimationFrame(frameId);tick();});
v.addEventListener('pause',()=>{playState(false);saveTime(true);});
v.addEventListener('seeked',()=>{if(ready){update(v.currentTime);saveTime(true);}});
v.addEventListener('timeupdate',()=>{
  if(!ready) return;
  if(b!==null&&!v.seeking&&!v.paused&&v.currentTime>=b) v.currentTime=a;
  if(v.paused || document.hidden) update(v.currentTime);
  saveTime();
});
v.addEventListener('error',()=>{if(v.error) $('error').hidden=false;});
$('start').onclick=v.onclick=togglePlay;
$('resume').onclick=()=>seek(record(film).time,true);
$('scrub').oninput=()=>seek(Number($('scrub').value)/fps,!v.paused);
function step(n) {seek((Math.floor(v.currentTime*fps+.0001)+n)/fps);}
$('prevFrame').onclick=()=>step(-1);
$('nextFrame').onclick=()=>step(1);
$('wide').onclick=()=>select(current,false);
$('tall').onclick=()=>select(current,true);
$('mute').onclick=()=>{v.muted=!v.muted;};
v.addEventListener('volumechange',()=>{
  $('mute').replaceChildren(icon(v.muted?'silent':'volume'));
  $('mute').setAttribute('aria-label',v.muted?'取消静音':'静音');mark($('mute'),v.muted);
});
async function fullscreen(){
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if ($('stage').requestFullscreen) await $('stage').requestFullscreen();
    else if(v.webkitEnterFullscreen) v.webkitEnterFullscreen();
    else message('当前浏览器不支持全屏');
  } catch {message('当前窗口无法切换全屏');}
}
$('full').onclick=fullscreen;
document.addEventListener('fullscreenchange',()=>{
  $('full').replaceChildren(icon(document.fullscreenElement?'shrink':'full'));
});

function setRate(rate) {
  saved.speed=rate;v.playbackRate=rate;
  all('#speeds button').forEach(b=>mark(b,Number(b.dataset.rate)===rate));
  persist();
}
for(const rate of rates){
  const btn=button(rate+'×',()=>setRate(rate));
  btn.dataset.rate=rate;
  mark(btn,saved.speed===rate);
  $('speeds').append(btn);
}
function setLoop(start,end) {
  a=start;b=end;
  $('clearAB').disabled=a===null;
  mark($('setA'),a!==null);mark($('setB'),b!==null);
  $('loopMark').hidden=a===null;
  $('abStatus').textContent=a===null?'':'A '+precise(a)+(b!==null?'　→　B '+precise(b)+'　循环中':'　请选择更晚的 B 点');
  if(a!==null) {
    $('loopMark').style.left=a/film.duration*100+'%';
    $('loopMark').style.width=((b??a)-a)/film.duration*100+'%';
  }
}
$('setA').onclick=()=>setLoop(v.currentTime,null);
$('setB').onclick=()=>{
  if(a===null) return message('请先设定循环起点 A');
  if(v.currentTime-a<1/fps-.0001) return message('B 点至少要比 A 点晚一帧');
  setLoop(a,v.currentTime);
  seek(a,!v.paused);
};
$('clearAB').onclick=()=>setLoop(null,null);

function fillQuiz() {
  const q=film.quiz;
  $('quizTime').textContent=time(q.at);
  $('question').textContent=q.question;
  $('quiz').hidden=true;
  $('feedback').replaceChildren();
  $('answers').replaceChildren(...q.choices.map((label,i)=>{
    const opt=button('',()=>answer(i),'answer');
    opt.append(node('b','',String.fromCharCode(65+i)),label);
    mark(opt,false);
    return opt;
  }));
  if(Number.isInteger(record(film).answer)) answer(record(film).answer);
}
function answer(i) {
  const q=film.quiz;
  if(!q.choices[i]) return;
  const right=q.correct===i;
  const fb=$('feedback');
  fb.classList.toggle('right',right);
  fb.replaceChildren(node('strong','',q.feedback[i]),q.explanation);
  all('#answers button').forEach((n,j)=>{
    mark(n,i===j);n.classList.toggle('right',right&&i===j);
  });
  record(film).answer=i;
  persist();
}
$('jumpThink').onclick=()=>{
  setLoop(null,null);seek(film.quiz.at);
  $('quiz').hidden=false;
  // Show the pause frame and the question together whenever the viewport permits.
  const top=$('stage').getBoundingClientRect().top;
  const bottom=$('think').getBoundingClientRect().bottom;
  if (bottom>innerHeight || top<0) {
    const offset=Math.max(top-8,bottom-innerHeight+14);
    const limit=$('picture').getBoundingClientRect().height*.33;
    window.scrollBy({top:Math.min(offset,top+limit),behavior:motion()});
  }
};
function tab(id) {
  for(const b of all('[role=tab]')) {
    const active=b.id==='tab-'+id;
    mark(b,active,'selected');
    b.tabIndex=active?0:-1;
    $(b.getAttribute('aria-controls')).hidden=!active;
  }
  if(id==='episodes') alignSelected(false);
  if(id==='script') highlight(true);
}
for(const el of all('[role=tab]')) {
  el.onclick=()=>tab(el.id.slice(4));
  el.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();e.stopPropagation();
    const group=all('[role=tab]');
    const target=group[(group.indexOf(el)+(e.key==='ArrowRight'?1:2))%3];
    target.click();target.focus();
  };
}
function openTab(id) {
  tab(id);
  $('tab-'+id).scrollIntoView({behavior:motion(),block:'start'});
}
$('readScript').onclick=()=>{setReading('narration');openTab('script');};
$('readSource').onclick=()=>openTab('sources');
$('story').onclick=()=>{setReading('direction');openTab('script');};
function setReading(mode){
  reading=mode;
  all('[data-mode]').forEach(b=>mark(b,b.dataset.mode===mode));
  applySearch();
}
all('[data-mode]').forEach(b=>{b.onclick=()=>setReading(b.dataset.mode);});
function highlight(immediate=false) {
  const rows=all('.cue');
  rows.forEach((n,j)=>mark(n,j===activeCue,'current'));
  const box=$('transcript'),row=rows[activeCue];
  if(!row||row.hidden||$('script').hidden||!follow||$('search').value) return;
  const y=row.getBoundingClientRect().top-box.getBoundingClientRect().top;
  if(immediate || y<15 || y+row.clientHeight>box.clientHeight-28) {
    box.scrollTo({top:box.scrollTop+y-(box.clientHeight-row.clientHeight)*.4,behavior:immediate?'instant':motion()});
  }
}
function fillTranscript(){
  const box=$('transcript');
  $('search').value='';
  box.replaceChildren(...film.captions.map(c=>{
    const row=button('',()=>{seek(Math.round(c.start*fps)/fps,true);revealStage();},'cue');
    row.dataset.start=c.start;
    row.append(node('time','',time(c.start)),node('span'));
    return row;
  }));
  applySearch();
}
function applySearch(){
  const q=$('search').value.trim().toLowerCase();
  let count=0;
  all('.cue').forEach((row,i)=>{
    const text=film.captions[i][reading].replaceAll('\n',' ');
    const ix=text.toLowerCase().indexOf(q);
    row.hidden=ix<0;
    if(ix>=0) count++;
    const copy=row.querySelector('span');
    if(ix>=0 && q) copy.replaceChildren(text.slice(0,ix),node('mark','',text.slice(ix,ix+q.length)),text.slice(ix+q.length));
    else copy.textContent=text;
  });
  $('noMatches').hidden=count>0;
  $('transcript').scrollTop=0;highlight(true);
}
$('search').oninput=applySearch;
$('follow').onclick=()=>{follow=!follow;mark($('follow'),follow);highlight(true);};
function fillSources() {
  $('evidence').replaceChildren(...film.sources.map((card,i)=>{
    const details=node('details');
    details.open=!i;
    const urls=card.links.map(link=>{
      const a=node('a','',link.title+' ↗');a.href=link.url;a.target='_blank';a.rel='noopener noreferrer';return a;
    });
    details.append(node('summary','',card.title),...card.paragraphs.map(p=>node('p','',p)),...urls);
    return details;
  }));
  $('evidence').scrollTop=0;
}
async function copy(text,hint){
  try {
    await navigator.clipboard.writeText(text);
    message(hint);
  } catch {
    const field=$('clipboard').querySelector('textarea');
    field.value=text;$('clipboard').showModal();field.select();
  }
}
$('copyLink').onclick=()=>{
  const url=new URL(location.href);
  url.search='';url.hash='';
  url.searchParams.set('episode',film.slug);
  url.searchParams.set('t',String(Number(v.currentTime.toFixed(6))));
  if(vertical) url.searchParams.set('vertical','1');
  copy(url.href,'已复制当前时间码链接');
};
$('copyNotes').onclick=()=>{
  const lines=film.captions.filter((_,i)=>!$('transcript').children[i].hidden);
  if(!lines.length) return message('没有匹配的字幕');
  copy([film.title,...lines.map(c=>'['+precise(c.start)+'] '+c[reading].replaceAll('\n',' '))].join('\n'),'已复制 '+lines.length+' 句笔记');
};

function stopNext() {
  clearInterval(autoTimer);autoTimer=0;
}
v.addEventListener('ended',()=>{
  if (b!==null) return seek(a,true);
  stopNext();
  record(film).time=0;record(film).done=true;
  persist();updateRecord(current);update(film.duration);
  $('ended').hidden=false;
  const next=films[current+1];
  $('cancelNext').hidden=!next;
  if(!next) {$('endNext').textContent='已到最后一集。下方路线图可以回看重点。';return;}
  let seconds=5;
  function count() {$('endNext').textContent=seconds+' 秒后播放下一集 · '+next.short;}
  count();
  autoTimer=setInterval(()=>{
    if(document.hidden) return;
    if(--seconds<=0) select(current+1,vertical,0,true);
    else count();
  },1000);
});
$('cancelNext').onclick=()=>{
  stopNext();$('endNext').textContent='已取消自动连播';$('cancelNext').hidden=true;
};
$('again').onclick=()=>seek(0,true);

function filter(id) {
  all('#filters button').forEach(btn=>mark(btn,btn.dataset.domain===id));
  all('.route').forEach((item,i)=>item.hidden=!!id&&!roadmap[i].domains.includes(id));
  $('resetMap').textContent=id?'显示全部':'全部剧集';
}
$('resetMap').onclick=()=>filter('');
function moduleLink(href,text) {
  const a=node('a','',text);a.setAttribute('href',href);a.dataset.module='';return a;
}
domainsMeta.forEach((d,i)=>{
  const btn=button(names[i],()=>{
    filter(d.id);
    $('roadmap').scrollIntoView({behavior:motion()});
  });
  btn.title=d.name;btn.setAttribute('aria-label','查看'+d.name+'路线');
  btn.style.setProperty('--domain',d.color);
  $('stars').append(btn);
  const f=button('',()=>filter(f.getAttribute('aria-pressed')==='true'?'':d.id));
  f.style.setProperty('--domain',d.color);
  f.dataset.domain=d.id;
  f.append(dot(d.id),d.name);
  $('filters').append(f);
});
roadmap.forEach((ep,i)=>{
  const row=node('details','route');
  row.style.setProperty('--domain',domain(ep.domains[0]).color);
  const summary=node('summary'),idx=films.findIndex(f=>f.slug===ep.slug);
  summary.append(node('span','seq',pad(i+1)),node('strong','',ep.title),node('small','',idx>=0?'02:15':'制作预告'),icon('plus'));
  const text=node('div'),links=node('nav');
  text.append(node('h3','',ep.question),node('p','',ep.scene),node('p','',ep.pause));
  if(idx>=0) {
    links.append(button('播放本集',()=>{
      select(idx,vertical);seek(0,true);
      $('stage').scrollIntoView({behavior:motion()});
    }),moduleLink(ep.article,'图文讲义'),moduleLink(ep.lab,'3D 实验'));
  } else {
    links.append(moduleLink(ep.article,'图文讲义'),node('span','','实验预告 · '+new URL(ep.lab,location.href).searchParams.get('learn')));
  }
  text.append(links);row.append(summary,text);$('routes').append(row);
});
filter('');

// A file: origin cannot fetch siblings. The picker checks names locally, never uploads files.
let localTarget;
function checkOnline(href) {
  return new Promise(resolve=>{
    const worker=new Worker('./player/probe.js');
    const limit=setTimeout(()=>finish(false),5500);
    function finish(ok){clearTimeout(limit);worker.terminate();resolve(ok);}
    worker.onmessage=e=>finish(e.data===true);
    worker.onerror=()=>finish(false);
    worker.postMessage(href);
  });
}
document.addEventListener('click',async event=>{
  const link=event.target.closest('a[data-module]');
  if(!link) return;
  event.preventDefault();
  stopNext();
  v.pause();
  const href=link.getAttribute('href');
  const file=location.protocol==='file:';
  if(!file && await checkOnline(link.href)) {
    location.assign(href);return;
  }
  localTarget=href;
  $('moduleInfo').textContent=file?
    '离线放映可独立使用。浏览器不能自动读取旁边的目录。如果下载了全站，可选择包含 video、articles 和 lab 的课程根目录核对入口。文件不会上传。':
    '本站暂未提供这个配套页面。你可以继续看视频、查看同步讲稿和技术依据。';
  $('targetPath').textContent=href;
  $('pick').hidden=!file;
  if(!$('moduleDialog').open) $('moduleDialog').showModal();
});
$('pick').onclick=()=>{$('folder').value='';$('folder').click();};
$('folder').onchange=()=>{
  const files=Array.from($('folder').files,f=>f.webkitRelativePath.split('/').slice(1).join('/'));
  const path=localTarget.slice(3).split('?')[0];
  if(files.includes(path) && files.includes('video/index.html')) location.assign(localTarget);
  else $('moduleInfo').textContent='选中的目录缺少这个入口。视频、同步讲稿和技术依据仍可正常使用。';
};

const shortcuts=[
  ['Space','播放或暂停'],['←  /  →','后退或前进 5 秒'],['[  /  ]','上一章或下一章'],
  [',  /  .','上一帧或下一帧'],['M','静音切换'],['F','全屏切换'],['V','切换横竖屏'],['?','显示快捷键'],['Esc','关闭窗口']
];
for(const [key,label] of shortcuts) $('keys').append(node('dt','',key),node('dd','',label));
$('help').onclick=()=>{$('shortcuts').showModal();};
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||e.isComposing||
    e.target.closest('input,textarea,select,[contenteditable]') || document.querySelector('dialog[open]')) return;
  const k=e.key.toLowerCase();
  if (k===' ' && e.target.closest('button,summary,a') && e.target.matches(':focus-visible')) return;
  if (![' ','arrowleft','arrowright','[',']',',','.','m','v','f','?'].includes(k)) return;
  e.preventDefault();
  if(e.repeat && !['arrowleft','arrowright',',','.'].includes(k)) return;
  if (k===' ') togglePlay();
  else if (k==='m') $('mute').click();
  else if (k==='f') fullscreen();
  else if (k==='v') select(current,!vertical);
  else if (k==='?') $('help').click();
  else if (k===','||k==='.') step(k===','?-1:1);
  else if (k==='arrowleft'||k==='arrowright') seek(v.currentTime+(k==='arrowleft'?-5:5),!v.paused);
  else {
    const n=Math.min(film.chapters.length-1,Math.max(0,chapterAt(v.currentTime)+(k==='['?-1:1)));
    seek(film.chapters[n][0],!v.paused);
  }
});
const query=new URLSearchParams(location.search);
const explicit=films.findIndex(ep=>ep.slug===query.get('episode'));
const initial=explicit>=0?explicit:Math.max(0,films.findIndex(ep=>ep.slug===saved.slug));
const t=Number(query.get('t'));
const portrait=query.has('vertical')?query.get('vertical')==='1':(explicit===-1 && !!saved.vertical);
select(initial,portrait,explicit>=0 && t>=0 && t<films[initial].duration?t:0);
tab('episodes');
})();
