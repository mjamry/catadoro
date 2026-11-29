import React from 'react';
import { DimensionValue, Pressable, View } from 'react-native';
import AppText from './AppText';
import Icon from './Icon';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { ThemeColors, lightColors, nightColors } from '../../theme/tokens';
import type { ThemeId } from '../../common/settings';
import { TextKey, useT } from '../../common/i18n';

type ThemeSwatchesProps = {
  value: ThemeId;
  onChange: (theme: ThemeId) => void;
};

const options: { id: ThemeId; label: TextKey; hint: TextKey }[] = [
  { id: 'light', label: 'settings.theme.light', hint: 'settings.theme.light.hint' },
  { id: 'night', label: 'settings.theme.night', hint: 'settings.theme.night.hint' },
  { id: 'system', label: 'settings.theme.system', hint: 'settings.theme.system.hint' },
];

const PreviewHeight = 72;

// A miniature screen: background, a card and an accent dot, in the colours of that look.
const Mini = ({ colors, width }: { colors: ThemeColors; width: DimensionValue }) => (
  <View style={{ width, height: PreviewHeight, backgroundColor: colors.background, padding: 8, justifyContent: 'flex-end' }}>
    <View style={{ height: 26, borderRadius: 8, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }} />
      <View style={{ height: 4, flex: 1, marginLeft: 6, borderRadius: 2, backgroundColor: colors.line }} />
    </View>
  </View>
);

// Light / Night / System as three small previews with a check on the chosen one (UI-08.1).
const ThemeSwatches = ({ value, onChange }: ThemeSwatchesProps) => {
  const { colors, radius, spacing } = useTheme();
  const { t } = useT();

  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: spacing.m, padding: spacing.m }}>
      {options.map(option => {
        const selected = option.id === value;
        return (
          <Pressable
            key={option.id}
            onPress={() => onChange(option.id)}
            accessibilityRole="radio"
            accessibilityLabel={t('settings.theme.label', { label: t(option.label), hint: t(option.hint) })}
            accessibilityState={{ checked: selected }}
            style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.85 : 1 })}
          >
            <View
              style={{
                borderRadius: radius.l,
                borderWidth: 2,
                borderColor: selected ? colors.accent : colors.line,
                overflow: 'hidden',
              }}
            >
              {option.id === 'system' ? (
                <View style={{ flexDirection: 'row' }}>
                  {/* Half and half: the phone decides which one you get. */}
                  <View style={{ flex: 1, overflow: 'hidden' }}><Mini colors={lightColors} width={'200%'} /></View>
                  <View style={{ flex: 1, overflow: 'hidden' }}><View style={{ marginLeft: '-100%' }}><Mini colors={nightColors} width={'200%'} /></View></View>
                </View>
              ) : (
                <Mini colors={option.id === 'night' ? nightColors : lightColors} width={'100%'} />
              )}
              {selected && (
                <View style={{ position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="check" size={14} color={colors.onAccent} strokeWidth={3} />
                </View>
              )}
            </View>
            <AppText variant="caption" align="center" style={{ marginTop: spacing.s, fontFamily: selected ? fonts.bodyExtraBold : fonts.bodySemiBold }}>
              {t(option.label)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
};

export default ThemeSwatches;
