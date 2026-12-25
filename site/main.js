import { createCat } from './cat.js';

// ---------------------------------------------------------------- the pomodoro you can drag through
// Same rules as the app (common/mood.ts): fine at first, bored after a third, sad after two thirds, happy on a break.

const FocusMinutes = 25;
const BreakMinutes = 5;
const TotalMinutes = FocusMinutes + BreakMinutes;
// One minute of the pomodoro takes this long when it plays by itself.
const MsPerMinute = 900;

// The cat's own lines from the app (common/i18n/en/catLines.ts), two per mood.
const stages = [
  { from: 0, mood: 'content', lines: ["I'm fine. Do your thing.", "Go, focus. I'll guard the sofa."] },
  { from: 25 / 3, mood: 'bored', lines: ["I'm bored…", 'Is the screen more fun than me?'] },
  { from: 50 / 3, mood: 'sad', lines: ['Please… play with me?', 'I could sit on your keyboard. Just saying.'] },
  { from: FocusMinutes, mood: 'happy', lines: ['Put the phone down, play with me!', "This break belongs to me. It's the law."] },
];

const byId = id => document.getElementById(id);
const demo = byId('demo');
const slider = byId('minute');
const playButton = byId('play');
const cat = createCat(byId('cat'));

let minute = 0;
let playing = false;
let last;

const render = () => {
  const onBreak = minute >= FocusMinutes;
  const index = stages.findLastIndex(stage => minute >= stage.from);
  const stage = stages[index];
  const end = stages[index + 1]?.from ?? TotalMinutes;
  const line = stage.lines[minute < (stage.from + end) / 2 ? 0 : 1];
  const secondsLeft = Math.ceil(((onBreak ? TotalMinutes : FocusMinutes) - minute) * 60);
  const time = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`;

  document.documentElement.classList.toggle('on-break', onBreak);
  cat.setMood(stage.mood);
  cat.setProgress(onBreak ? (minute - FocusMinutes) / BreakMinutes : minute / FocusMinutes);
  byId('phase').textContent = onBreak ? 'Break' : 'Focus';
  byId('time').textContent = time;
  byId('line').textContent = `“${line}”`;
  slider.value = minute;
  slider.setAttribute('aria-valuetext', `${onBreak ? 'Break' : 'Focus'}, ${time} left. The cat is ${stage.mood}.`);
};

const tick = now => {
  if (!playing) return;
  minute = (minute + Math.min(now - last, 100) / MsPerMinute) % TotalMinutes;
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
  minute = Math.min(Number(slider.value), TotalMinutes - 0.01);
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
