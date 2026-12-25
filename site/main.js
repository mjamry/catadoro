import { createCat } from './cat.js';

const byId = id => document.getElementById(id);

// ---------------------------------------------------------------- the cat at the top
// It waits, bored. Pet it and it is happy for a moment. The lines are the app's own (common/i18n/en/catLines.ts).

const WaitingLines = ['Is the screen more fun than me?', 'Is it play time yet? No? Okay.', 'Hmm… that pen looks pushable.'];
const PettedLines = ['Best part of the day, right here.', 'Purr level: maximum.', "Belly rub? It's not a trap. Probably."];
const HappyMs = 3000;

const cat = createCat(byId('cat'));
let pets = 0;
let calmDown;

const say = line => { byId('line').textContent = `“${line}”`; };

cat.setMood('bored');
cat.setProgress(0);
byId('cat').addEventListener('click', () => {
  clearTimeout(calmDown);
  cat.pet();
  cat.setMood('happy');
  say(PettedLines[pets % PettedLines.length]);
  pets += 1;
  calmDown = setTimeout(() => {
    cat.setMood('bored');
    say(WaitingLines[pets % WaitingLines.length]);
  }, HappyMs);
});

addEventListener('pointermove', event => {
  const box = byId('cat').getBoundingClientRect();
  const clamp = value => Math.max(-1, Math.min(1, value));
  cat.look(clamp((event.clientX - box.left - box.width / 2) / 400), clamp((event.clientY - box.top - box.height / 2) / 300));
}, { passive: true });

// ---------------------------------------------------------------- one session in four faces
// Same rules as the app (common/mood.ts): fine at first, bored after a third, sad after two thirds, happy on a break.

for (const face of document.querySelectorAll('.face')) {
  const { mood, progress } = face.dataset;
  const still = createCat(face);
  still.setMood(mood);
  still.setProgress(Number(progress));
}

// ---------------------------------------------------------------- your own lengths
// The app's defaults and limits (common/settings.ts).

const lengths = { focus: 25, short: 5, long: 15 };
const Limits = {
  focus: { min: 5, max: 90, step: 5 },
  short: { min: 1, max: 15, step: 1 },
  long: { min: 5, max: 45, step: 5 },
};
const SessionsPerCycle = 4;

const duration = minutes => [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ');

const renderRhythm = () => {
  for (const button of document.querySelectorAll('[data-length]')) {
    const { length, by } = button.dataset;
    button.disabled = lengths[length] === (by > 0 ? Limits[length].max : Limits[length].min);
    byId(length).textContent = `${lengths[length]} min`;
  }
  const parts = Array.from({ length: SessionsPerCycle }, (_, i) => [
    ['focus', lengths.focus],
    ['rest', i < SessionsPerCycle - 1 ? lengths.short : lengths.long],
  ]).flat();
  byId('bar').innerHTML = parts.map(([kind, minutes]) => `<span class="${kind}" style="flex-grow:${minutes}">${minutes}</span>`).join('');
  byId('bar').setAttribute('aria-label', `Four sessions: ${parts.map(([kind, minutes]) => `${kind} ${minutes}`).join(', ')} minutes.`);
  byId('total').textContent = `Four sessions with breaks take ${duration(parts.reduce((sum, [, minutes]) => sum + minutes, 0))}.`;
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
  applyTheme(theme);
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
});

// ---------------------------------------------------------------- the newest APK
// The button opens the releases page; when GitHub answers, it downloads the newest APK directly.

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
