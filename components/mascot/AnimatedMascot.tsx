import React, { useMemo } from 'react';
import { Canvas, Circle, Group, Oval, Path, Rect, Skia, SkPath, Transforms3d } from '@shopify/react-native-skia';
import { SharedValue, useDerivedValue } from 'react-native-reanimated';
import { useTheme } from '../../theme/useTheme';
import { mascotViewBox } from './mascotPaths';
import { useMascotLook } from './useMascotLook';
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
const BLUSH = '#F4A493';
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
  const open = useDerivedValue(() => params.value.eyesOpen);

  return (
    <Group opacity={open}>
      <Group transform={ball}>
        <Circle cx={cx} cy={EY} r={8.6} color={look.eyes} />
        <Circle cx={cx} cy={EY} r={8.6} style="stroke" strokeWidth={1.3} color={look.ink} />
        <Group clip={ballClip[side]}>
          <Group transform={pupil}>
            <Circle cx={cx} cy={43.4} r={4.6} color={look.pupil} />
            <Circle cx={cx + 1.6} cy={41.9} r={1.15} color="#FFFFFF" />
          </Group>
        </Group>
      </Group>
      {/* the eyelid: a patch of fur over the top of the eye, tilted and lowered by the mood */}
      <Group clip={lidClip[side]}>
        <Group transform={lid}>
          <Rect x={cx - 14} y={18} width={28} height={EY - 18} color={look.fur} />
        </Group>
      </Group>
      <Group transform={lid}>
        <Path path={`M${cx - 10.8},${EY}L${cx + 10.8},${EY}`} style="stroke" strokeWidth={1.8} strokeCap="round" color={look.ink} />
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
        <Path path="M24.5,37.6L36,43L24.5,48" style="stroke" strokeWidth={2.3} strokeCap="round" strokeJoin="round" color={look.ink} />
      </Group>
      <Group transform={right}>
        <Path path="M75.5,37.6L64,43L75.5,48" style="stroke" strokeWidth={2.3} strokeCap="round" strokeJoin="round" color={look.ink} />
      </Group>
    </Group>
  );
};

const Face = ({ params, look }: ParamsProp & { look: Looks }) => {
  const MOUTH_PATH = getStatics().mouth;
  const stroke = { style: 'stroke' as const, strokeCap: 'round' as const, strokeJoin: 'round' as const, color: look.ink };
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
      <Path path="M13,53.2L25,54.9M15,62.6L25,58.6M87,53.2L75,54.9M85,62.6L75,58.6" strokeWidth={1} {...stroke} />
      <Eye side="L" params={params} look={look} />
      <Eye side="R" params={params} look={look} />
      <Squint params={params} look={look} />
      <Group opacity={closed}>
        <Path path="M21.5,43.5Q29.8,49 38,43.5" strokeWidth={2} {...stroke} />
        <Path path="M62,43.5Q70.2,49 78.5,43.5" strokeWidth={2} {...stroke} />
      </Group>
      <Group opacity={brows}>
        <Group transform={browsT}>
          <Path path="M31,32.6L39.4,37.4" strokeWidth={2.1} {...stroke} />
          <Path path="M69,32.6L60.6,37.4" strokeWidth={2.1} {...stroke} />
        </Group>
      </Group>
      <Group opacity={tearO}>
        <Group transform={tearT}>
          <Path path="M0,-2.6C1.2,-0.8 1.9,0.4 1.9,1.3A1.9,1.9 0 0 1 -1.9,1.3C-1.9,0.4 -1.2,-0.8 0,-2.6Z" color={TEAR} />
          <Path path="M0,-2.6C1.2,-0.8 1.9,0.4 1.9,1.3A1.9,1.9 0 0 1 -1.9,1.3C-1.9,0.4 -1.2,-0.8 0,-2.6Z" style="stroke" strokeWidth={0.5} color={look.ink} />
        </Group>
      </Group>
      <Group opacity={mNeutral}>
        <Path path="M50,55.6V58.8M45,62L50,58.8L55,62" strokeWidth={1.35} {...stroke} />
      </Group>
      <Group opacity={mSmile}>
        <Group transform={smileT}>
          <Path path="M50,55.6V57.8M44.2,57.6Q47.1,62 50,57.8Q52.9,62 55.8,57.6" strokeWidth={1.45} {...stroke} />
        </Group>
      </Group>
      <Group opacity={mFrown}>
        <Path path="M50,55.6V58.6M44.6,62.8Q50,56.8 55.4,62.8" strokeWidth={1.45} {...stroke} />
      </Group>
      <Group opacity={mO}>
        <Path path="M50,55.6V57.6" strokeWidth={1.2} {...stroke} />
        <Oval x={48.3} y={57.6} width={3.4} height={4} color={MOUTH} />
        <Oval x={48.3} y={57.6} width={3.4} height={4} style="stroke" strokeWidth={1} color={look.ink} />
      </Group>
      <Group opacity={mOpen}>
        <Path path="M50,55.6V58.6" strokeWidth={1.3} {...stroke} />
        <Group transform={openT}>
          <Path path={MOUTH_PATH} color={MOUTH} />
          <Group clip={MOUTH_PATH}>
            <Oval x={44} y={64.6} width={12} height={6} color={TONGUE} />
          </Group>
          <Path path="M53.6,59.4L55.2,59.9L54.3,62Z" color="#FFFFFF" />
          <Path path={MOUTH_PATH} strokeWidth={1.3} {...stroke} />
        </Group>
      </Group>
      <Path path="M45,49.7C44.2,48.5 46,48.4 50,48.4C54,48.4 55.8,48.5 55,49.8C54.1,51.8 52,54.6 50,55.7C48,54.6 45.9,51.8 45,49.7Z" color={NOSE} />
    </Group>
  );
};

const Zed = ({ index, params, look }: ParamsProp & { index: number; look: Looks }) => {
  const base = ZED_BASE[index];
  const opacity = useDerivedValue(() => params.value.zzs[index].o);
  const t = useDerivedValue(() => {
    const z = params.value.zzs[index];
    return [{ translateX: base.x + z.x }, { translateY: base.y + z.y }, { scale: base.s * z.s }] as Transforms3d;
  });
  return (
    <Group opacity={opacity} transform={t}>
      <Path path={ZED} style="stroke" strokeWidth={1.6} strokeCap="round" strokeJoin="round" color={look.ink} />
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
  const blush = useDerivedValue(() => params.value.blush);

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
                  <Group opacity={blush}>
                    <Oval x={14.4} y={49.1} width={9.2} height={4.8} color={BLUSH} />
                    <Oval x={76.4} y={49.1} width={9.2} height={4.8} color={BLUSH} />
                  </Group>
                </Group>}
                <Path path={paths.ears} color={look.ears} />
                <Path path={paths.outline} style="stroke" strokeWidth={InkWidth} strokeJoin="round" color={mascot.ink} />
                <Face params={params} look={look} />
              </Group>
            </Group>
          </Group>
        </Group>
        {[0, 1, 2].map(i => <Zed key={`z${i}`} index={i} params={params} look={look} />)}
        {[0, 1, 2].map(i => <Heart key={`h${i}`} kind="hearts" index={i} params={params} />)}
        {[0, 1, 2, 3, 4, 5].map(i => <Heart key={`b${i}`} kind="burst" index={i} params={params} />)}
      </Group>
    </Canvas>
  );
};

export default AnimatedMascot;
