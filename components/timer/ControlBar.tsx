import React from 'react';
import { View } from 'react-native';
import ControlButton from './ControlButton';

export const ExtendMinutes = 5;

type ControlBarProps = {
  phase: string | undefined;
  running: boolean;
  // A phase just ran out on its own: "+5 min" continues it instead of Skip.
  canExtend: boolean;
  onPlay: () => void;
  onPause: () => void;
  onExtend: () => void;
  onReset: () => void;
  onSkip: () => void;
};

// Secondary · primary · secondary (UI-04.5), all active since #80. "+5 min" always sits on the right, so it never
// jumps from one side to the other between a focus and a break (#125):
// focus (running or paused): Reset · Pause/Play · +5 min
// break (running or paused): Skip · Pause/Play · +5 min
// idle: Skip the upcoming phase · Play · +5 min (greyed out, unless a phase just ended and can be continued)
const ControlBar = ({ phase, running, canExtend, onPlay, onPause, onExtend, onReset, onSkip }: ControlBarProps) => {
  const isBreak = phase === 'shortBreak' || phase === 'longBreak';
  const isFocus = phase === 'work';
  const extendLabel = `+${ExtendMinutes} min`;

  const left = isFocus
    ? <ControlButton icon="reset" label="Reset" onPress={onReset} accessibilityLabel="Reset this focus session" />
    : <ControlButton icon="skip" label="Skip" onPress={onSkip} accessibilityLabel={isBreak ? 'Skip the break' : 'Skip to the next phase'} />;

  const extendable = isFocus || isBreak || canExtend;
  const extendDescription = isFocus
    ? `Add ${ExtendMinutes} minutes to the focus session`
    : isBreak
      ? `Add ${ExtendMinutes} minutes to the break`
      : `Add ${ExtendMinutes} more minutes`;
  const right = <ControlButton icon="plus" label={extendLabel} onPress={onExtend} disabled={!extendable} accessibilityLabel={extendDescription} />;

  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start' }}>
      {left}
      {running
        ? <ControlButton icon="pause" primary onPress={onPause} accessibilityLabel="Pause" />
        : <ControlButton icon="play" primary onPress={onPlay} accessibilityLabel="Start" />}
      {right}
    </View>
  );
};

export default ControlBar;
