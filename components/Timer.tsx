import React, { useEffect } from 'react';
import { Easing, ReduceMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useAppStateStore } from '../state/AppState';
import { useTheme } from '../theme/useTheme';
import Mascot from './mascot/Mascot';
import { useSettingsStore } from '../state/Settings';
import { Mood } from '../common/mood';
import { FaceName } from './mascot/mascotPaths';

type TimerProps = {
  width: number;
  // The cat's mood face, picked by common/mood.ts (#98).
  face: FaceName;
  // The cat's mood, for the animated cat (#100).
  mood: Mood;
};

// The animated cat is loaded only when it is switched on, so the app starts exactly as before without it.
// If it cannot even be loaded, the still cat is shown.
let animatedCatModule: typeof import('./mascot/AnimatedCat').default | null | undefined;
const loadAnimatedCat = () => {
  if (animatedCatModule === undefined) {
    try {
      animatedCatModule = require('./mascot/AnimatedCat').default;
    } catch {
      animatedCatModule = null;
    }
  }
  return animatedCatModule;
};

const Timer = ({ width, face, mood }: TimerProps) => {
  const animatedCat = useSettingsStore(s => s.animatedCat);
  const { colors } = useTheme();
  const countdown = useAppStateStore(s => s.countdown);
  const totalCountdown = useAppStateStore(s => s.totalCountdown);
  const currentState = useAppStateStore(s => s.currentState);
  const isPaused = useAppStateStore(s => s.isPaused);
  const progress = useSharedValue(0);

  const isRunningPhase = currentState !== undefined && currentState !== 'idle';
  const elapsed = isRunningPhase && totalCountdown > 0
    ? Math.min(1, Math.max(0, (totalCountdown - countdown) / totalCountdown))
    : 0;

  useEffect(() => {
    if (elapsed === 0) {
      progress.value = 0;
      return;
    }
    progress.value = withTiming(elapsed, {
      duration: 1000,
      easing: Easing.linear,
      reduceMotion: ReduceMotion.System,
    });
  }, [elapsed]);

  const AnimatedCat = animatedCat ? loadAnimatedCat() : null;
  if (AnimatedCat) {
    return <AnimatedCat width={width} face={face} mood={mood} phase={currentState} isPaused={isPaused} elapsed={elapsed} progress={progress} progressColor={colors.accent} />;
  }

  return (
    <Mascot
      width={width}
      face={face}
      progress={progress}
      progressColor={colors.accent}
    />
  );
};

export default Timer;
