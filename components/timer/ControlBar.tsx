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

// Secondary · primary · secondary (UI-04.5), all active since #80:
// idle: Reset (nothing to reset yet) · Play · Skip the upcoming phase (or +5 min right after a phase ends)
// focus (running or paused): Reset · Pause/Play · +5 min
// break (running or paused): +5 min · Pause/Play · Skip
const ControlBar = ({ phase, running, canExtend, onPlay, onPause, onExtend, onReset, onSkip }: ControlBarProps) => {
  const isBreak = phase === 'shortBreak' || phase === 'longBreak';
  const isFocus = phase === 'work';
  const extendLabel = `+${ExtendMinutes} min`;

  const left = isBreak
    ? <ControlButton icon="plus" label={extendLabel} onPress={onExtend} accessibilityLabel={`Add ${ExtendMinutes} minutes to the break`} />
    : <ControlButton icon="reset" label="Reset" onPress={onReset} disabled={!isFocus} accessibilityLabel="Reset this focus session" />;

  const right = isFocus
    ? <ControlButton icon="plus" label={extendLabel} onPress={onExtend} accessibilityLabel={`Add ${ExtendMinutes} minutes to the focus session`} />
    : canExtend
      ? <ControlButton icon="plus" label={extendLabel} onPress={onExtend} accessibilityLabel={`Add ${ExtendMinutes} more minutes`} />
      : <ControlButton icon="skip" label="Skip" onPress={onSkip} accessibilityLabel={isBreak ? 'Skip the break' : 'Skip to the next phase'} />;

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
