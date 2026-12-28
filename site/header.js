// The header, on every page: the language menu and the Light/Night switch.

// ---------------------------------------------------------------- language menu
// A plain <details> with links, so it works without this too. To add a language: its pages, a flag in img/flags
// and one line in the menu of each page.

const language = document.getElementById('language');

document.addEventListener('click', event => {
  if (!language.contains(event.target)) language.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !language.open) return;
  language.open = false;
  language.querySelector('summary').focus();
});

// ---------------------------------------------------------------- Light/Night
// The device's theme until the visitor picks one; the pick is kept in this browser.
// The first theme is set before the first paint, by the inline script in each page's head.

const root = document.documentElement;
const button = document.getElementById('theme');

const applyTheme = theme => {
  root.dataset.theme = theme;
  button.setAttribute('aria-pressed', theme === 'night');
  document.querySelector('meta[name=theme-color]').content = theme === 'night' ? '#1E1714' : '#FFF4E6';
};
const savedTheme = () => {
  try { return localStorage.getItem('theme'); } catch { return null; }
};

applyTheme(root.dataset.theme);
button.addEventListener('click', () => {
  const theme = root.dataset.theme === 'night' ? 'light' : 'night';
  applyTheme(theme);
  try { localStorage.setItem('theme', theme); } catch { /* private mode: it lasts until the page closes */ }
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
  if (!savedTheme()) applyTheme(event.matches ? 'night' : 'light');
});
