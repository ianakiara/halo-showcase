'use strict';

// The same two pages can also be served as a self-contained Closeby site.
if(location.pathname.includes('/ft-gemma/')){
  const back=document.createElement('a');
  back.href='../index.html#writeups';
  back.textContent='← Field notes';
  back.className='collection-link';
  document.querySelector('#nav').prepend(back);
  document.querySelector('.masthead').classList.add('in-collection');
}

const $ = (s, root=document) => root.querySelector(s);
const all = (s, root=document) => Array.from(root.querySelectorAll(s));
const icon = name => '<svg aria-hidden="true" class="icon"><use href="#'+name+'"/></svg>';
const mark = (el, active) => el.setAttribute('aria-pressed', String(active));
const pref = window.matchMedia('(prefers-reduced-motion: reduce)');
const {clips, rules} = galleryData;
const currentStudy=Boolean(document.querySelector('#views'));
const baselines=c=>currentStudy?[c.base0]:[c.base0,c.base1];
const types = {
  caught:{title:'Caught',icon:'check',feed:'Fall caught'},
  false:{title:'False alarm',icon:'bell',feed:'False alarm'},
  miss:{title:'Missed',icon:'miss',feed:'Fall missed'},
  quiet:{title:'Quiet',icon:'quiet',feed:'No alert'}
};
const showcaseKeys=currentStudy?["19", "19-2", "21", "21-2", "23", "20-2", "23-2", "25"]:["19-2", "20-2", "21-2", "23", "22-2", "23-2", "24", "25"];
// Feature only gains that hold at both baseline sampling offsets.
function comparison(c) {
  const baseline=baselines(c), t=c.adapter;
  if(t.status==='caught'&&baseline.every(b=>b.status==='miss'))
    return baseline.every(b=>b.events.length&&b.events.every(t=>t<c.span[0]))
      ? 'Base alerted too early · LoRA caught' : 'Base missed · LoRA caught';
  if(t.status==='quiet'&&baseline.every(b=>b.status==='false'))
    return 'Base false alarm · LoRA quiet';
  if(t.status==='caught'&&baseline.every(b=>b.status==='caught'&&b.delay>t.delay)){
    const [lo,hi]=baseline.map(b=>b.delay-t.delay).sort((a,b)=>a-b);
    return `LoRA alerted ${lo.toFixed(2)}–${hi.toFixed(2)} s earlier`;
  }
  return '';
}
let showcase=showcaseKeys.map(key=>clips.find(c=>c.key===key));
const statusBadge = status => '<span class="outcome '+status+'">'+icon(types[status].icon)+types[status].title+'</span>';
const code = c => c.key.toUpperCase();
const secs = (value,digits=2) => value.toFixed(digits)+' s';
const format = v => (v>=0?'+':'−')+Math.abs(v).toFixed(3);
const percentage = (a,b) => (100*a/b)+'%';
const lengthOf = c => Math.min(c.duration,c.frames/8);
const currentSample = (series,time) => series.samples.findLast(([t])=>t<=time+0.00001);
const menu=$('#menu');
function menuOpen(open) {
  menu.setAttribute('aria-expanded',String(open));
  $('#nav').classList.toggle('open',open);
}
menu.onclick=()=>menuOpen(menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{if (!menu.contains(e.target)) menuOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape') menuOpen(false)});

// Recorded positions only. Missing samples are never filled in by interpolation.
const bones=[[1,2],[1,3],[3,5],[2,4],[4,6],[1,7],[2,8],[7,8],[7,9],[9,11],[8,10],[10,12]];
const pendingPose=new Set();
function requestPose(clip){
 if(poses===false && !inspectingPose)return;
 if(poseTracks[clip.key]||pendingPose.has(clip.key))return;
 pendingPose.add(clip.key);
 const node=document.createElement('script');node.src='poses/'+clip.key+'.js';
 node.onload=()=>{pendingPose.delete(clip.key);node.remove();if(dialog.open&&selected===clip)renderCase();else renderWall(elapsed)};
 node.onerror=()=>{pendingPose.delete(clip.key);node.remove()};
 document.head.append(node);
}
function prepareTile(tile){
 const player=tile.video;
 if(!player.hasAttribute('src'))player.src=player.dataset.src;
 if(poses)requestPose(tile.c);
}
function overlay(canvas,clip) {
  const video=canvas.parentElement.querySelector('video');
  const ctx=canvas.getContext('2d');
  let last=-2;
  return (time,show) => {
    if(video.videoWidth && (canvas.width!==video.videoWidth||canvas.height!==video.videoHeight)){
      canvas.width=video.videoWidth;
      canvas.height=video.videoHeight;
      last=-2;
    }
    const w=canvas.width,h=canvas.height;
    const frame=show?Math.min(clip.frames-1,Math.floor(time*8+.0001)):-1;
    if (frame===last) return;
    last=frame;
    ctx.clearRect(0,0,w,h);
    const pts=poseTracks[clip.key]?.[frame];
    if(!pts) return;
    ctx.beginPath();
    for(const [a,b] of bones){
      if (!pts[a]||!pts[b]) continue;
      ctx.moveTo(pts[a][0]*w,pts[a][1]*h);
      ctx.lineTo(pts[b][0]*w,pts[b][1]*h);
    }
    ctx.lineCap='round';
    ctx.lineWidth=8;ctx.strokeStyle='#082d48a0';ctx.stroke();
    ctx.lineWidth=4.5;ctx.strokeStyle='#63ffe0';ctx.stroke();
    for (const p of pts){
      if(!p)continue;
      ctx.beginPath();ctx.arc(p[0]*w,p[1]*h,5.3,0,Math.PI*2);
      ctx.fillStyle='#fffaf0';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#0c745e';ctx.stroke();
    }
  };
}

// Scale the score plot to each clip. Draw the alert dots in the parent SVG
// so they keep the same round shape on a narrow tile and a full-width replay.
function graph(holder,c,arm,from,to,showBaseAlerts=false) {
  const series=c[arm];
  const limit=arm==='adapter'?rules.rule.thr:rules.rule_base.thr;
  const width=500, height=50;
  const x=time=>width*(time-from)/(to-from);
  const samples=series.samples.filter(([t])=>t>=from&&t<=to);
  const max=Math.max(limit+.2,...samples.map(r=>r[1])), min=Math.min(limit-.2,...samples.map(r=>r[1]));
  const y=score=>5+(max-score)/(max-min)*40;
  const d=samples.map(([t,v],i)=>(i?'H'+x(t)+'V':'M'+x(t)+' ')+y(v)).join('');
  const span=c.span.length?`<rect class="fall" x="${x(c.span[0])}" width="${x(c.span[1])-x(c.span[0])}" height="${height}"/>`:'';
  const dots=series.events.filter(t=>t>=from&&t<=to).map(t=>
    `<circle class="alert" cx="${100*x(t)/width}%" cy="${100*y(limit)/height}%" r="3.4"/>`).join('');
  const baseMarks=(showBaseAlerts?[...new Set([...baselines(c).flatMap(b=>b.events)])]:[])
    .filter(t=>t>=from&&t<=to)
    .map(t=>`<line class="base-alert-mark" x1="${100*x(t)/width}%" x2="${100*x(t)/width}%" y1="0" y2="100%"/>`).join('');
  holder.innerHTML=`<svg class="graph" aria-hidden="true">
    <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
      ${span}
      <line class="level" x1="0" x2="${width}" y1="${y(limit)}" y2="${y(limit)}"/>
      <path class="score" d="${d}"/>
      <path class="needle" d="M0 0V${height}"/>
    </svg>
    ${baseMarks}${dots}
  </svg>`;
  const cursor=$('.needle',holder);
  return time=>cursor.setAttribute('transform','translate('+x(time)+' 0)');
}

let tiles=[],events=[],elapsed=0,end=1,playing=false,poses=true,rate=1,epoch=0,animation,started,fromTime;
const scrub=$('#scrub');

function cardEvidence(c) {
  const base=baselines(c), tuned=c.adapter;
  const times=values=>{
    const t=values.filter(Number.isFinite).map(v=>v.toFixed(2)).sort((a,b)=>Number(a)-Number(b));
    return !t.length?'':t[0]===t.at(-1)?t[0]+' s':t[0]+'–'+t.at(-1)+' s';
  };
  const result=streams=>{
    const st=streams[0].status;
    if(!streams.every(s=>s.status===st)) return {tone:'neutral',label:'Mixed outcomes',clock:'See both runs'};
    if(st==='caught') return {tone:'good',label:'Caught',clock:times(streams.map(s=>c.span[0]+s.delay))};
    if(st==='quiet') return {tone:'good',label:'No alert',clock:'No labeled fall'};
    const fired=streams.map(s=>s.events[0]);
    if(st==='false') return {tone:'warning',label:'False alarm',clock:times(fired)};
    if(c.span.length && streams.every(s=>s.events.length && s.events.every(t=>t<c.span[0])))
      return {tone:'warning',label:'Alerted too early',clock:times(fired)};
    return {tone:'warning',label:'Missed',clock:'No timely alert'};
  };
  const gain=comparison(c);
  const note=gain||(tuned.status==='caught' && base.every(b=>b.status==='caught'&&b.delay<tuned.delay)
    ?'Base alerted '+times(base.map(b=>tuned.delay-b.delay))+' earlier':'Compare both runs');
  return {base:result(base),tuned:result([tuned]),note,adapterWins:Boolean(gain)};
}
function card(c) {
  const start=c.duration>20?Math.max(0,c.span[0]-10):0;
  const stop=Math.min(lengthOf(c),start+16);
  const alerts=c.adapter.events;
  const {base,tuned,note,adapterWins}=cardEvidence(c);

  const summary=currentStudy?(adapterWins?(tuned.label==='No alert'?'False alarm avoided':'Base too early · Closeby caught'):tuned.label==='False alarm'?'Both raised a false alarm':tuned.label==='Missed'?'Both missed the fall':'Both caught the fall'):base.label==='Alerted too early'&&tuned.label==='Caught'?'LoRA caught · base too early'
    :base.label==='False alarm'&&tuned.label==='No alert'?'LoRA avoided the false alarm':note;
  const timing=currentStudy?('Base '+base.clock+' · Closeby '+(tuned.label==='No alert'||tuned.label==='Missed'?'no alert':tuned.clock)):base.clock+' base · '+(tuned.label==='No alert'?'no LoRA alert':tuned.clock+' LoRA');
  const tile=document.createElement('button');
  tile.className='tile';
  tile.setAttribute('aria-label','Inspect '+code(c)+', '+c.title+'. Base Gemma: '+base.label+', '+base.clock+'. Gemma + LoRA: '+tuned.label+', '+tuned.clock+'. '+note+'.');
  tile.innerHTML=`<span class="image">
    <video playsinline muted preload="none" poster="media/gallery/${c.key}.jpg" data-src="${window.HALO_RESOLVE_VIDEO ? window.HALO_RESOLVE_VIDEO('media/gallery/' + c.key + '.mp4') : ('media/gallery/' + c.key + '.mp4')}" aria-hidden="true"></video>
    <canvas width="704" height="396" aria-hidden="true"></canvas>
    <span class="code">${code(c)}${start?' · Excerpt':''}</span><span class="bigger">${icon('expand')}</span>
    <span class="tag"></span><span class="moment" hidden>${icon('bell')} Alert</span>
    </span>
    <span class="tile-body"><span class="name">${c.title}</span><span class="tile-evidence"><span class="evidence-mark ${adapterWins?'gain':'tradeoff'}">${summary}</span><span class="evidence-clock">${timing}</span></span></span>`;
  const video=$('video',tile);
  const skeleton=overlay($('canvas',tile),c);
  const moment=$('.moment',tile),tag=$('.tag',tile);
  const paint=(time)=>{
    const t=Math.min(stop,start+time);
    skeleton(video.currentTime,poses&&video.readyState>=2&&!video.seeking);
    moment.hidden=!alerts.some(a=>a<=t&&t<a+1.7);
    tag.textContent=secs(t,1);
    tile.classList.toggle('started',time>0);
  };
  video.muted=true;
  video.addEventListener('loadedmetadata',()=>{video.currentTime=start+Math.min(elapsed,stop-start)});
  video.addEventListener('seeked',()=>paint(elapsed));
  video.addEventListener('loadeddata',()=>paint(elapsed));
  tile.onclick=()=>openCase(c,Math.min(start+elapsed,stop));
  $('#tiles').append(tile);
  return {video,c,start,stop,paint};
}

function makeEvents(){
  events=[];
  for (const {c,start,stop} of tiles) {
    const add=(kind,label,at,seek=at)=>events.push({c,rel:at-start,at,seek,kind,label});
    for (const t of c.adapter.events) {
      if (t<start||t>stop) continue;
      if (c.span.length&&t<c.span[0]) add('false','Early alert',t);
      else add(c.adapter.status,types[c.adapter.status].feed,t);
    }
    if (c.adapter.status==='miss') add('miss','Fall missed',Math.min(stop,c.span[1]+2),c.span[0]);
    if (c.adapter.status==='quiet') add('quiet','No alert',stop,stop/2);
  }
  events.sort((a,b)=>a.rel-b.rel);
  $('#feed').replaceChildren(...events.map(item=>{
    const li=document.createElement('li');
    li.className=item.kind;
    li.innerHTML=`<button><span class="feed-dot">${icon(types[item.kind].icon)}</span><span class="feed-info"><span class="feed-title">${item.label}</span><small>Clip ${code(item.c)}</small></span><time>${secs(item.at)}</time></button>`;
    $('button',li).onclick=()=>openCase(item.c,item.seek);
    item.el=li;
    return li;
  }));
}
function renderWall(t,seek=false) {
  elapsed=Math.max(0,Math.min(t,end));
  scrub.value=elapsed; scrub.style.setProperty('--pos',percentage(elapsed,end));
  $('#wallTime').textContent=secs(elapsed,1);
  for(const tile of tiles){
    const {video,start,stop}=tile;
    const desired=Math.min(stop,start+elapsed);
    if (video.readyState>=1 && (seek||(!video.seeking&&Math.abs(video.currentTime-desired)>.28))) video.currentTime=desired;
    if (desired>=stop && !video.paused) video.pause();
    tile.paint(elapsed);
  }
  events.forEach(item=>item.el.classList.toggle('arrived',elapsed>=item.rel-.001));
}
function buttons() {
  const done=elapsed>=end-.001;
  const suffix=tiles.length===1?'':' all';
  $('#playAll').innerHTML=icon(playing?'pause':done?'redo':'play')+'<span>'+(playing?'Pause'+suffix:done?'Replay':'Play'+suffix)+'</span>';
  $('#feedState').textContent=playing?'Playing':done?'Complete':'Paused';
  $('#feedState').classList.toggle('running',playing);
}
function tick(now) {
  if(!playing) return;
  renderWall(fromTime+(now-started)/1000*rate);
  if(elapsed>=end) stopWall();
  else animation=requestAnimationFrame(tick);
}
function stopWall(){
  ++epoch;
  playing=false;cancelAnimationFrame(animation);
  tiles.forEach(t=>t.video.pause());buttons();
}
async function playWall(){
  const token=++epoch;
  if(elapsed>=end-.001) renderWall(0,true);
  playing=true;buttons();
  const active=tiles.filter(t=>t.stop>t.start+elapsed);
  const outcomes=await Promise.allSettled(active.map(t=>{
    prepareTile(t);t.video.playbackRate=rate;
    return t.video.play();
  }));
  if (token!==epoch)return;
  if (outcomes.some(r=>r.status==='rejected')){
    stopWall();
    $('#feedState').textContent='Press play to retry';
    return;
  }
  started=performance.now();fromTime=elapsed;
  animation=requestAnimationFrame(tick);
}
function buildWall(auto){
  stopWall();
  tiles.forEach(({video})=>{video.removeAttribute('src');video.load()});
  $('#tiles').replaceChildren();
  elapsed=0;
  tiles=showcase.map(card);
  end=Math.max(...tiles.map(t=>t.stop-t.start));
  scrub.max=end;
  $('#maxTime').textContent=secs(end,1);
  makeEvents();renderWall(0,true);buttons();
  if (auto&&!pref.matches&&!document.hidden) playWall();
}
$('#playAll').onclick=()=>playing?stopWall():playWall();
$('#again').onclick=()=>{stopWall();renderWall(0,true);playWall()};
$('#showPose').onclick=()=>{poses=!poses;if(poses)tiles.filter(t=>t.video.hasAttribute("src")).forEach(t=>requestPose(t.c));mark($('#showPose'),poses);renderWall(elapsed)};
$('#speed').onclick=()=>{
  rate=rate===1?1.5:rate===1.5?2:rate===2 ? .5 : 1;
  $('#speed').textContent=rate+'×';
  fromTime=elapsed;started=performance.now();
  tiles.forEach(({video})=>video.playbackRate=rate);
};
scrub.oninput=()=>{stopWall();tiles.forEach(prepareTile);renderWall(+scrub.value,true);buttons()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopWall();$('#mainFilm').pause()}});
window.addEventListener('pagehide',stopWall);

// Full recordings keep their original clocks. The two base offsets are separate replays.
const dialog=$('#inspector'), film=$('#mainFilm'), timeInput=$('#caseTime');
$('#truth').after($('.events .trace-key').cloneNode(true));
let selected,compare=[],paintPose,inspectingPose=true,loopId,initialTime;
const spanTime = seconds => String(Number(seconds.toFixed(3)))+' s';
function renderCase(t=film.currentTime){
  if (!selected) return;
  timeInput.value=t;
  timeInput.style.setProperty('--pos',percentage(t,lengthOf(selected)));
  $('#singleNow').textContent=secs(t);
  paintPose(t,inspectingPose&&film.readyState>=2&&!film.seeking);
  for (const track of compare) {
    track.update(t);
    const sample=currentSample(track.stream,t);
    track.display.textContent=sample ? 'Score '+format(sample[1])+'  /  level '+format(track.thr) : 'Waiting for the first window';
  }
}
function tickCase(){
  renderCase();
  if(!film.paused) loopId=requestAnimationFrame(tickCase);
}
function caseButtons(){
  $('#singlePlay').innerHTML=icon(film.paused?'play':'pause');
  $('#singlePlay').setAttribute('aria-label',film.paused?'Play full clip':'Pause full clip');
}
function jumpCase(t) {
  film.pause();
  initialTime=Math.min(t,lengthOf(selected));
  film.currentTime=initialTime;
  renderCase(initialTime);
}
function compareTracks() {
  const c=selected;
  $('#caseResults').replaceChildren();
  $('#markers').replaceChildren();
  function jumpButton(label,t){
    const el=document.createElement('button');
    el.innerHTML=label+' <strong>'+secs(t)+'</strong>';
    el.onclick=()=>jumpCase(t);
    $('#markers').append(el);
  }
  jumpButton('Start',0);
  if(c.span.length)jumpButton('Fall onset',c.span[0]);
  compare=['adapter',currentStudy?'base0':$('#offset').value].map(arm=>{
    const stream=c[arm],base=arm!=='adapter';
    const section=document.createElement('div');
    section.className='model-line';
    const alerts=stream.events;
    let text='No alert in this recording.';
    if(stream.status==='miss') text=(currentStudy&&base?'Gemma alerted at 2.00 s, before the fall. ':'')+'No alert during the labeled fall or the following two seconds.';
    if(stream.status==='caught')text='Alert '+secs(stream.delay)+' after fall onset.';
    if(stream.status==='false')text='Alert on a clip with no labeled fall.';
    section.innerHTML=`<div class="result-head"><strong>${base?'Base Gemma':currentStudy?'Closeby v2':'With LoRA'}</strong>${statusBadge(stream.status)}</div>
      <span class="trace"></span><p>${text}</p><output aria-live="off"></output>`;
    $('#caseResults').append(section);
    alerts.forEach(t=>jumpButton(base?'Base alert':currentStudy?'Closeby alert':'LoRA alert',t));
    return {stream,thr:base?rules.rule_base.thr:rules.rule.thr,update:graph($('.trace',section),c,arm,0,lengthOf(c)),display:$('output',section)};
  });
}
function openCase(c,t){
  stopWall();film.pause();cancelAnimationFrame(loopId);
  if(!dialog.open) inspectingPose=poses;
  selected=c;if(inspectingPose)requestPose(c);
  $('#casePrev').hidden=$('#caseNext').hidden=showcase.length<2;
  $('#caseTitle').textContent=c.title;
  $('#source').textContent=(c.key.startsWith('p')?'Essex posture':'GMDCSA24')+' · Clip '+code(c)+' · '+c.video.repo;
  $('#truth').textContent=c.span.length?'Labeled fall from '+spanTime(c.span[0])+' to '+spanTime(c.span[1])+'.':'No labeled fall in this video.';
  timeInput.max=lengthOf(c);
  $('#singleMax').textContent=secs(lengthOf(c));
  paintPose=overlay($('#mainSkeleton'),c);
  mark($('#inspectPose'),inspectingPose);
  compareTracks();
  initialTime=Math.min(t,lengthOf(c));
  film.poster='media/gallery/'+c.key+'.jpg';
  film.src=window.HALO_RESOLVE_VIDEO?window.HALO_RESOLVE_VIDEO('media/gallery/'+c.key+'.mp4'):('media/gallery/'+c.key+'.mp4');
  film.load();
  renderCase(initialTime);caseButtons();
  if (!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function cycle(delta){
  const index=showcase.indexOf(selected);
  const c=showcase[(index+delta+showcase.length)%showcase.length];
  openCase(c,c.span.length?c.span[0]:c.adapter.events[0]??0);
}
film.onloadedmetadata=()=>jumpCase(initialTime);
film.onloadeddata=film.onseeked=()=>renderCase();
film.onplay=()=>{cancelAnimationFrame(loopId);caseButtons();tickCase()};
film.onpause=()=>{cancelAnimationFrame(loopId);caseButtons();renderCase()};
timeInput.oninput=()=>jumpCase(+timeInput.value);
timeInput.onkeydown=e=>{
  if (!['ArrowRight','ArrowLeft'].includes(e.key))return;
  e.preventDefault();
  jumpCase(Math.max(0,film.currentTime+(e.key==='ArrowLeft'?-.125:.125)));
};
$('#singlePlay').onclick=film.onclick=()=>{
  if (film.paused) {
    if(film.ended||film.currentTime>=lengthOf(selected)-.001)film.currentTime=0;
    film.play().catch(()=>caseButtons());
  } else film.pause();
};
$('#inspectPose').onclick=()=>{inspectingPose=!inspectingPose;if(inspectingPose)requestPose(selected);mark($('#inspectPose'),inspectingPose);renderCase()};
$('#casePrev').onclick=()=>cycle(-1);
$('#caseNext').onclick=()=>cycle(1);
if(!currentStudy)$('#offset').onchange=()=>{compareTracks();renderCase()};
$('#dismiss').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{film.pause();cancelAnimationFrame(loopId);film.removeAttribute('src');film.load()});
dialog.addEventListener('click',e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
});
buildWall(false);
const earlier = showcase.find(clip => clip.key === '23-2');
if (earlier&&!currentStudy) $('#early-base').addEventListener('click', event => {
  event.preventDefault();
  openCase(earlier, earlier.span[0]);
});

if (currentStudy) {
  const wins=showcase.slice();
  const viewButtons=all('#views button');
  function view(key){
    showcase=key==='all'?clips:key==='wins'?wins:wins.filter(c=>c.adapter.status===key);
    viewButtons.forEach(button=>mark(button,button.dataset.set===key));
    $('#selection').textContent={
      wins:'Eight selected improvements. Open any clip to compare both models.',
      quiet:'Three everyday activities. Only base Gemma raised an alert.',
      caught:'Five falls. Closeby caught each one after base Gemma alerted too early.',
      all:'All 14 earlier demo clips. Closeby caught six of nine falls and raised two false alarms.'
    }[key];
    buildWall(false)
  }
  for(const btn of viewButtons)btn.onclick=()=>view(btn.dataset.set);
  if(location.hash==='#all')view('all');
  const linked=location.hash.match(/^#clip-(19(?:-2)?|2[0-3](?:-2)?|24|25|p[67])$/);
  if(linked){
    const c=clips.find(c=>c.key===linked[1]);
    if(!showcase.includes(c))view('all');
    openCase(c,c.duration>20?c.span[0]-3:0)
  }
}
