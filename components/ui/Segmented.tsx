import React from 'react';
import { Pressable, View } from 'react-native';
import AppText from './AppText';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';

export type SegmentedOption<T extends string> = {
  key: T;
  label: string;
  // Shown but not selectable (e.g. a view that is not built yet).
  disabled?: boolean;
};

type SegmentedProps<T extends string> = {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (key: T) => void;
};

// Pill switch like "Week | Month | Year" (UI-09.1).
const Segmented = <T extends string>({ options, value, onChange }: SegmentedProps<T>) => {
  const { colors, radius, elevation } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderRadius: radius.xl, padding: 4 }}
    >
      {options.map(option => {
        const selected = option.key === value;
        return (
          <Pressable
            key={option.key}
            disabled={option.disabled}
            onPress={() => onChange(option.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected, disabled: option.disabled }}
            style={[
              {
                flex: 1,
                minHeight: 44,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radius.l,
              },
              selected && { backgroundColor: colors.surface },
              selected && elevation.card,
            ]}
          >
            <AppText
              variant="bodyStrong"
              tone={selected ? 'default' : 'muted'}
              style={{ fontFamily: fonts.bodyExtraBold, opacity: option.disabled ? 0.45 : 1 }}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
};

export default Segmented;
