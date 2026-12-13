(() => {
  const film = document.getElementById('closeby-film');
  const play = document.querySelector('.film-player button');
  function restorePoster() {
    film.controls = false;
    play.hidden = false;
  }
  function showControls() {
    play.hidden = true;
    film.controls = true;
  }
  restorePoster();
  play.addEventListener('click', () => {
    showControls();
    film.focus({preventScroll:true});
    film.play().catch(showControls);
  });
  film.addEventListener('play', showControls);
  film.addEventListener('ended', restorePoster);
  film.addEventListener('error', () => {
    showControls();
    document.querySelector('.film-link').hidden = false;
  });

  // The gallery supplies the same recorded scores offline and on the showcase.
  // Leave the annotated MP4 links usable even when that script is unavailable.
  if (typeof galleryData === 'undefined') return;
  const section = document.getElementById('replays');
  const video = document.getElementById('replay-video');
  const buttons = [...section.querySelectorAll('[data-clip]')];
  const clips = buttons.map(button => galleryData.clips.find(c => c.key === button.dataset.clip));
  if (clips.some(c => !c?.adapter.samples.length)) return;
  const threshold = galleryData.rules.rule.thr;
  const scores = clips.flatMap(c => c.adapter.samples.map(pair => pair[1]));
  const low = Math.floor(Math.min(...scores)) - 1;
  const high = Math.ceil(Math.max(...scores, threshold)) + 1;
  const wave = document.getElementById('wave');
  const score = document.getElementById('score');
  const fired = document.getElementById('fired');
  const timings = section.querySelector('.timings');
  let current, cursor;

  const x = time => 8 + 344 * time / current.duration;
  const y = value => 10 + 104 * (high - value) / (high - low);
  function plot() {
    const {samples, events} = current.adapter;
    const duration = current.duration;
    // A score holds until the next observation. There are no scores before 2 s.
    const path = samples.map(([t, v], i) => i ? 'H' + x(t) + 'V' + y(v) : 'M' + x(t) + ' ' + y(v)).join('') + 'H' + x(duration);
    const ticks = [0, 5, 10, duration].filter(t => t === duration || duration - t > 2);
    const label = t => t === duration ? t.toFixed(2) : t;
    wave.innerHTML = `<svg viewBox="0 0 360 140" fill="none">
      <path d="M8 10V114H352 M8 ${y(0)}H352" stroke="#dce1e7"/>
      <path d="M8 ${y(threshold)}H352" stroke="var(--alert-line)" stroke-width="1.6" stroke-dasharray="6 4"/>
      <path d="${path}" stroke="var(--score-line)" stroke-width="2.2" stroke-linejoin="round"/>
      ${ticks.map(t => `<text x="${x(t)}" y="134" font-size="12" fill="var(--muted)" text-anchor="${t === 0 ? 'start' : t === duration ? 'end' : 'middle'}">${label(t)} s</text>`).join('')}
      <line y1="7" y2="114" stroke="var(--ink)" stroke-dasharray="2 3"/>
      ${events.map(t => `<circle cx="${x(t)}" cy="${y(samples.find(p => p[0] === t)[1])}" r="4.5" fill="var(--sun)" stroke="var(--alert-line)"/>`).join('')}
    </svg>`;
    cursor = wave.querySelector('line');
  }

  function update() {
    const time = video.currentTime;
    const sample = current.adapter.samples.findLast(([t]) => t <= time);
    score.textContent = sample ? (sample[1] >= 0 ? '+' : '') + sample[1].toFixed(2) : '—';
    fired.hidden = !current.adapter.events.some(t => time >= t);
    cursor.setAttribute('x1', x(time));
    cursor.setAttribute('x2', x(time));
  }

  function jumpButton(label, time, alert) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'event';
    if (alert) button.id = 'toAlert';
    const seconds = document.createElement('b');
    seconds.textContent = time.toFixed(2) + ' s';
    button.append(label + ' ', seconds);
    button.addEventListener('click', () => {
      video.pause();
      video.preload = 'auto';
      video.currentTime = time;
    });
    timings.append(button);
  }

  function select(clip) {
    if (current === clip) return;
    current = clip;
    video.pause();
    video.preload = 'none';
    const path = '../ft-gemma/media/gallery/' + clip.key;
    video.poster = path + '.jpg';
    video.src = window.HALO_RESOLVE_VIDEO?.(path + '.mp4') || path + '.mp4';
    video.setAttribute('aria-label', clip.title);
    section.querySelector('#clipName').textContent = 'GMNCSA24-FO / ' + clip.key;
    section.querySelector('#falling').hidden = !clip.span.length;
    section.querySelector('#writing').hidden = !!clip.span.length;
    buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.clip === clip.key));
    timings.replaceChildren();
    if (clip.span.length) {
      jumpButton('Fall starts', clip.span[0]);
      jumpButton('V2 alert', clip.adapter.events[0], true);
    } else {
      const peak = clip.adapter.samples.reduce((a, b) => a[1] > b[1] ? a : b);
      jumpButton('Base alert', clip.base0.events[0], true);
      jumpButton('V2 peak', peak[0]);
    }
    plot();
    update();
  }

  function followLink() {
    if (location.hash === '#writing') select(clips[1]);
    if (['#falling', '#replays', '#demo'].includes(location.hash)) select(clips[0]);
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => select(clips[i])));
  document.getElementById('watch').addEventListener('click', () => select(clips[0]));
  window.addEventListener('hashchange', followLink);
  for (const name of ['timeupdate', 'loadedmetadata', 'seeking', 'seeked']) video.addEventListener(name, update);
  select(location.hash === '#writing' ? clips[1] : clips[0]);
  section.querySelector('.switch').hidden = false;
  section.querySelector('.player').hidden = false;
})();
