import { createCat } from './cat.js';

// ---------------------------------------------------------------- the pomodoro you can drag through
// Same rules as the app (common/mood.ts): fine at first, bored after a third, sad after two thirds, happy on a break.

// The app's defaults and limits (common/settings.ts). Change them on the page and the demo follows.
const lengths = { focus: 25, short: 5, long: 15 };
const Limits = {
  focus: { min: 5, max: 90, step: 5 },
  short: { min: 1, max: 15, step: 1 },
  long: { min: 5, max: 45, step: 5 },
};
const RoundsPerCycle = 4;
// A focus and its break take this long when the demo plays by itself.
const DemoMs = 27000;

// The cat's own lines from the app (common/i18n/en/catLines.ts), two per mood. `from` is a part of the focus.
const stages = [
  { from: 0, mood: 'content', lines: ["I'm fine. Do your thing.", "Go, focus. I'll guard the sofa."] },
  { from: 1 / 3, mood: 'bored', lines: ["I'm bored…", 'Is the screen more fun than me?'] },
  { from: 2 / 3, mood: 'sad', lines: ['Please… play with me?', 'I could sit on your keyboard. Just saying.'] },
];
const breakStage = { mood: 'happy', lines: ['Put the phone down, play with me!', "This break belongs to me. It's the law."] };

const byId = id => document.getElementById(id);
const demo = byId('demo');
const slider = byId('minute');
const playButton = byId('play');
const cat = createCat(byId('cat'));

// 0..1 through the focus and its break.
let position = 0;
let playing = false;
let last;

const render = () => {
  const total = lengths.focus + lengths.short;
  const minute = position * total;
  const onBreak = minute >= lengths.focus;
  const progress = onBreak ? (minute - lengths.focus) / lengths.short : minute / lengths.focus;
  const stage = onBreak ? breakStage : stages.findLast(({ from }) => progress >= from);
  const through = onBreak ? progress : (progress - stage.from) * 3;
  const secondsLeft = Math.ceil(((onBreak ? total : lengths.focus) - minute) * 60);
  const time = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`;

  document.documentElement.classList.toggle('on-break', onBreak);
  cat.setMood(stage.mood);
  cat.setProgress(progress);
  byId('phase').textContent = onBreak ? 'Break' : 'Focus';
  byId('time').textContent = time;
  byId('line').textContent = `“${stage.lines[through < 0.5 ? 0 : 1]}”`;
  slider.value = position;
  slider.style.setProperty('--split', `${(lengths.focus / total) * 100}%`);
  slider.setAttribute('aria-valuetext', `${onBreak ? 'Break' : 'Focus'}, ${time} left. The cat is ${stage.mood}.`);
};

const tick = now => {
  if (!playing) return;
  position = (position + Math.min(Math.max(now - last, 0), 100) / DemoMs) % 1;
  last = now;
  render();
  requestAnimationFrame(tick);
};

const setPlaying = value => {
  if (value === playing) return;
  playing = value;
  playButton.classList.toggle('is-playing', playing);
  playButton.setAttribute('aria-label', playing ? 'Pause the demo' : 'Play the demo');
  if (playing) {
    last = performance.now();
    requestAnimationFrame(tick);
  }
};

slider.addEventListener('input', () => {
  setPlaying(false);
  position = Math.min(Number(slider.value), 0.9999);
  render();
});
playButton.addEventListener('click', () => setPlaying(!playing));
byId('cat').addEventListener('click', cat.pet);

addEventListener('pointermove', event => {
  const box = byId('cat').getBoundingClientRect();
  const clamp = value => Math.max(-1, Math.min(1, value));
  cat.look(clamp((event.clientX - box.left - box.width / 2) / 400), clamp((event.clientY - box.top - box.height / 2) / 300));
}, { passive: true });

render();
demo.classList.add('ready');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(true);

// ---------------------------------------------------------------- your own rhythm

const duration = minutes => [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ');

const renderRhythm = () => {
  for (const button of document.querySelectorAll('[data-length]')) {
    const { length, by } = button.dataset;
    button.disabled = lengths[length] === (by > 0 ? Limits[length].max : Limits[length].min);
    byId(length).textContent = `${lengths[length]} min`;
  }
  const parts = Array.from({ length: RoundsPerCycle }, (_, i) => [
    ['focus', lengths.focus],
    ['rest', i < RoundsPerCycle - 1 ? lengths.short : lengths.long],
  ]).flat();
  byId('bar').innerHTML = parts.map(([kind, minutes]) => `<span class="${kind}" style="flex-grow:${minutes}">${minutes}</span>`).join('');
  byId('bar').setAttribute('aria-label', `Four rounds: ${parts.map(([kind, minutes]) => `${kind} ${minutes}`).join(', ')} minutes.`);
  byId('total').textContent = `Four rounds take ${duration(parts.reduce((sum, [, minutes]) => sum + minutes, 0))}.`;
  render();
};

document.querySelector('.steppers').addEventListener('click', event => {
  const { length, by } = event.target.dataset;
  if (!length) return;
  const { min, max, step } = Limits[length];
  lengths[length] = Math.min(max, Math.max(min, lengths[length] + step * Number(by)));
  renderRhythm();
});
renderRhythm();

// ---------------------------------------------------------------- theme
// The device's theme until the visitor picks one. The app screens change with it (style.css).

const root = document.documentElement;
const applyTheme = theme => {
  root.dataset.theme = theme;
  byId('theme').setAttribute('aria-pressed', theme === 'night');
  document.querySelector('meta[name=theme-color]').content = theme === 'night' ? '#1E1714' : '#FFF4E6';
};
const savedTheme = () => {
  try { return localStorage.getItem('theme'); } catch { return null; }
};
applyTheme(root.dataset.theme);
byId('theme').addEventListener('click', () => {
  const theme = root.dataset.theme === 'night' ? 'light' : 'night';
  // At once: the slow fade between focus and break would leave unreadable tones in between.
  root.classList.add('no-fade');
  applyTheme(theme);
  void root.offsetWidth;
  root.classList.remove('no-fade');
  try { localStorage.setItem('theme', theme); } catch { /* private mode: it lasts until the page closes */ }
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
  if (!savedTheme()) applyTheme(event.matches ? 'night' : 'light');
});

// ---------------------------------------------------------------- the alert sound

let meow;
byId('meow').addEventListener('click', () => {
  meow ??= new Audio('sounds/meow.wav');
  meow.currentTime = 0;
  meow.play();
  cat.pet();
});

// ---------------------------------------------------------------- the newest APK
// The buttons open the releases page; when GitHub answers, they download the newest APK directly.

const loadRelease = async () => {
  const response = await fetch('https://api.github.com/repos/mjamry/catadoro/releases/latest');
  if (!response.ok) return;
  const release = await response.json();
  const apk = release.assets.find(asset => asset.name.endsWith('.apk'));
  if (!apk) return;
  document.querySelectorAll('[data-download]').forEach(link => { link.href = apk.browser_download_url; });
  byId('version').textContent = `Version ${release.tag_name.replace(/^v/, '')}, ${Math.round(apk.size / 1e6)} MB.`;
};
loadRelease().catch(() => {});
