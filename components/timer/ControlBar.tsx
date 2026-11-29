import React from 'react';
import { View } from 'react-native';
import ControlButton from './ControlButton';
import { useT } from '../../common/i18n';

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
  const { t } = useT();
  const extendLabel = t('timer.control.extend', { minutes: ExtendMinutes });

  const left = isFocus
    ? <ControlButton icon="reset" label={t('timer.control.reset')} onPress={onReset} accessibilityLabel={t('timer.a11y.resetFocus')} />
    : <ControlButton icon="skip" label={t('timer.control.skip')} onPress={onSkip} accessibilityLabel={isBreak ? t('timer.a11y.skipBreak') : t('timer.a11y.skipNext')} />;

  const extendable = isFocus || isBreak || canExtend;
  const extendDescription = isFocus
    ? t('timer.a11y.extendFocus', { count: ExtendMinutes })
    : isBreak
      ? t('timer.a11y.extendBreak', { count: ExtendMinutes })
      : t('timer.a11y.extendMore', { count: ExtendMinutes });
  const right = <ControlButton icon="plus" label={extendLabel} onPress={onExtend} disabled={!extendable} accessibilityLabel={extendDescription} />;

  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start' }}>
      {left}
      {running
        ? <ControlButton icon="pause" primary onPress={onPause} accessibilityLabel={t('timer.control.pause')} />
        : <ControlButton icon="play" primary onPress={onPlay} accessibilityLabel={t('timer.control.start')} />}
      {right}
    </View>
  );
};

export default ControlBar;
