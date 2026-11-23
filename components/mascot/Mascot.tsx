import React, { useMemo } from 'react';
import { Canvas, Group, Path, Skia, SkPath } from '@shopify/react-native-skia';
import { SharedValue } from 'react-native-reanimated';
import { useTheme } from '../../theme/useTheme';
import { useSettingsStore } from '../../state/Settings';
import { FaceName, earsPath, facePaths, headPath, mascotViewBox, outlinePath, tabbyPath } from './mascotPaths';
import { coatById, faceHalo, isDarkCoat } from './coats';

type MascotProps = {
  width: number;
  face: FaceName;
  // 0..1, drawn along the outline from the top centre, clockwise.
  progress: SharedValue<number> | number;
  progressColor: string;
  // A coat to show instead of the chosen one (the picker's previews).
  coat?: string;
};

// Widths in viewBox units (the head is 100 units wide).
const RimWidth = 7;
const InkWidth = 2;
const HaloWidth = 2.6;
const Padding = RimWidth / 2 + 1;

// Face lines and pupils on a catalogue coat: always dark, whatever the theme (the fur is light or has a halo).
const CoatInk = '#2A2321';

type Look = {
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

// Progress style P3: a cream rim sits outside the ink outline and fills with the accent colour.
// The rim and progress strokes are drawn under the head fill, so only their outer half shows.
const Mascot = ({ width, face, progress, progressColor, coat }: MascotProps) => {
  const { mascot } = useTheme();
  const chosen = useSettingsStore(s => s.coat);
  const coatId = coat ?? chosen;
  const contentWidth = mascotViewBox.width + Padding * 2;
  const contentHeight = mascotViewBox.height + Padding * 2;
  const scale = width / contentWidth;
  const height = contentHeight * scale;

  const paths = useMemo(() => ({
    outline: Skia.Path.MakeFromSVGString(outlinePath)!,
    head: Skia.Path.MakeFromSVGString(headPath)!,
    ears: Skia.Path.MakeFromSVGString(earsPath)!,
    tabby: Skia.Path.MakeFromSVGString(tabbyPath)!,
  }), []);

  // The classic cat follows the theme (dark fur at night); catalogue coats keep their colours in every theme.
  const look: Look = useMemo(() => {
    const entry = coatById(coatId);
    if (!entry) {
      return {
        fur: mascot.fur,
        ears: mascot.ears,
        patterns: [{ path: paths.tabby, color: mascot.stripes }],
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
      eyes: '#FFFFFF',
      halo: isDarkCoat(entry),
    };
  }, [coatId, mascot, paths]);

  const faceLayers = useMemo(
    () => facePaths[face].map(layer => ({
      ...layer,
      path: Skia.Path.MakeFromSVGString(layer.d)!,
      // Face lines follow the coat's ink, pupils stay dark and the eyes are white or amber (Night).
      // The angry face's "white" is a fang: it stays white.
      color: layer.id === 'ink' ? look.ink
        : layer.id === 'pupil' ? look.pupil
        : layer.id === 'white' && face !== 'angry' ? look.eyes
        : layer.fill,
    })),
    [face, look],
  );

  const patterns = look.patterns.map((p, i) => <Path key={i} path={p.path} color={p.color} />);

  return (
    <Canvas style={{ width, height }}>
      <Group transform={[{ scale }, { translateX: Padding }, { translateY: Padding }]}>
        <Path path={paths.outline} style="stroke" strokeWidth={RimWidth} strokeJoin="round" color={mascot.rim} />
        <Path
          path={paths.outline}
          style="stroke"
          strokeWidth={RimWidth}
          strokeJoin="round"
          strokeCap="butt"
          color={progressColor}
          start={0}
          end={progress}
        />
        <Path path={paths.head} color={look.fur} />
        {look.clipPatterns ? <Group clip={paths.head}>{patterns}</Group> : patterns}
        <Path path={paths.ears} color={look.ears} />
        {faceLayers.map(layer => (
          <React.Fragment key={`${face}-${layer.id}`}>
            {/* Dark fur: a light rim under the face lines. */}
            {look.halo && layer.id === 'ink' && (
              <Path path={layer.path} style="stroke" strokeWidth={HaloWidth} strokeJoin="round" color={faceHalo} />
            )}
            <Path path={layer.path} color={layer.color} />
          </React.Fragment>
        ))}
        <Path path={paths.outline} style="stroke" strokeWidth={InkWidth} strokeJoin="round" color={mascot.ink} />
      </Group>
    </Canvas>
  );
};

export default Mascot;
