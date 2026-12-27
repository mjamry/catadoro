import { createCat } from './cat.js';
import './header.js';

const byId = id => document.getElementById(id);

// ---------------------------------------------------------------- texts
// The page's own texts are in its HTML; these are the ones that change. The cat's lines are the app's
// (common/i18n/en|pl/catLines.ts).

const texts = {
  en: {
    waiting: ['I believe in you. And in snacks.', 'You work, I purr. Fair deal.', "I'll just be here. Being adorable."],
    petted: ['Best part of the day, right here.', 'Purr level: maximum.', "Belly rub? It's not a trap. Probably."],
    quote: line => `“${line}”`,
    version: (number, size) => `Version ${number}, ${size} MB.`,
  },
  pl: {
    waiting: ['Wierzę w ciebie. I w przekąski.', 'Ty pracujesz, ja mruczę. Uczciwie.', 'Siedzę tu i wyglądam uroczo.'],
    petted: ['Najlepsza część dnia. Właśnie teraz.', 'Poziom mruczenia: maksymalny.', 'Brzuszek? To nie pułapka. Chyba.'],
    quote: line => `„${line}”`,
    version: (number, size) => `Wersja ${number}, ${size} MB.`,
  },
};
const text = texts[document.documentElement.lang];

// ---------------------------------------------------------------- the cat at the top
// It smiles at you. Pet it and it purrs for a moment.

const HappyMs = 3000;

const cat = createCat(byId('cat'));
let pets = 0;
let calmDown;

const say = line => { byId('line').textContent = text.quote(line); };

cat.setMood('friendly');
cat.setProgress(0);
byId('cat').addEventListener('click', () => {
  clearTimeout(calmDown);
  cat.pet();
  cat.setMood('happy');
  say(text.petted[pets % text.petted.length]);
  pets += 1;
  calmDown = setTimeout(() => {
    cat.setMood('friendly');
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
