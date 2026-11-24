import React, { useMemo } from 'react';
import { Canvas, Circle, Group, Oval, Path, Rect, Skia, SkPath, Transforms3d } from '@shopify/react-native-skia';
import { SharedValue, useDerivedValue } from 'react-native-reanimated';
import { useTheme } from '../../theme/useTheme';
import { mascotViewBox } from './mascotPaths';
import { useMascotLook } from './useMascotLook';
import { faceHalo } from './coats';
import type { CatRigHandle } from './useCatRig';
import type { RigParams } from '../../common/catRig';

// The cat drawn from simple shapes, so its parts can move (#100). Ported from the prototype
// .dev/ux-proposal/faces/cat-rig.js: the face is eyes, eyelids, pupils and mouth strokes, the mood is a
// set of weights (see common/catRig.ts) and every number arrives through one shared value, so the
// frame loop never re-renders the tree (only a change of ear pose does, because the head path changes).

type AnimatedMascotProps = {
  width: number;
  rig: CatRigHandle;
  // 0..1, drawn along the outline from the top centre, clockwise.
  progress: SharedValue<number> | number;
  progressColor: string;
  coat?: string;
};

// Widths in viewBox units (the head is 100 units wide).
const RimWidth = 7;
const InkWidth = 2;
const Padding = RimWidth / 2 + 1;
// Room around the layout box for ears, hops and hearts. Below the box there is none: a peeking cat
// disappears at the bottom edge.
const ExtraSide = 12;
const ExtraTop = 22;

const EX = { L: 29.8, R: 70.2 };
const EY = 41.4;
const MOUTH = '#7A2E2A';
const TONGUE = '#F0868A';
const NOSE = '#E0482E';
const TEAR = '#9ED3F5';
const MOUTH_OPEN = 'M42.6,61.2Q50,56.4 57.4,61.2Q58.8,66.6 55.4,67.8Q50,65.8 44.6,67.8Q41.2,66.6 42.6,61.2Z';
const HEART = 'M0,2.6C-3.6,0 -3.2,-3 -1.4,-3C-0.6,-3 0,-2.4 0,-1.8C0,-2.4 0.6,-3 1.4,-3C3.2,-3 3.6,0 0,2.6Z';
const ZED = 'M-3,-4H3L-3,4H3';
// Where the hearts and z's start (the rig moves them from here).
const HEART_BASE = [{ x: 84, y: 14, s: 1.3 }, { x: 16, y: 10, s: 1 }, { x: 92, y: 26, s: 0.9 }];
const ZED_BASE = [{ x: 80, y: 16, s: 0.8 }, { x: 84, y: 11, s: 1 }, { x: 89, y: 5, s: 1.2 }];

const circle = (cx: number, cy: number, r: number) => Skia.PathBuilder.Make().addCircle(cx, cy, r).build();

// Shapes that never change, built when the first animated cat is drawn, not when the app starts.
let statics: { ballClip: Record<'L' | 'R', SkPath>; lidClip: Record<'L' | 'R', SkPath>; mouth: SkPath } | null = null;
const getStatics = () => (statics ??= {
  ballClip: { L: circle(EX.L, EY, 7.95), R: circle(EX.R, EY, 7.95) },
  lidClip: { L: circle(EX.L, EY, 10.6), R: circle(EX.R, EY, 10.6) },
  mouth: Skia.Path.MakeFromSVGString(MOUTH_OPEN)!,
});

const rad = (deg: number) => {
  'worklet';
  return (deg * Math.PI) / 180;
};

// Transforms applied about a point.
const about = (cx: number, cy: number, ops: Transforms3d): Transforms3d => {
  'worklet';
  return [{ translateX: cx }, { translateY: cy }, ...ops, { translateX: -cx }, { translateY: -cy }];
};

type Looks = ReturnType<typeof useMascotLook>;
type ParamsProp = { params: SharedValue<RigParams> };

// How much wider the light rim under a face line is than the line (#127).
const HaloExtra = 1.6;

// A face line in dark ink; on coats with dark fur or a dark patch it has a light rim under it, so whiskers, mouth,
// closed eyes and the eyelid read on the patch they cross.
const Ink = ({ path, width, look }: { path: string | SkPath; width: number; look: Looks }) => (
  <>
    {look.halo && <Path path={path} style="stroke" strokeWidth={width + HaloExtra} strokeCap="round" strokeJoin="round" color={faceHalo} />}
    <Path path={path} style="stroke" strokeWidth={width} strokeCap="round" strokeJoin="round" color={look.ink} />
  </>
);

const Eye = ({ side, params, look }: ParamsProp & { side: 'L' | 'R'; look: Looks }) => {
  const cx = EX[side];
  const { ballClip, lidClip } = getStatics();
  const angleKey = side === 'L' ? 'lidAngleL' : 'lidAngleR';

  const ball = useDerivedValue(() => {
    const p = params.value;
    const cy = EY + p.lidDy;
    return about(0, cy, [{ scaleY: Math.max(0.001, 1 - p.blink) }]);
  });
  const pupil = useDerivedValue(() => [{ translateX: params.value.pupilX }, { translateY: params.value.pupilY }] as Transforms3d);
  const lid = useDerivedValue(() => {
    const p = params.value;
    return [{ translateY: p.lidDy }, ...about(cx, EY, [{ rotate: rad(p[angleKey]) }])] as Transforms3d;
  });
  // The lid's way back to head coordinates: the lid's own move and the face's move, undone.
  const lidInverse = useDerivedValue(() => {
    const p = params.value;
    return [
      ...about(cx, EY, [{ rotate: -rad(p[angleKey]) }]),
      { translateY: -p.lidDy },
      { translateX: 50 },
      { translateY: 50 },
      { scaleX: 1 / p.faceSx },
      { translateX: -(50 + p.faceX) },
      { translateY: -(50 + p.faceY) },
    ] as Transforms3d;
  });
  const open = useDerivedValue(() => params.value.eyesOpen);
  const lidPatterns = look.patterns.map((pattern, i) => <Path key={i} path={pattern.path} color={pattern.color} />);

  return (
    <Group opacity={open}>
      <Group transform={ball}>
        {look.halo && <Circle cx={cx} cy={EY} r={8.6} style="stroke" strokeWidth={1.3 + HaloExtra} color={faceHalo} />}
        <Circle cx={cx} cy={EY} r={8.6} color={look.eyes} />
        <Circle cx={cx} cy={EY} r={8.6} style="stroke" strokeWidth={1.3} color={look.ink} />
        <Group clip={ballClip[side]}>
          <Group transform={pupil}>
            <Circle cx={cx} cy={43.4} r={4.6} color={look.pupil} />
            <Circle cx={cx + 1.6} cy={41.9} r={1.15} color="#FFFFFF" />
          </Group>
        </Group>
      </Group>
      {/* the eyelid: the fur over the top of the eye, tilted and lowered by the mood. It shows the fur and the
          patches behind it (the head is drawn again inside the lid, moved back), not one flat colour (#127). */}
      <Group clip={lidClip[side]}>
        <Group transform={lid} clip={{ x: cx - 14, y: 18, width: 28, height: EY - 18 }}>
          <Group transform={lidInverse}>
            <Rect x={-10} y={-10} width={120} height={120} color={look.fur} />
            {lidPatterns}
          </Group>
        </Group>
      </Group>
      <Group transform={lid}>
        <Ink path={`M${cx - 10.8},${EY}L${cx + 10.8},${EY}`} width={1.8} look={look} />
      </Group>
    </Group>
  );
};

const Squint = ({ params, look }: ParamsProp & { look: Looks }) => {
  const opacity = useDerivedValue(() => params.value.eyesSquint);
  const left = useDerivedValue(() => about(30.25, 42.8, [{ scaleX: params.value.squintSx }, { scaleY: params.value.squintSy }]));
  const right = useDerivedValue(() => about(69.75, 42.8, [{ scaleX: params.value.squintSx }, { scaleY: params.value.squintSy }]));
  return (
    <Group opacity={opacity}>
      <Group transform={left}>
        <Ink path="M24.5,37.6L36,43L24.5,48" width={2.3} look={look} />
      </Group>
      <Group transform={right}>
        <Ink path="M75.5,37.6L64,43L75.5,48" width={2.3} look={look} />
      </Group>
    </Group>
  );
};

const Face = ({ params, look }: ParamsProp & { look: Looks }) => {
  const MOUTH_PATH = getStatics().mouth;
  const faceT = useDerivedValue(() => {
    const p = params.value;
    return [{ translateX: 50 + p.faceX }, { translateY: 50 + p.faceY }, { scaleX: p.faceSx }, { translateX: -50 }, { translateY: -50 }] as Transforms3d;
  });
  const closed = useDerivedValue(() => params.value.eyesClosed);
  const brows = useDerivedValue(() => params.value.brows);
  const browsT = useDerivedValue(() => [{ translateY: params.value.browDy }] as Transforms3d);
  const mNeutral = useDerivedValue(() => params.value.mNeutral);
  const mSmile = useDerivedValue(() => params.value.mSmile);
  const smileT = useDerivedValue(() => about(50, 58, [{ scaleX: params.value.mSmileSx }, { scaleY: params.value.mSmileSy }]));
  const mFrown = useDerivedValue(() => params.value.mFrown);
  const mO = useDerivedValue(() => params.value.mO);
  const mOpen = useDerivedValue(() => params.value.mOpen);
  const openT = useDerivedValue(() => about(50, 58, [{ scaleX: params.value.mOpenSx }, { scaleY: params.value.mOpenSy }]));
  const tearO = useDerivedValue(() => params.value.tear.o);
  const tearT = useDerivedValue(() => {
    const t = params.value.tear;
    return [{ translateX: 22.6 }, { translateY: 48.6 + t.y - 2.6 }, { scale: t.s }, { translateY: 2.6 }] as Transforms3d;
  });

  return (
    <Group transform={faceT}>
      <Ink path="M13,53.2L25,54.9M15,62.6L25,58.6M87,53.2L75,54.9M85,62.6L75,58.6" width={1} look={look} />
      <Eye side="L" params={params} look={look} />
      <Eye side="R" params={params} look={look} />
      <Squint params={params} look={look} />
      <Group opacity={closed}>
        <Ink path="M21.5,43.5Q29.8,49 38,43.5" width={2} look={look} />
        <Ink path="M62,43.5Q70.2,49 78.5,43.5" width={2} look={look} />
      </Group>
      <Group opacity={brows}>
        <Group transform={browsT}>
          <Ink path="M31,32.6L39.4,37.4" width={2.1} look={look} />
          <Ink path="M69,32.6L60.6,37.4" width={2.1} look={look} />
        </Group>
      </Group>
      <Group opacity={tearO}>
        <Group transform={tearT}>
          <Path path="M0,-2.6C1.2,-0.8 1.9,0.4 1.9,1.3A1.9,1.9 0 0 1 -1.9,1.3C-1.9,0.4 -1.2,-0.8 0,-2.6Z" color={TEAR} />
          <Path path="M0,-2.6C1.2,-0.8 1.9,0.4 1.9,1.3A1.9,1.9 0 0 1 -1.9,1.3C-1.9,0.4 -1.2,-0.8 0,-2.6Z" style="stroke" strokeWidth={0.5} color={look.ink} />
        </Group>
      </Group>
      <Group opacity={mNeutral}>
        <Ink path="M50,55.6V58.8M45,62L50,58.8L55,62" width={1.35} look={look} />
      </Group>
      <Group opacity={mSmile}>
        <Group transform={smileT}>
          <Ink path="M50,55.6V57.8M44.2,57.6Q47.1,62 50,57.8Q52.9,62 55.8,57.6" width={1.45} look={look} />
        </Group>
      </Group>
      <Group opacity={mFrown}>
        <Ink path="M50,55.6V58.6M44.6,62.8Q50,56.8 55.4,62.8" width={1.45} look={look} />
      </Group>
      <Group opacity={mO}>
        <Ink path="M50,55.6V57.6" width={1.2} look={look} />
        {look.halo && <Oval x={48.3} y={57.6} width={3.4} height={4} style="stroke" strokeWidth={1 + HaloExtra} color={faceHalo} />}
        <Oval x={48.3} y={57.6} width={3.4} height={4} color={MOUTH} />
        <Oval x={48.3} y={57.6} width={3.4} height={4} style="stroke" strokeWidth={1} color={look.ink} />
      </Group>
      <Group opacity={mOpen}>
        <Ink path="M50,55.6V58.6" width={1.3} look={look} />
        <Group transform={openT}>
          {look.halo && <Path path={MOUTH_PATH} style="stroke" strokeWidth={1.3 + HaloExtra} strokeJoin="round" color={faceHalo} />}
          <Path path={MOUTH_PATH} color={MOUTH} />
          <Group clip={MOUTH_PATH}>
            <Oval x={44} y={64.6} width={12} height={6} color={TONGUE} />
          </Group>
          <Path path="M53.6,59.4L55.2,59.9L54.3,62Z" color="#FFFFFF" />
          <Path path={MOUTH_PATH} style="stroke" strokeWidth={1.3} strokeCap="round" strokeJoin="round" color={look.ink} />
        </Group>
      </Group>
      <Path path="M45,49.7C44.2,48.5 46,48.4 50,48.4C54,48.4 55.8,48.5 55,49.8C54.1,51.8 52,54.6 50,55.7C48,54.6 45.9,51.8 45,49.7Z" color={NOSE} />
    </Group>
  );
};

// The z's float over the page, not over the fur: they use the theme's ink (light at night), whatever the coat (#127).
const Zed = ({ index, params, color }: ParamsProp & { index: number; color: string }) => {
  const base = ZED_BASE[index];
  const opacity = useDerivedValue(() => params.value.zzs[index].o);
  const t = useDerivedValue(() => {
    const z = params.value.zzs[index];
    return [{ translateX: base.x + z.x }, { translateY: base.y + z.y }, { scale: base.s * z.s }] as Transforms3d;
  });
  return (
    <Group opacity={opacity} transform={t}>
      <Path path={ZED} style="stroke" strokeWidth={1.6} strokeCap="round" strokeJoin="round" color={color} />
    </Group>
  );
};

const Heart = ({ kind, index, params }: ParamsProp & { kind: 'hearts' | 'burst'; index: number }) => {
  const base = kind === 'hearts' ? HEART_BASE[index] : { x: 50, y: 4, s: 1 };
  const opacity = useDerivedValue(() => params.value[kind][index].o);
  const t = useDerivedValue(() => {
    const h = params.value[kind][index];
    return [{ translateX: base.x + h.x }, { translateY: base.y + h.y }, { scale: base.s * h.s }] as Transforms3d;
  });
  return (
    <Group opacity={opacity} transform={t}>
      <Path path={HEART} color={NOSE} />
    </Group>
  );
};

const AnimatedMascot = ({ width, rig, progress, progressColor, coat }: AnimatedMascotProps) => {
  const { mascot } = useTheme();
  const look = useMascotLook(coat);
  const { params, paths } = rig;

  const contentWidth = mascotViewBox.width + Padding * 2;
  const contentHeight = mascotViewBox.height + Padding * 2;
  const scale = width / contentWidth;
  // The layout box is the same as the still cat's; the canvas reaches beyond it on the sides and on top.
  const boxHeight = contentHeight * scale;

  const clipHead = useMemo(() => Skia.Path.MakeFromSVGString(paths.head), [paths.head]);

  const rigT = useDerivedValue(() => {
    const p = params.value;
    return about(50, 85, [{ translateX: p.rigX }, { translateY: p.rigY }, { rotate: rad(p.rigRot) }, { scaleX: p.rigSx }, { scaleY: p.rigSy }]);
  });
  const popT = useDerivedValue(() => {
    const p = params.value;
    return about(50, 85, [{ translateY: p.popY }, { scaleX: p.popSx }, { scaleY: p.popSy }]);
  });
  const breathT = useDerivedValue(() => about(50, 85, [{ scaleX: params.value.breathSx }, { scaleY: params.value.breathSy }]));
  const jigT = useDerivedValue(() => {
    const p = params.value;
    return about(50, 50, [{ translateX: p.jigX }, { translateY: p.jigY }, { rotate: rad(p.jigRot) }]);
  });

  const patterns = look.patterns.map((p, i) => <Path key={i} path={p.path} color={p.color} />);

  return (
    <Canvas
      style={{
        position: 'absolute',
        left: -ExtraSide * scale,
        top: -ExtraTop * scale,
        width: (contentWidth + ExtraSide * 2) * scale,
        height: boxHeight + ExtraTop * scale,
      }}
    >
      <Group transform={[{ scale }, { translateX: Padding + ExtraSide }, { translateY: Padding + ExtraTop }]}>
        <Group transform={rigT}>
          <Group transform={popT}>
            <Group transform={breathT}>
              <Group transform={jigT}>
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
                {clipHead && <Group clip={clipHead}>
                  {patterns}
                </Group>}
                <Path path={paths.ears} color={look.ears} />
                <Path path={paths.outline} style="stroke" strokeWidth={InkWidth} strokeJoin="round" color={mascot.ink} />
                <Face params={params} look={look} />
              </Group>
            </Group>
          </Group>
        </Group>
        {[0, 1, 2].map(i => <Zed key={`z${i}`} index={i} params={params} color={mascot.ink} />)}
        {[0, 1, 2].map(i => <Heart key={`h${i}`} kind="hearts" index={i} params={params} />)}
        {[0, 1, 2, 3, 4, 5].map(i => <Heart key={`b${i}`} kind="burst" index={i} params={params} />)}
      </Group>
    </Canvas>
  );
};

export default AnimatedMascot;
