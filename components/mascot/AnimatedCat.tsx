import React, { useEffect } from 'react';
import { View } from 'react-native';
import { SharedValue } from 'react-native-reanimated';
import AnimatedMascot from './AnimatedMascot';
import Mascot from './Mascot';
import { useCatRig } from './useCatRig';
import { FaceName, mascotViewBox } from './mascotPaths';
import { Mood, rigMood } from '../../common/mood';
import { reportError } from '../../services/crashReporting';

type AnimatedCatProps = {
  width: number;
  mood: Mood;
  // The still face to fall back to if drawing fails.
  face: FaceName;
  progress: SharedValue<number> | number;
  progressColor: string;
};

// Same layout box as the still cat (see Mascot.tsx).
const Padding = 4.5;
const boxHeight = (width: number) => ((mascotViewBox.height + Padding * 2) * width) / (mascotViewBox.width + Padding * 2);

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

const Live = ({ width, mood, progress, progressColor }: Omit<AnimatedCatProps, 'face'>) => {
  const rig = useCatRig();

  useEffect(() => {
    rig.controller.setMood(rigMood[mood]);
  }, [mood, rig]);

  return (
    <View style={{ width, height: boxHeight(width) }}>
      <AnimatedMascot width={width} rig={rig} progress={progress} progressColor={progressColor} />
    </View>
  );
};

// The animated cat on the timer (#100): breathing, blinking, moods that fade into each other.
const AnimatedCat = ({ face, ...rest }: AnimatedCatProps) => (
  <CatBoundary fallback={<Mascot width={rest.width} face={face} progress={rest.progress} progressColor={rest.progressColor} />}>
    <Live {...rest} />
  </CatBoundary>
);

export default AnimatedCat;
