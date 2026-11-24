import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { SharedValue, useSharedValue } from 'react-native-reanimated';
import { CatRig, EarPaths, PlayOptions, RigMood, RigParams, earPaths, restParams } from '../../common/catRig';
import { ClipName, clips } from '../../common/catClips';

// What the rest of the app uses to direct the cat (#101, #102).
export type CatController = {
  play: (name: ClipName, options?: PlayOptions) => void;
  // A clip that loops whenever nothing else plays (dozing, purring).
  setRest: (name: ClipName | null) => void;
  setMood: (mood: RigMood) => void;
  // A burst of hearts (a long break starts).
  burst: () => void;
  stop: () => void;
  // The clip playing right now, if any.
  playing: () => string | null;
  // Called when a one-shot clip ends.
  onClipEnd: (callback: ((name: string) => void) | undefined) => void;
};

export type CatRigHandle = {
  controller: CatController;
  // Numbers for the drawing, written every frame.
  params: SharedValue<RigParams>;
  // Head, ears and outline for the current ear pose: only changes while the ears move.
  paths: EarPaths;
  // The app is in front and the screen is shown: the cat is alive.
  running: boolean;
};

const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

// Runs the cat's rig on a frame loop and hands the numbers to the drawing (#100).
// It runs only while the app is in front and the screen is shown; calm frames (nothing playing) are drawn
// at half rate, which is plenty for breathing and blinks and saves battery during a long focus.
export const useCatRig = (initialMood?: RigMood): CatRigHandle => {
  const rigRef = useRef<CatRig | null>(null);
  const firstParams = useRef<RigParams | null>(null);
  if (!rigRef.current) {
    rigRef.current = new CatRig(clips);
    // The cat appears wearing its mood, not a neutral glare that eases into it (#123).
    if (initialMood) rigRef.current.setMood(initialMood);
    firstParams.current = initialMood ? rigRef.current.update(nowMs()) : restParams();
  }
  const rig = rigRef.current;

  const params = useSharedValue<RigParams>(firstParams.current!);
  const [paths, setPaths] = useState<EarPaths>(() => earPaths({ l: 0, r: 0, ls: 1, rs: 1 }));
  const lastEars = useRef([0, 0, 1, 1]);

  const focused = useIsFocused();
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const running = focused && foreground;

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => sub.remove();
  }, []);

  // The system's reduce-motion setting: the face still changes, nothing moves.
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(value => { rig.reduceMotion = value; }).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', value => { rig.reduceMotion = value; });
    return () => sub.remove();
  }, [rig]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let skip = false;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (rig.playing === null) {
        skip = !skip;
        if (skip) return;
      }
      const p = rig.update(nowMs());
      params.value = p;
      const last = lastEars.current;
      if (
        Math.abs(p.earL - last[0]) > 0.02 || Math.abs(p.earR - last[1]) > 0.02 ||
        Math.abs(p.earLs - last[2]) > 0.0005 || Math.abs(p.earRs - last[3]) > 0.0005
      ) {
        lastEars.current = [p.earL, p.earR, p.earLs, p.earRs];
        setPaths(earPaths({ l: p.earL, r: p.earR, ls: p.earLs, rs: p.earRs }));
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, rig, params]);

  const controller = useMemo<CatController>(() => ({
    play: (name, options) => rig.play(name, nowMs(), options),
    setRest: name => rig.setRest(name, nowMs()),
    setMood: mood => rig.setMood(mood),
    burst: () => rig.burst(nowMs()),
    stop: () => rig.stop(),
    playing: () => rig.playing,
    onClipEnd: callback => { rig.onClipEnd = callback; },
  }), [rig]);

  return { controller, params, paths, running };
};
