import React from 'react';
import { View } from 'react-native';
import AppText from '../ui/AppText';
import Icon, { IconName } from '../ui/Icon';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';

type StatTileProps = {
  icon: IconName;
  iconColor: string;
  label: string;
  // "24"
  value: string;
  // "/ 28 started", "days", "%"
  suffix?: string;
};

// One number in a white card (UI-09.4). Tiles are laid out two per row by StatTiles.
export const StatTile = ({ icon, iconColor, label, value, suffix }: StatTileProps) => {
  const { colors, radius, spacing, elevation } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value} ${suffix ?? ''}`.trim()}
      style={[{ flex: 1, backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.l }, elevation.card]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Icon name={icon} size={20} color={iconColor} />
        <AppText variant="caption" tone="muted" style={{ marginLeft: spacing.s }}>{label}</AppText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: spacing.s }}>
        <AppText style={{ fontFamily: fonts.displayRegular, fontSize: 34, lineHeight: 40 }}>{value}</AppText>
        {suffix ? <AppText tone="muted" variant="caption" style={{ marginLeft: spacing.xs, fontSize: 16 }}>{suffix}</AppText> : null}
      </View>
    </View>
  );
};

// 2×2 grid of tiles.
export const StatTiles = ({ children }: { children: React.ReactNode }) => {
  const { spacing } = useTheme();
  const tiles = React.Children.toArray(children);
  const rows = [];
  for (let i = 0; i < tiles.length; i += 2) rows.push(tiles.slice(i, i + 2));
  return (
    <View style={{ gap: spacing.m }}>
      {rows.map((row, index) => (
        <View key={index} style={{ flexDirection: 'row', gap: spacing.m }}>{row}</View>
      ))}
    </View>
  );
};
