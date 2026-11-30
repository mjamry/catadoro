import React, { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import AppText from './AppText';
import Icon from './Icon';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { useT } from '../../common/i18n';

type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  // Shown instead of the plain number, e.g. a time "8:15" (#137).
  format?: (value: number) => string;
  // Spoken name, e.g. "Focus".
  label: string;
};

const RepeatDelay = 500;
const RepeatInterval = 110;

export const clampStep = (value: number, delta: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value + delta));

// − value unit + (UI-06.3). Holding a button keeps stepping. Replaces the old sliders.
const Stepper = ({ value, onChange, min, max, step = 1, unit, format, label }: StepperProps) => {
  const shown = format ? format(value) : String(value);
  const { colors, radius, spacing } = useTheme();
  const { t } = useT();
  // The latest value is kept in a ref so a held button keeps counting from where it is.
  const current = useRef(value);
  current.current = value;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const stop = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = undefined;
    }
  };
  useEffect(() => stop, []);

  const change = (delta: number) => {
    const next = clampStep(current.current, delta, min, max);
    if (next === current.current) {
      stop();
      return;
    }
    current.current = next;
    onChange(next);
  };

  const start = (delta: number) => {
    stop();
    change(delta);
    const repeat = () => {
      change(delta);
      timer.current = setTimeout(repeat, RepeatInterval);
    };
    timer.current = setTimeout(repeat, RepeatDelay);
  };

  const button = (delta: number) => {
    const disabled = delta < 0 ? value <= min : value >= max;
    return (
      <Pressable
        onPressIn={() => start(delta)}
        onPressOut={stop}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={t(delta < 0 ? 'common.decrease' : 'common.increase', { label })}
        accessibilityState={{ disabled }}
        hitSlop={4}
        style={({ pressed }) => ({
          width: 36,
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radius.pill,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Icon name={delta < 0 ? 'minus' : 'plus'} size={20} color={disabled ? colors.textDisabled : colors.text} />
      </Pressable>
    );
  };

  return (
    <View
      accessible={false}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surfaceMuted,
        borderRadius: radius.l,
        paddingHorizontal: 2,
      }}
    >
      {button(-step)}
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: `${shown}${unit ? ' ' + unit : ''}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => change(e.nativeEvent.actionName === 'increment' ? step : -step)}
        style={{ minWidth: 48, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' }}
      >
        <AppText style={{ fontFamily: fonts.displayRegular, fontSize: 19, lineHeight: 26 }}>{shown}</AppText>
        {unit && <AppText variant="caption" tone="muted" style={{ marginLeft: 3 }}>{unit}</AppText>}
      </View>
      {button(step)}
    </View>
  );
};

export default Stepper;
