import { createCat } from './cat.js';
import './theme.js';

const byId = id => document.getElementById(id);

// ---------------------------------------------------------------- texts
// The page's own texts are in its HTML; these are the ones that change. The cat's lines are the app's
// (common/i18n/en|pl/catLines.ts).

const texts = {
  en: {
    waiting: ['Is the screen more fun than me?', 'Is it play time yet? No? Okay.', 'Hmm… that pen looks pushable.'],
    petted: ['Best part of the day, right here.', 'Purr level: maximum.', "Belly rub? It's not a trap. Probably."],
    quote: line => `“${line}”`,
    focus: 'focus',
    rest: 'rest',
    bar: parts => `Four sessions: ${parts} minutes.`,
    total: time => `Four sessions with breaks take ${time}.`,
    version: (number, size) => `Version ${number}, ${size} MB.`,
  },
  pl: {
    waiting: ['Ekran jest fajniejszy ode mnie?', 'Już zabawa? Nie? No dobra.', 'Hmm… ten długopis aż prosi o strącenie.'],
    petted: ['Najlepsza część dnia. Właśnie teraz.', 'Poziom mruczenia: maksymalny.', 'Brzuszek? To nie pułapka. Chyba.'],
    quote: line => `„${line}”`,
    focus: 'skupienie',
    rest: 'przerwa',
    bar: parts => `Cztery sesje, w minutach: ${parts}.`,
    total: time => `Cztery sesje z przerwami trwają ${time}.`,
    version: (number, size) => `Wersja ${number}, ${size} MB.`,
  },
};
const text = texts[document.documentElement.lang];

// "Also in Polish" (or English) at the top, only for visitors whose browser prefers the other language.
const preferred = navigator.languages.map(tag => tag.slice(0, 2)).find(language => texts[language]);
if (preferred && preferred !== document.documentElement.lang) byId('other-language').hidden = false;

// ---------------------------------------------------------------- the cat at the top
// It waits, bored. Pet it and it is happy for a moment.

const HappyMs = 3000;

const cat = createCat(byId('cat'));
let pets = 0;
let calmDown;

const say = line => { byId('line').textContent = text.quote(line); };

cat.setMood('bored');
cat.setProgress(0);
byId('cat').addEventListener('click', () => {
  clearTimeout(calmDown);
  cat.pet();
  cat.setMood('happy');
  say(text.petted[pets % text.petted.length]);
  pets += 1;
  calmDown = setTimeout(() => {
    cat.setMood('bored');
    say(text.waiting[pets % text.waiting.length]);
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
  byId('bar').setAttribute('aria-label', text.bar(parts.map(([kind, minutes]) => `${text[kind]} ${minutes}`).join(', ')));
  byId('total').textContent = text.total(duration(parts.reduce((sum, [, minutes]) => sum + minutes, 0)));
};

document.querySelector('.steppers').addEventListener('click', event => {
  const { length, by } = event.target.dataset;
  if (!length) return;
  const { min, max, step } = Limits[length];
  lengths[length] = Math.min(max, Math.max(min, lengths[length] + step * Number(by)));
  renderRhythm();
});
renderRhythm();

// ---------------------------------------------------------------- the alert sound

let meow;
byId('meow').addEventListener('click', () => {
  meow ??= new Audio(new URL('sounds/meow.wav', import.meta.url));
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
  byId('version').textContent = text.version(release.tag_name.replace(/^v/, ''), Math.round(apk.size / 1e6));
};
loadRelease().catch(() => {});
