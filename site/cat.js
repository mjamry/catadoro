// The Catadoro cat for the web: the app's mascot (components/mascot, common/catRig.ts) as plain SVG.
// The outline around the head is the timer, like in the app.

const HEAD = 'M43.51,85.35C20.82,84.23 5.84,76.28 1.58,63.08C-1.04,54.99 -0.44,46.65 3.53,36.00C4.09,34.51 4.51,33.13 4.47,32.96C4.43,32.78 4.08,31.23 3.69,29.52C0.44,15.29 0.34,6.75 3.39,2.27C6.56,-2.40 13.74,0.09 26.24,10.18C28.41,11.93 28.23,11.90 30.89,11.15C38.09,9.13 43.28,8.37 50.00,8.36C56.38,8.34 61.42,9.04 67.93,10.84C69.62,11.30 71.19,11.68 71.44,11.68C71.77,11.67 72.48,11.20 74.22,9.80C82.71,3.02 88.14,0.08 92.21,0.08C93.77,0.08 93.89,0.10 94.81,0.60C98.49,2.60 99.70,9.47 98.19,19.94C97.90,21.97 96.88,27.21 96.17,30.27C95.49,33.23 95.49,33.36 96.41,35.79C101.21,48.52 101.21,59.07 96.39,67.64C89.27,80.28 70.21,86.67 43.51,85.35Z';
const EARS = 'M8.42,27.45C7.84,26.98 6.87,23.03 5.97,17.52C5.57,15.05 5.57,9.65 5.97,8.33C6.94,5.14 8.72,4.65 12.46,6.54C15.67,8.16 22.03,13.52 22.37,14.90C22.54,15.57 22.41,15.70 19.52,17.70C16.66,19.67 13.14,23.01 10.67,26.08C9.26,27.83 9.05,27.96 8.42,27.45ZM90.29,27.21C90.02,26.92 89.43,26.23 88.99,25.67C86.74,22.84 82.77,19.20 79.57,17.04C77.01,15.30 77.01,15.19 79.48,12.71C84.81,7.37 90.43,4.39 92.54,5.81C93.88,6.71 94.32,8.43 94.31,12.77C94.30,16.65 93.84,19.89 92.65,24.45C91.77,27.83 91.34,28.32 90.29,27.21Z';
const STRIPES = 'M1.26,60.60C0.92,60.39 0.31,56.72 0.31,54.90C0.31,53.81 0.14,53.85 4.86,53.93C8.30,53.98 8.72,54.02 9.49,54.32C11.78,55.24 11.86,56.96 9.69,58.15C8.62,58.73 6.03,59.56 3.97,59.97C3.03,60.16 2.08,60.41 1.86,60.52C1.64,60.63 1.37,60.67 1.26,60.60ZM97.82,60.42C97.43,60.27 96.25,59.96 95.19,59.73C90.95,58.83 88.63,57.55 88.63,56.10C88.63,55.53 89.67,54.60 90.66,54.27C91.64,53.95 99.26,53.75 99.68,54.03C99.93,54.20 99.77,56.15 99.27,59.00C98.97,60.69 98.84,60.82 97.82,60.42ZM6.00,48.65C2.69,48.41 0.94,48.23 0.76,48.12C0.39,47.89 1.72,41.56 2.20,41.26C2.40,41.14 2.96,41.36 3.13,41.62C3.18,41.69 4.54,42.10 6.17,42.52C11.14,43.81 12.70,44.44 13.69,45.56C15.55,47.68 12.00,49.10 6.00,48.65ZM89.33,48.60C85.39,48.14 84.65,45.95 87.91,44.41C90.49,43.19 97.68,41.37 98.11,41.83C98.41,42.15 99.52,47.88 99.32,48.08C98.98,48.42 91.24,48.83 89.33,48.60ZM48.78,23.60C47.18,22.16 45.95,17.14 45.95,12.09C45.95,10.52 45.90,9.96 45.72,9.73C45.36,9.25 45.43,8.90 45.91,8.77C46.50,8.62 53.24,8.62 53.80,8.77L54.25,8.90L54.14,11.73C53.84,19.62 52.35,24.14 50.07,24.14C49.50,24.14 49.27,24.05 48.78,23.60ZM38.54,21.36C36.99,20.41 35.54,17.55 34.51,13.40C34.28,12.50 34.03,11.64 33.95,11.49C33.69,11.02 33.78,10.60 34.15,10.52C39.11,9.38 40.39,9.20 40.88,9.55C41.55,10.04 42.08,17.01 41.60,19.00C41.05,21.28 39.88,22.18 38.54,21.36ZM59.53,21.27C58.62,20.49 58.35,19.53 58.28,16.69C58.22,14.03 58.56,10.63 58.93,10.17C59.60,9.34 59.65,9.32 60.49,9.43C61.87,9.61 65.72,10.42 66.05,10.59C66.40,10.78 66.45,11.25 66.14,11.56C66.02,11.68 65.87,12.02 65.81,12.31C64.43,18.76 61.51,22.93 59.53,21.27Z';
const HEART = 'M0,2.6C-3.6,0 -3.2,-3 -1.4,-3C-0.6,-3 0,-2.4 0,-1.8C0,-2.4 0.6,-3 1.4,-3C3.2,-3 3.6,0 0,2.6Z';

const eye = (id, side, x) => `
  <g class="eye eye-${side}">
    <circle class="white" cx="${x}" cy="41.4" r="8.6"/>
    <g clip-path="url(#${id}-ball-${side})"><g class="pupil"><circle class="dot" cx="${x}" cy="43.4" r="4.6"/><circle cx="${x + 1.6}" cy="41.9" r="1.15" fill="#fff"/></g></g>
    <g clip-path="url(#${id}-lid-${side})"><rect class="lid fur" x="${x - 14}" y="18" width="28" height="23.4"/></g>
    <line class="lid line" x1="${x - 10.8}" y1="41.4" x2="${x + 10.8}" y2="41.4" stroke-width="1.8"/>
  </g>`;

// Clip paths are found by id, so every cat on the page needs its own.
const markup = id => `<svg class="cat" viewBox="0 0 124 112" aria-hidden="true" focusable="false">
  <defs>
    <clipPath id="${id}-head"><path class="shape" d="${HEAD}"/></clipPath>
    <clipPath id="${id}-ball-l"><circle cx="29.8" cy="41.4" r="7.95"/></clipPath><clipPath id="${id}-lid-l"><circle cx="29.8" cy="41.4" r="10.6"/></clipPath>
    <clipPath id="${id}-ball-r"><circle cx="70.2" cy="41.4" r="7.95"/></clipPath><clipPath id="${id}-lid-r"><circle cx="70.2" cy="41.4" r="10.6"/></clipPath>
  </defs>
  <g transform="translate(12,17)">
    <g class="body">
      <path class="shape rim" d="${HEAD}"/>
      <path class="shape ring" d="${HEAD}" pathLength="100"/>
      <path class="shape fur" d="${HEAD}"/>
      <g clip-path="url(#${id}-head)">
        <path class="stripes" d="${STRIPES}"/>
        <g class="when friendly happy blush"><ellipse cx="19" cy="51.5" rx="4.6" ry="2.4"/><ellipse cx="81" cy="51.5" rx="4.6" ry="2.4"/></g>
      </g>
      <path class="ears" d="${EARS}"/>
      <path class="shape line" d="${HEAD}" stroke-width="1.9"/>
      <path class="line" d="M13,53.2L25,54.9M15,62.6L25,58.6M87,53.2L75,54.9M85,62.6L75,58.6" stroke-width="1"/>
      <g class="when friendly content bored sad">${eye(id, 'l', 29.8)}${eye(id, 'r', 70.2)}</g>
      <path class="when happy line" d="M24.5,37.6L36,43L24.5,48M75.5,37.6L64,43L75.5,48" stroke-width="2.3"/>
      <path class="when friendly content happy line" d="M50,55.6V57.8M44.2,57.6Q47.1,62 50,57.8Q52.9,62 55.8,57.6" stroke-width="1.45"/>
      <path class="when bored line" d="M50,55.6V59.6M45,60.2L55,60.2" stroke-width="1.45"/>
      <path class="when sad line" d="M50,55.6V58.6M44.6,62.8Q50,56.8 55.4,62.8" stroke-width="1.45"/>
      <path class="nose" d="M45,49.7C44.2,48.5 46,48.4 50,48.4C54,48.4 55.8,48.5 55,49.8C54.1,51.8 52,54.6 50,55.7C48,54.6 45.9,51.8 45,49.7Z"/>
    </g>
    <g class="hearts"></g>
  </g>
</svg>`;

// Ears turn inside the single outline path, so the outline stays one closed line for the timer.
const EAR_DEFS = [
  { a: [4.4, 34], b: [30, 11], tip: [3, 1] },
  { a: [70, 11], b: [96, 34], tip: [97, 1] },
].map(({ a, b, tip }) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = Math.hypot(dx, dy);
  let n = [-dy / length, dx / length];
  if ((tip[0] - a[0]) * n[0] + (tip[1] - a[1]) * n[1] < 0) n = [-n[0], -n[1]];
  return { a, n, pivot: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
});

// angle: how far both ears drop outwards, in degrees; stretch: ear length.
const movePoint = ([x, y], { angle, stretch }) => {
  for (const [i, { a, n, pivot }] of EAR_DEFS.entries()) {
    const beyond = (x - a[0]) * n[0] + (y - a[1]) * n[1];
    if (beyond <= 0) continue;
    const t = Math.min(beyond / 6, 1);
    const weight = t * t * (3 - 2 * t);
    let [px, py] = [x - pivot[0], y - pivot[1]];
    const along = (px * n[0] + py * n[1]) * (stretch - 1) * weight;
    px += n[0] * along;
    py += n[1] * along;
    const r = ((i ? angle : -angle) * weight * Math.PI) / 180;
    return [pivot[0] + px * Math.cos(r) - py * Math.sin(r), pivot[1] + px * Math.sin(r) + py * Math.cos(r)];
  }
  return [x, y];
};
const template = d => d.split(/(-?\d*\.?\d+,-?\d*\.?\d+)/).map((part, i) => (i % 2 ? part.split(',').map(Number) : part));
const HEAD_TEMPLATE = template(HEAD);
const EARS_TEMPLATE = template(EARS);
const posed = (parts, pose) => parts.map((part, i) => (i % 2 ? movePoint(part, pose).map(v => v.toFixed(2)).join() : part)).join('');

// The app's moods, and "friendly" for this page only: open eyes and a smile.
const EAR_POSES = {
  friendly: { angle: -5, stretch: 1.05 },
  content: { angle: -5, stretch: 1.05 },
  bored: { angle: 10, stretch: 0.96 },
  sad: { angle: 24, stretch: 0.9 },
  happy: { angle: 2, stretch: 1 },
};

const calm = matchMedia('(prefers-reduced-motion: reduce)');

let cats = 0;

export const createCat = host => {
  cats += 1;
  host.innerHTML = markup(`cat-${cats}`);
  const svg = host.querySelector('svg');
  const ring = svg.querySelector('.ring');
  const shapes = svg.querySelectorAll('.shape');
  const ears = svg.querySelector('.ears');
  const hearts = svg.querySelector('.hearts');

  // The path starts at the chin; the timer starts at the top of the head.
  const length = ring.getTotalLength();
  let start = 0;
  let nearest = Infinity;
  for (let i = 0; i < 400; i++) {
    const point = ring.getPointAtLength((length * i) / 400);
    const distance = Math.hypot(point.x - 50, point.y - 8.36);
    if (distance < nearest) [nearest, start] = [distance, i / 4];
  }
  ring.style.strokeDashoffset = -start;

  let pose = { ...EAR_POSES.content };
  let frame;
  const drawEars = () => {
    const head = posed(HEAD_TEMPLATE, pose);
    shapes.forEach(shape => shape.setAttribute('d', head));
    ears.setAttribute('d', posed(EARS_TEMPLATE, pose));
  };
  const turnEars = to => {
    cancelAnimationFrame(frame);
    const from = pose;
    const began = performance.now();
    const step = now => {
      const t = calm.matches ? 1 : Math.min(Math.max(now - began, 0) / 450, 1);
      const k = t * t * (3 - 2 * t);
      pose = { angle: from.angle + (to.angle - from.angle) * k, stretch: from.stretch + (to.stretch - from.stretch) * k };
      drawEars();
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  let mood;
  return {
    setMood: next => {
      if (next === mood) return;
      mood = next;
      svg.dataset.mood = next;
      turnEars(EAR_POSES[next]);
    },
    // 0..1 of the running phase.
    setProgress: value => {
      const drawn = Math.min(Math.max(value, 0), 1) * 100;
      ring.style.strokeDasharray = `${drawn} ${100.01 - drawn}`;
      ring.style.visibility = drawn > 0.2 ? 'visible' : 'hidden';
    },
    // x, y: -1..1 from the cat to the pointer.
    look: (x, y) => {
      svg.style.setProperty('--look-x', `${(x * 3).toFixed(2)}px`);
      svg.style.setProperty('--look-y', `${(y * 2).toFixed(2)}px`);
    },
    pet: () => {
      svg.classList.remove('petted');
      void svg.getBoundingClientRect();
      svg.classList.add('petted');
      hearts.innerHTML = [[84, 12, 1.5], [16, 8, 1.2], [58, 2, 1]]
        .map(([x, y, size]) => `<g transform="translate(${x},${y}) scale(${size})"><path class="heart" d="${HEART}"/></g>`)
        .join('');
    },
  };
};
