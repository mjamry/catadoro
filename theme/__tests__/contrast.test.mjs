// Run with: yarn test   (node --experimental-strip-types --test)
// WCAG contrast of the theme colours (#93): text needs 4.5:1, big text and controls 3:1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { breakColors, lightColors, mascotColors, nightBreakColors, nightColors, nightMascotColors } from '../tokens.ts';

const luminance = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const looks = { light: lightColors, 'light break': breakColors, night: nightColors, 'night break': nightBreakColors };

for (const [name, c] of Object.entries(looks)) {
  test(`${name}: text is readable on the screen, cards and muted tiles`, () => {
    for (const bg of [c.background, c.surface, c.surfaceMuted]) {
      assert.ok(ratio(c.text, bg) >= 4.5, `text on ${bg}: ${ratio(c.text, bg).toFixed(2)}`);
      assert.ok(ratio(c.textMuted, bg) >= 4.5, `muted text on ${bg}: ${ratio(c.textMuted, bg).toFixed(2)}`);
    }
  });

  test(`${name}: the accent works as a control and the label on it is readable`, () => {
    assert.ok(ratio(c.accent, c.background) >= 3, `accent on background: ${ratio(c.accent, c.background).toFixed(2)}`);
    assert.ok(ratio(c.accent, c.surface) >= 3, `accent on card: ${ratio(c.accent, c.surface).toFixed(2)}`);
    // A button label: large and bold, so 3:1 is the bar in the cream look, 4.5:1 in Night.
    const bar = name.startsWith('night') ? 4.5 : 3;
    assert.ok(ratio(c.onAccent, c.accent) >= bar, `label on accent: ${ratio(c.onAccent, c.accent).toFixed(2)}`);
  });

  test(`${name}: the change pill is readable on its soft backgrounds`, () => {
    assert.ok(ratio(c.positive, c.positiveSoft) >= 4.5, `positive: ${ratio(c.positive, c.positiveSoft).toFixed(2)}`);
    assert.ok(ratio(c.negative, c.negativeSoft) >= 4.5, `negative: ${ratio(c.negative, c.negativeSoft).toFixed(2)}`);
  });

  test(`${name}: hairlines and disabled controls stay visible against the screen`, () => {
    assert.ok(ratio(c.line, c.background) >= 1.15, `line: ${ratio(c.line, c.background).toFixed(2)}`);
    assert.ok(ratio(c.textDisabled, c.background) >= 1.9, `disabled: ${ratio(c.textDisabled, c.background).toFixed(2)}`);
  });
}

test('night mascot: light outline and face lines on dark fur, dark pupils on amber eyes, coat apart from the screen', () => {
  const m = nightMascotColors;
  assert.ok(ratio(m.ink, m.fur) >= 4.5, `ink on fur: ${ratio(m.ink, m.fur).toFixed(2)}`);
  assert.ok(ratio(m.ink, nightColors.background) >= 4.5, `outline on screen: ${ratio(m.ink, nightColors.background).toFixed(2)}`);
  assert.ok(ratio(m.pupil, m.eyes) >= 4.5, `pupil on eye: ${ratio(m.pupil, m.eyes).toFixed(2)}`);
  assert.ok(ratio(m.fur, nightColors.background) >= 1.3, `fur on screen: ${ratio(m.fur, nightColors.background).toFixed(2)}`);
});

test('day mascot keeps its ink and white eyes', () => {
  assert.ok(ratio(mascotColors.ink, mascotColors.fur) >= 4.5);
  assert.equal(mascotColors.eyes, '#FFFFFF');
});
