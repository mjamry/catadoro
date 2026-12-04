import React, { useMemo } from 'react';
import { Canvas, Group, Path, Skia, SkPath } from '@shopify/react-native-skia';
import { SharedValue } from 'react-native-reanimated';
import { useTheme } from '../../theme/useTheme';
import { FaceName, earsPath, facePaths, headPath, mascotViewBox, outlinePath, tabbyPath } from './mascotPaths';
import { faceHalo } from './coats';
import { useMascotLook } from './useMascotLook';
import { ExtraFaceName, ExtraLayer, extraFacePaths } from './extraFaces';
import type { CustomCat } from '../../common/customCat';

type MascotProps = {
  width: number;
  face: FaceName | ExtraFaceName;
  // 0..1, drawn along the outline from the top centre, clockwise.
  progress: SharedValue<number> | number;
  progressColor: string;
  // A coat to show instead of the chosen one (the picker's previews).
  coat?: string;
  // A custom cat that isn't saved yet, for the import preview (#142).
  preview?: CustomCat;
};

// Widths in viewBox units (the head is 100 units wide).
const RimWidth = 7;
const InkWidth = 2;
const HaloWidth = 2.6;
const Padding = RimWidth / 2 + 1;

// Progress style P3: a cream rim sits outside the ink outline and fills with the accent colour.
// The rim and progress strokes are drawn under the head fill, so only their outer half shows.
const Mascot = ({ width, face, progress, progressColor, coat, preview }: MascotProps) => {
  const { mascot } = useTheme();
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

  const look = useMascotLook(coat, preview);

  const faceLayers = useMemo(
    () => (face === 'smile' ? (extraFacePaths.smile as ExtraLayer[]) : (facePaths[face] as ExtraLayer[])).map(layer => ({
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
        {faceLayers.map((layer, index) => (
          <React.Fragment key={`${face}-${layer.id}-${index}`}>
            {/* Dark fur: a light rim under the face lines. */}
            {look.halo && layer.id === 'ink' && (
              <Path path={layer.path} style="stroke" strokeWidth={layer.stroke ? layer.stroke + 1.4 : HaloWidth} strokeCap="round" strokeJoin="round" color={faceHalo} />
            )}
            {layer.stroke ? (
              <Path path={layer.path} style="stroke" strokeWidth={layer.stroke} strokeCap="round" strokeJoin="round" color={layer.color} />
            ) : (
              <Path path={layer.path} color={layer.color} />
            )}
          </React.Fragment>
        ))}
        <Path path={paths.outline} style="stroke" strokeWidth={InkWidth} strokeJoin="round" color={mascot.ink} />
      </Group>
    </Canvas>
  );
};

export default Mascot;
