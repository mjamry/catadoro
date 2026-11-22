import React from 'react';
import { ActivityIndicator, Pressable } from 'react-native';
import AppText from './AppText';
import { useTheme } from '../../theme/useTheme';

type ButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  accessibilityHint?: string;
};

// Full-width main action (dark), as in the sheets of the mockups.
export const PrimaryButton = ({ title, onPress, disabled, busy, accessibilityHint, tone = 'ink' }: ButtonProps & { tone?: 'ink' | 'accent' }) => {
  const { colors, radius, spacing } = useTheme();
  const background = tone === 'accent' ? colors.accent : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => ({
        marginTop: spacing.l,
        minHeight: 56,
        borderRadius: radius.xl,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      {busy
        ? <ActivityIndicator color={colors.surface} />
        : <AppText variant="bodyStrong" style={{ color: colors.surface, fontSize: 18 }}>{title}</AppText>}
    </Pressable>
  );
};

// Quiet secondary action under the main one ("Not now").
export const GhostButton = ({ title, onPress, disabled, accessibilityHint }: ButtonProps) => {
  const { spacing } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => ({
        marginTop: spacing.xs,
        minHeight: 48,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <AppText variant="bodyStrong" tone="muted">{title}</AppText>
    </Pressable>
  );
};

// Small rounded action inside cards and list rows.
export const PillButton = ({ title, onPress, tone = 'ink', accessibilityHint }: ButtonProps & { tone?: 'ink' | 'mint' }) => {
  const { colors, spacing, radius, tileTones } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      hitSlop={4}
      style={({ pressed }) => ({
        minHeight: 40,
        paddingHorizontal: spacing.l,
        borderRadius: radius.pill,
        backgroundColor: tone === 'mint' ? tileTones.break.icon : colors.text,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <AppText variant="label" style={{ color: colors.surface, fontSize: 14 }}>{title}</AppText>
    </Pressable>
  );
};
