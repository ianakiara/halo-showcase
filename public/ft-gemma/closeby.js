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

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const signed = (number, plus = false) => (plus && number > 0 ? '+' : '') + number.toFixed(3).replace('-', '−');
const press = (control, on) => control.setAttribute('aria-pressed', String(on));
const progress = (control, value) => control.style.setProperty('--pos', value * 100 + '%');
const icon = (button, name) => $('use', button).setAttribute('href', '#' + name);

function navigation() {
  const menu = $('#menu');
  const nav = $('#nav');
  function expand(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => expand(!nav.classList.contains('open')));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) expand(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      expand(false);
      menu.focus();
    }
  });
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = links.map(link => $(link.hash));
  function update() {
    const head = window.innerHeight * 0.3;
    links.forEach((link, i) => {
      const rect = sections[i].getBoundingClientRect();
      const current = rect.top <= head && rect.bottom > head;
      link.classList.toggle('active', current);
      if (current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', update, {passive:true});
  update();
}

// The plot holds each score until the next sample. There is no score during warm-up.
function signalPlot(clip) {
  const {looks, duration} = clip;
  const x = seconds => 4 + 372 * seconds / duration;
  const y = margin => 7 + 118 * (-0.4 - margin) / 2.3;
  const line = looks.map(([time, margin], index) =>
    (index ? 'H' + x(time) + 'V' : 'M' + x(time) + ' ') + y(margin)
  ).join('') + 'H' + x(duration);
  const cut = y(recorded.rule.thr);
  const mark = x(clip.alert_events[0]);
  const [start, stop] = clip.fall_spans[0] || [0,0];
  $('#wave').innerHTML = `
  <svg viewBox="0 0 380 151">
    <defs><clipPath id="soFar"><rect id="maskTime" width="0" height="130"/></clipPath></defs>
    <rect x="${x(start)}" width="${x(stop)-x(start)}" y="2" height="122" fill="var(--score-line)" opacity=".06"/>
    <path d="M4 7H376M4 67H376M4 125H376" stroke="#dedfdc"/>
    <path d="M4 ${cut}H376" stroke="var(--alert-line)" stroke-width="1.6" stroke-dasharray="5 5"/>
    <path d="${line}" fill="none" stroke="var(--score-line)" stroke-linejoin="round" stroke-width="2"/>
    <path d="${line}" fill="none" stroke="var(--blue)" stroke-linejoin="round" stroke-width="2.7" clip-path="url(#soFar)"/>
    <path d="M${mark} 1V125" stroke="var(--alert-line)" stroke-dasharray="2 4"/>
    <circle cx="${mark}" cy="${y(looks.find(([t])=>t===clip.alert_events[0])[1])}" r="4.6" fill="var(--alert-line)"/>
    <path id="cursorTime" d="M0 2V125" stroke="var(--ink)" stroke-width="1.4"/>
    <circle id="nowTime" r="4" fill="var(--ink)"/>
    <g fill="var(--muted)" font-size="12">
      <text x="3" y="146">0 s</text>
      <text x="${x(5)}" y="146" text-anchor="middle">5 s</text>
      ${duration > 13 ? '<text x="'+x(10)+'" y="146" text-anchor="middle">10 s</text>' : ''}
      <text x="377" y="146" text-anchor="end">${duration.toFixed(2)} s</text>
    </g>
  </svg>`;
  const mask = $('#maskTime'), cursor = $('#cursorTime'), dot = $('#nowTime');
  return (time, score) => {
    const pos = x(time);
    cursor.setAttribute('transform','translate(' + pos + ' 0)');
    mask.setAttribute('width',pos);
    dot.setAttribute('visibility', score === undefined ? 'hidden' : 'visible');
    if (score !== undefined) {
      dot.setAttribute('cx',pos);
      dot.setAttribute('cy',y(score));
    }
  };
}

function replay() {
  const video = $('#film'), seek = $('#seek'), toggle = $('#toggle'), cover = $('#cover');
  const alert = $('#toAlert'), onset = $('#toStart');
  const score = $('#score'), elapsed = $('#elapsed'), fired = $('#fired');
  let clip, updatePlot, frame, at = 0;
  video.controls = false;
  video.loop = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('.player').classList.add('ready');

  function render(time = video.currentTime) {
    at = Math.max(0,Math.min(time,clip.duration));
    // Use timestamps from the original clip instead of the browser's decode frame number.
    const sample = clip.looks.findLast(([t]) => t <= at + 0.00001);
    elapsed.textContent = at.toFixed(2);
    seek.value = at;
    seek.setAttribute('aria-valuetext', at.toFixed(2) + ' seconds');
    progress(seek, at / clip.duration);
    fired.hidden = at < clip.alert_events[0] - 0.00001;
    score.textContent = sample ? signed(sample[1]) : '—';
    score.style.color = sample && sample[1] >= recorded.rule.thr ? 'var(--alert-line)' : '';
    updatePlot(at,sample?.[1]);
  }
  function runClock() {
    render();
    if (!video.paused) frame = requestAnimationFrame(runClock);
  }
  function state() {
    cancelAnimationFrame(frame);
    const playing = !video.paused;
    toggle.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
    icon(toggle, playing ? 'pause' : 'play');
    cover.hidden = playing || (video.currentTime > .01 && !video.ended);
    if (playing) runClock();
    else render();
  }
  function prepare(){
    if(!video.hasAttribute('src'))video.src=video.dataset.src;
  }
  function jump(time, pause = true) {
    if(time>0)prepare();
    if (pause) video.pause();
    if(video.hasAttribute('src')) video.currentTime=time;
    render(time);
    cover.hidden = time > .01 || !video.paused;
  }
  function play() {
    prepare();
    video.play().catch(err => {
      if (err.name === 'AbortError') return;
      $('#story').textContent = 'Playback could not start. Try the annotated files in Research notes below.';
    });
  }
  function choose(key) {
    video.pause();
    clip = recorded.clips[key];
    const fall = clip.outcome.is_fall;
    const event = clip.alert_events[0];
    const rawFile = fall ? 'media/clip-19-2.mp4' : 'media/clip-19.mp4'; const file = window.HALO_RESOLVE_VIDEO ? window.HALO_RESOLVE_VIDEO(rawFile) : rawFile;
    if(video.dataset.src!==file){
      video.removeAttribute('src');video.load();video.dataset.src=file;
    }
    video.poster=fall?'media/replay-19-2-alert-poster.jpg':'media/gallery/19.jpg';
    video.setAttribute('aria-label',fall ?
      'Staged fall starting at 8.18 seconds. Alert at 9.75 seconds.' :
      'Staged activity without a labeled fall. False alarm at 2 seconds.');
    $$('[data-clip]').forEach(b => press(b, b.dataset.clip === key));
    $('#clipName').textContent = 'GMDCSA24  /  ' + (fall ? '19-2' : '19');
    $('#duration').textContent = clip.duration.toFixed(2) + ' s';
    seek.max = clip.duration;
    $('#cue').style.left = 100 * event / clip.duration + '%';
    $('#onset').hidden = onset.hidden = !fall;
    if (fall) $('#onset').style.left = 100 * clip.fall_spans[0][0] / clip.duration + '%';
    alert.innerHTML = 'Alert <b>' + event.toFixed(2) + ' s</b>';
    $('#story').textContent = fall ?
      'Gemma flagged the fall 1.57 seconds after it began. Select a time above to inspect the moment.' :
      'The first two seconds scored above the alert level. The dataset marked no fall anywhere in this clip.';
    const windowData = recorded.windows[key];
    $('#interval').textContent = windowData.start.toFixed(2) + '–' + windowData.end.toFixed(2) + ' s';
    $('#samples').replaceChildren(...windowData.points.map((point,i) => {
      const button = document.createElement('button');
      const image = document.createElement('img');
      image.loading = 'lazy';
      image.src = point.image;
      image.width = 1280;
      image.height = 720;
      image.alt = '';
      const label = document.createElement('span');
      label.textContent = point.time.toFixed(2) + ' s';
      button.append(image,label);
      button.setAttribute('aria-label', 'Frame '+(i+1)+'. Jump to '+label.textContent);
      button.addEventListener('click', () => {
        jump(point.time);
        if (video.getBoundingClientRect().top < $('.masthead').offsetHeight) {
          video.scrollIntoView({block:'center'});
        }
      });
      return button;
    }));
    updatePlot = signalPlot(clip);
    jump(0);
  }
  choose('fall');
  video.addEventListener('play', state);
  video.addEventListener('pause', state);
  video.addEventListener('ended', state);
  video.addEventListener('seeked', () => render());
  video.addEventListener('loadedmetadata', () => render());
  $$('[data-clip]').forEach(b => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') !== 'true') choose(b.dataset.clip);
  }));
  toggle.addEventListener('click', () => video.paused ? play() : video.pause());
  video.addEventListener('click', () => video.paused ? play() : video.pause());
  cover.addEventListener('click', play);
  $('#watch').addEventListener('click', () => { choose('fall'); play(); });
  $('#restart').addEventListener('click', () => {jump(0);play()});
  seek.addEventListener('input', () => jump(+seek.value,false));
  seek.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    jump(Math.min(clip.duration, Math.max(0, at + (['ArrowLeft','ArrowDown'].includes(e.key) ? -.25 : .25))));
  });
  onset.addEventListener('click', () => jump(clip.fall_spans[0][0]));
  alert.addEventListener('click', () => jump(clip.alert_events[0]));
  const outOfView = new IntersectionObserver(entries => {
    for (const entry of entries) if (!entry.isIntersecting && !video.paused) video.pause();
  });
  outOfView.observe($('.player'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); });
}

function copying() {
  $$('[data-copy]').forEach(btn => {
    btn.addEventListener('click',async () => {
      const code = document.getElementById(btn.dataset.copy);
      const sp = $('span',btn);
      try {
        await navigator.clipboard.writeText(code.textContent);
        sp.textContent = 'Copied';
        icon(btn, 'check');
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const select = window.getSelection();
        select.removeAllRanges();
        select.addRange(range);
        sp.textContent = 'Text selected';
      }
      setTimeout(() => { sp.textContent = 'Copy'; icon(btn,'copy'); }, 2200);
    });
  });
}

navigation();
copying();
replay();
