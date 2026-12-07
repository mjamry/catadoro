"""Builds static Fredoka fonts with the Polish letters the upstream font lacks.

Fredoka (Google Fonts, OFL 1.1, no Reserved Font Name) has no ą ć ę ń ś ź ż
or their capitals. Android then draws those letters in the system font, so
titles look broken. This script cuts static weights out of the upstream
variable font and adds the missing letters as composite glyphs (base letter +
the font's own acute, dot and ogonek marks), the same way the font builds ó.

Usage (needs fonttools):
  python scripts/fonts/build-fredoka-pl.py <Fredoka[wdth,wght].ttf> assets/fonts
The variable font comes from github.com/google/fonts, ofl/fredoka.
"""
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphComponent
from fontTools.varLib import instancer

WEIGHTS = {400: 'Regular', 600: 'SemiBold', 700: 'Bold'}
CAP_LIFT = 190  # how far the font lifts marks for capitals (see Oacute)


def bounds(font, name):
    glyf = font['glyf']
    g = glyf[name]
    g.recalcBounds(glyf)
    return g.xMin, g.yMin, g.xMax, g.yMax


def centre(font, name):
    x0, _, x1, _ = bounds(font, name)
    return (x0 + x1) / 2


def top_mark(font, base, mark, lift):
    """Mark centred over the base letter, like Oacute."""
    return round(centre(font, base) - centre(font, mark)), lift


def ogonek_join(font):
    """x where the ogonek joins the letter: the middle of its flat top."""
    coords, _, _ = font['glyf']['uni0328'].getCoordinates(font['glyf'])
    top = max(y for _, y in coords)
    xs = [x for x, y in coords if y == top]
    return (min(xs) + max(xs)) / 2


def ogonek(font, base, inset):
    """Ogonek hung under the base letter, joined `inset` units in from its right edge.
    A negative inset means: from the letter's centre, to the right."""
    _, _, bx1, _ = bounds(font, base)
    target = bx1 - inset if inset >= 0 else centre(font, base) - inset
    return round(target - ogonek_join(font)), 10


def dot_lift(font, cap):
    """Dot aligned with the dot of i (lowercase) or lifted like caps marks."""
    _, _, _, i_top = bounds(font, 'i')
    _, _, _, d_top = bounds(font, 'uni0307')
    return i_top - d_top + (CAP_LIFT if cap else 0)


def letters(font):
    acute = lambda b, cap: ('acutecomb', top_mark(font, b, 'acutecomb', CAP_LIFT if cap else 0))
    dot = lambda b, cap: ('uni0307', top_mark(font, b, 'uni0307', dot_lift(font, cap)))
    return {
        0x0107: ('cacute', 'c', acute('c', False)), 0x0106: ('Cacute', 'C', acute('C', True)),
        0x0144: ('nacute', 'n', acute('n', False)), 0x0143: ('Nacute', 'N', acute('N', True)),
        0x015B: ('sacute', 's', acute('s', False)), 0x015A: ('Sacute', 'S', acute('S', True)),
        0x017A: ('zacute', 'z', acute('z', False)), 0x0179: ('Zacute', 'Z', acute('Z', True)),
        0x017C: ('zdotaccent', 'z', dot('z', False)), 0x017B: ('Zdotaccent', 'Z', dot('Z', True)),
        # ą Ą: under the right stem/leg; Ę: under the end of the bottom bar; ę: right of the bowl's centre.
        0x0105: ('aogonek', 'a', ('uni0328', ogonek(font, 'a', 50))),
        0x0104: ('Aogonek', 'A', ('uni0328', ogonek(font, 'A', 55))),
        0x0119: ('eogonek', 'e', ('uni0328', ogonek(font, 'e', -50))),
        0x0118: ('Eogonek', 'E', ('uni0328', ogonek(font, 'E', 80))),
    }


def component(name, x, y):
    c = GlyphComponent()
    c.glyphName, c.x, c.y, c.flags = name, x, y, 0
    return c


def add_letters(font):
    glyf, hmtx = font['glyf'], font['hmtx']
    order = font.getGlyphOrder()
    added = {}
    for code, (name, base, (mark, (x, y))) in letters(font).items():
        if name in glyf.glyphs:
            continue
        g = Glyph()
        g.numberOfContours = -1
        g.components = [component(base, 0, 0), component(mark, x, y)]
        # Use the base letter's metrics, so spacing matches the plain letter.
        g.components[0].flags = 0x0200  # USE_MY_METRICS
        glyf.glyphs[name] = g
        order.append(name)
        hmtx.metrics[name] = hmtx[base]
        added[code] = name
    font.setGlyphOrder(order)
    glyf.glyphOrder = order
    for name in added.values():
        glyf[name].recalcBounds(glyf)
        hmtx.metrics[name] = (hmtx[name][0], glyf[name].xMin)
    for table in font['cmap'].tables:
        if table.isUnicode():
            table.cmap.update(added)
    if 'post' in font and font['post'].formatType == 2:
        font['post'].extraNames = []
    font['maxp'].numGlyphs = len(order)
    return added


def main(src, out_dir):
    for weight, style in WEIGHTS.items():
        font = instancer.instantiateVariableFont(TTFont(src), {'wght': weight, 'wdth': 100}, updateFontNames=True)
        added = add_letters(font)
        path = f'{out_dir}/Fredoka_{weight}{style}.ttf'
        font.save(path)
        print(path, 'added', len(added), 'letters')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
