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
    <rect x="${x(start)}" width="${x(stop)-x(start)}" y="2" height="122" fill="#749cf8" opacity=".11"/>
    <path d="M4 7H376M4 67H376M4 125H376" stroke="#ffffff24"/>
    <path d="M4 ${cut}H376" stroke="#ffcb5d" stroke-width="1.6" stroke-dasharray="5 5"/>
    <path d="${line}" fill="none" stroke="#5778a7" stroke-linejoin="round" stroke-width="2"/>
    <path d="${line}" fill="none" stroke="#92c7ff" stroke-linejoin="round" stroke-width="2.7" clip-path="url(#soFar)"/>
    <path d="M${mark} 1V125" stroke="#ffcb5d" stroke-dasharray="2 4"/>
    <circle cx="${mark}" cy="${y(looks.find(([t])=>t===clip.alert_events[0])[1])}" r="4.6" fill="#ffcb5d"/>
    <path id="cursorTime" d="M0 2V125" stroke="#f7fbff" stroke-width="1.4"/>
    <circle id="nowTime" r="4" fill="#fff"/>
    <g fill="#cad8ed" font-size="12">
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
    score.style.color = sample && sample[1] >= recorded.rule.thr ? '#ffcf68' : '';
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
  function jump(time, pause = true) {
    if (pause) video.pause();
    video.currentTime = time;
    render(time);
    cover.hidden = time > .01 || !video.paused;
  }
  function play() {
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
    const file = fall ? 'media/clip-19-2.mp4' : 'media/clip-19.mp4';
    if (video.getAttribute('src') !== file) {
      video.src = file;
      video.load();
    }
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

// Each dot is a replay of a recorded threshold. No interpolated test outcomes.
function plotTradeoff(onChoose) {
  const {arms,always_alert} = recorded;
  const panel = $('#curve');
  const x = n => 59 + 466 * n / 45, y = n => 285 - 261 * n / 38;
  const position = p => 'translate(' + x(p.fa_clips) + ' ' + y(p.caught) + ')';
  const colors = {adapter:'#234bc2', base:'#cb502d'};
  const shape = (arm,r) => arm === 'base' ?
    '<rect x="'+ -r +'" y="'+ -r +'" width="'+2*r+'" height="'+2*r+'" rx="1.5"/>' :
    '<circle r="'+r+'"/>';
  const candidates = [];
  const lines = Object.entries(arms).map(([arm,{lines,frozen_line}]) => {
    const line = lines.map(p => x(p.fa_clips)+','+y(p.caught)).join(' ');
    // Several thresholds can give identical counts. Choose the closest one to the preset.
    lines.forEach((p,index) => {
      candidates.push({arm,index,point:p,left:x(p.fa_clips),top:y(p.caught),
        distance:Math.abs(p.thr-frozen_line.thr)});
    });
    const marks = lines.map(p => '<g transform="'+position(p)+'">'+shape(arm,4)+'</g>').join('');
    return `<g fill="${colors[arm]}">
      <polyline points="${line}" fill="none" stroke="${colors[arm]}" stroke-linejoin="round" stroke-width="2.6"/>
      ${marks}<g transform="${position(frozen_line)}" stroke="white" stroke-width="2">${shape(arm,7)}</g>
    </g>`;
  });
  panel.innerHTML = `<svg viewBox="0 0 550 347" aria-hidden="true">
    <g fill="#475972" font-size="15">
      ${[0,10,20,30,38].map(n=>`<path d="M59 ${y(n)}H525" stroke="#d9e0ed"/><text x="46" y="${y(n)+5}" text-anchor="end">${n}</text>`).join('')}
      ${[0,10,20,30,40,45].map(n=>`<text x="${x(n)}" y="309" text-anchor="middle">${n}</text>`).join('')}
      <path d="M59 24V285H525" stroke="#9cabbe" fill="none"/>
      <text text-anchor="middle" font-size="16" x="292" y="340">No-fall clips flagged</text>
      <text transform="translate(14 154) rotate(-90)" font-size="16" text-anchor="middle">Falls caught</text>
    </g>${lines.join('')}
    <g transform="${position(always_alert)}"><path d="M0 -7 7 0 0 7 -7 0Z" fill="#132847"/></g>
    <g id="spot"><circle r="12" fill="white" stroke-width="2.6"/><circle r="6" stroke="none"/></g>
  </svg>`;
  const tip = document.createElement('span');
  tip.className = 'chart-tip';
  tip.hidden = true;
  panel.append(tip);
  const plot = $('svg',panel);
  function nearest(e) {
    const box = plot.getBoundingClientRect();
    const px = (e.clientX - box.left) / box.width * 550;
    const py = (e.clientY - box.top) / box.height * 347;
    let best = null, radius = 14 * 550 / box.width;
    for (const candidate of candidates) {
      const delta = Math.hypot(px - candidate.left, py - candidate.top);
      if (delta < radius || (delta === radius && best && candidate.distance < best.distance)) {
        best = candidate;
        radius = delta;
      }
    }
    return best;
  }
  panel.addEventListener('pointermove',e => {
    if (e.pointerType === 'touch') return;
    const p = nearest(e);
    panel.style.cursor = p ? 'pointer' : '';
    tip.hidden = !p;
    if (!p) return;
    tip.style.left = Math.max(25, Math.min(75, p.left / 5.5)) + '%';
    tip.style.top = (p.top / 3.47) + '%';
    tip.textContent = (p.arm === 'base' ? 'Base' : 'LoRA') + ' · ' + signed(p.point.thr,true) +
      ' · ' + p.point.caught + ' caught, ' + p.point.fa_clips + ' flagged';
  });
  panel.addEventListener('pointerleave',() => {tip.hidden = true});
  panel.addEventListener('click', e => {
    const p = nearest(e);
    tip.hidden = true;
    if (p) onChoose(p.arm, p.index);
  });
  return (arm,point) => {
    const dot = $('#spot');
    dot.setAttribute('transform',position(point));
    dot.setAttribute('stroke', colors[arm]);
    dot.setAttribute('fill', colors[arm]);
    panel.setAttribute('aria-label', (arm==='base' ? 'Base Gemma' : 'Gemma with LoRA') +
      ' catches '+point.caught+' falls and flags '+point.fa_clips+' no-fall clips at threshold '+point.thr+'. Always alert catches 38 and flags 45.');
  };
}

function explorer() {
  const slider = $('#threshold'), mark = plotTradeoff(choose);
  let model;
  function display() {
    const arm = recorded.arms[model];
    const point = arm.lines[+slider.value];
    const frozen = arm.frozen_line.thr === point.thr;
    $('#caught').textContent = point.caught;
    $('#flags').textContent = point.fa_clips;
    $('#pointKind').textContent = frozen ? 'Frozen rule' : 'Exploration only';
    const accent = model === 'base' ? '#aa3f23' : '#234bc2';
    slider.style.setProperty('--progress',accent);
    $('#pointKind').style.color = $('#thresholdText').style.color = accent;
    $('#thresholdText').textContent = signed(point.thr,true);
    $('#reset').disabled = frozen;
    slider.setAttribute('aria-valuetext',signed(point.thr,true) + (frozen ? ', frozen threshold' : ''));
    progress(slider, +slider.value / +slider.max);
    mark(model,point);
  }
  function choose(key,index) {
    model = key;
    const {lines,frozen_line} = recorded.arms[model];
    $$('[data-model]').forEach(b => press(b, b.dataset.model === key));
    $('#ruleRead').textContent = key === 'adapter' ?
       'One score at or above the threshold. Checked every 0.25 seconds.' :
       'Three of the last five scores at or above the threshold. Checked every 0.5 seconds.';
    slider.max = lines.length - 1;
    slider.value = index ?? lines.findIndex(point => point.thr === frozen_line.thr);
    display();
  }
  $$('[data-model]').forEach(b => b.addEventListener('click', () => choose(b.dataset.model)));
  slider.addEventListener('input',display);
  $('#reset').addEventListener('click',() => choose(model));
  choose('adapter');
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

function illustrations() {
  const views = $$('[data-view]');
  views.forEach(button => button.addEventListener('click', () => {
    const room = button.dataset.view === 'room';
    views.forEach(b => press(b,b === button));
    $('#roomArt').hidden = !room;
    $('#systemArt').hidden = room;
    $('.concept').textContent = room ? 'At home · Illustration' : 'Phone & tablet concept';
  }));
}

illustrations();
navigation();
copying();
explorer();
replay();
