import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable } from 'react-native';
import { SharedValue } from 'react-native-reanimated';
import AnimatedMascot from './AnimatedMascot';
import Mascot from './Mascot';
import { useCatRig } from './useCatRig';
import { FaceName, mascotViewBox } from './mascotPaths';
import { Mood, rigMood } from '../../common/mood';
import { CatDirector } from '../../common/catDirector';
import type { Phase } from '../../common/cycle';
import { useCatEventStore } from '../../state/CatEvents';
import { reportError } from '../../services/crashReporting';
import * as Haptics from 'expo-haptics';
import { useSettingsStore } from '../../state/Settings';
import { useT } from '../../common/i18n';

type AnimatedCatProps = {
  width: number;
  mood: Mood;
  // What the session is doing, for the director.
  phase: 'idle' | Phase | undefined;
  isPaused: boolean;
  // Elapsed part of the running phase, 0..1.
  elapsed: number;
  // The still face to fall back to if drawing fails.
  face: FaceName;
  progress: SharedValue<number> | number;
  progressColor: string;
};

// Same layout box as the still cat (see Mascot.tsx).
const Padding = 4.5;
const boxHeight = (width: number) => ((mascotViewBox.height + Padding * 2) * width) / (mascotViewBox.width + Padding * 2);

const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

// If the animated cat fails to draw, the still cat takes its place instead of the whole screen failing.
class CatBoundary extends React.Component<{ fallback: React.ReactNode; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    reportError(error, { where: 'AnimatedCat' });
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const Live = ({ width, mood, phase, isPaused, elapsed, progress, progressColor }: Omit<AnimatedCatProps, 'face'>) => {
  const rig = useCatRig(rigMood[mood]);
  const { t } = useT();
  const { controller, running } = rig;

  // The director picks the clips; the rig plays them (#102).
  const director = useMemo(() => new CatDirector({
    isPlaying: () => controller.playing() !== null,
    play: (clip, options) => controller.play(clip, options),
    setRest: clip => controller.setRest(clip),
    burst: () => controller.burst(),
    random: Math.random,
  }), [controller]);

  useEffect(() => {
    controller.setMood(rigMood[mood]);
  }, [mood, controller]);

  useEffect(() => {
    director.setContext({ mood, phase, isPaused, progress: elapsed }, nowMs());
  }, [director, mood, phase, isPaused, elapsed]);

  // Nothing plays in the background or with the screen off; coming back mid-focus gets a double-take.
  const wasRunning = useRef(running);
  useEffect(() => {
    director.setActive(running, nowMs());
    if (running && !wasRunning.current) director.event({ type: 'backToApp' }, nowMs());
    wasRunning.current = running;
  }, [director, running]);

  // The director's clock.
  useEffect(() => {
    const id = setInterval(() => director.tick(nowMs()), 250);
    return () => clearInterval(id);
  }, [director]);

  // What the state machine reports: a focus starts, +5 min, a break starts ...
  useEffect(() => {
    let seen = useCatEventStore.getState().seq;
    return useCatEventStore.subscribe(state => {
      if (state.seq === seen) return;
      seen = state.seq;
      if (!state.event) return;
      director.event(state.event, nowMs());
      director.tick(nowMs());
    });
  }, [director]);

  // Tapping the cat pets it (#103). It only reacts: the timer is not touched.
  const pet = () => {
    const reaction = director.pet(nowMs());
    director.tick(nowMs());
    // A light tap back when the cat reacts (FT-15.3); off together with vibration in Settings.
    if (reaction && useSettingsStore.getState().vibrate) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
  };

  return (
    <Pressable
      onPress={pet}
      accessibilityRole="button"
      accessibilityLabel={t('cat.pet')}
      style={{ width, height: boxHeight(width) }}
    >
      <AnimatedMascot width={width} rig={rig} progress={progress} progressColor={progressColor} />
    </Pressable>
  );
};

// The animated cat on the timer (#100): breathing, blinking, moods that fade into each other, clips picked
// by the director, and a reaction when you tap it.
const AnimatedCat = ({ face, ...rest }: AnimatedCatProps) => (
  <CatBoundary fallback={<Mascot width={rest.width} face={face} progress={rest.progress} progressColor={rest.progressColor} />}>
    <Live {...rest} />
  </CatBoundary>
);

export default AnimatedCat;
