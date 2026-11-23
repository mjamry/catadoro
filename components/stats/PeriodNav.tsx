import React from 'react';
import { Pressable, View } from 'react-native';
import AppText from '../ui/AppText';
import Icon from '../ui/Icon';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';

type PeriodNavProps = {
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  // The next period is in the future: there is nothing to show yet.
  nextDisabled?: boolean;
  previousDisabled?: boolean;
};

// "‹ Nov 2 – 8 ›" (UI-09.2).
const PeriodNav = ({ label, onPrevious, onNext, nextDisabled, previousDisabled }: PeriodNavProps) => {
  const { colors } = useTheme();
  const arrow = (direction: 'back' | 'chevron', onPress: () => void, disabled: boolean | undefined, name: string) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={8}
      style={({ pressed }) => ({ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <Icon name={direction} size={26} color={disabled ? colors.textDisabled : colors.text} />
    </Pressable>
  );

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      {arrow('back', onPrevious, previousDisabled, 'Previous period')}
      <AppText variant="bodyStrong" accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyExtraBold }}>{label}</AppText>
      {arrow('chevron', onNext, nextDisabled, 'Next period')}
    </View>
  );
};

export default PeriodNav;
