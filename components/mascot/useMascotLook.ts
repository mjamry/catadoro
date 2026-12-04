import { useMemo } from 'react';
import { Skia, SkPath } from '@shopify/react-native-skia';
import { useTheme } from '../../theme/useTheme';
import { useSettingsStore } from '../../state/Settings';
import { tabbyPath } from './mascotPaths';
import { Coat, coatById, needsFaceHalo } from './coats';
import { CustomCat, codeOfCoat } from '../../common/customCat';
import { useCustomCatsStore } from '../../state/CustomCats';

// Face lines and pupils on a catalogue coat: always dark, whatever the theme (the fur is light or has a halo).
const CoatInk = '#2A2321';

export type Look = {
  fur: string;
  ears: string;
  patterns: { path: SkPath; color: string }[];
  // Patterns of a catalogue coat are clipped to the head; the classic stripes are not.
  clipPatterns: boolean;
  ink: string;
  pupil: string;
  eyes: string;
  halo: boolean;
};

// Built when first needed, not when the app starts.
let classicTabby: SkPath | null = null;
const getClassicTabby = (): SkPath => (classicTabby ??= Skia.Path.MakeFromSVGString(tabbyPath)!);

// What the cat is made of right now: its coat (chosen or given) in the colours of the theme.
// The classic cat follows the theme (dark fur at night); catalogue coats keep their colours in every theme.
// A custom cat (#142) is drawn like a catalogue coat, with its own eye colour; `preview` shows one before it is saved.
const customCoat = (cat: CustomCat): Coat & { eyes?: string } => ({ id: 'custom', label: cat.name, base: cat.fur, ears: cat.ears, patterns: cat.patterns, eyes: cat.eyes });

export const useMascotLook = (coat?: string, preview?: CustomCat): Look => {
  const { mascot } = useTheme();
  const chosen = useSettingsStore(s => s.coat);
  const coatId = coat ?? chosen;
  const code = codeOfCoat(coatId);
  const saved = useCustomCatsStore(s => (code ? s.cats.find(c => c.code === code)?.cat : undefined));

  return useMemo(() => {
    const custom = preview ?? saved;
    const entry: (Coat & { eyes?: string }) | undefined = custom ? customCoat(custom) : coatById(coatId);
    if (!entry) {
      return {
        fur: mascot.fur,
        ears: mascot.ears,
        patterns: [{ path: getClassicTabby(), color: mascot.stripes }],
        clipPatterns: false,
        ink: mascot.ink,
        pupil: mascot.pupil,
        eyes: mascot.eyes,
        halo: false,
      };
    }
    return {
      fur: entry.base,
      ears: entry.ears,
      patterns: entry.patterns.map(p => ({ path: Skia.Path.MakeFromSVGString(p.d)!, color: p.color })),
      clipPatterns: true,
      ink: CoatInk,
      pupil: CoatInk,
      eyes: entry.eyes ?? '#FFFFFF',
      halo: needsFaceHalo(entry),
    };
  }, [coatId, mascot, preview, saved]);
};
