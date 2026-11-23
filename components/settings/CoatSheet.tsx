import React from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import BottomSheet from '../ui/BottomSheet';
import AppText from '../ui/AppText';
import Icon from '../ui/Icon';
import Mascot from '../mascot/Mascot';
import { coats } from '../mascot/coats';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { useSettingsStore } from '../../state/Settings';
import { CoatId } from '../../common/settings';

// "Classic" is the original ginger tabby; the others come from the coat catalogue.
const options: { id: CoatId; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  ...coats.map(c => ({ id: c.id as CoatId, label: c.label })),
];

export const coatName = (id: CoatId) => options.find(o => o.id === id)?.label ?? 'Classic';

const Columns = 3;

type CoatSheetProps = {
  visible: boolean;
  onClose: () => void;
};

// "Make it your cat" (FT-12): pick a coat; the cat on every screen changes at once.
const CoatSheet = ({ visible, onClose }: CoatSheetProps) => {
  const { colors, radius, spacing } = useTheme();
  const { height } = useWindowDimensions();
  const selected = useSettingsStore(s => s.coat);
  const setCoat = useSettingsStore(s => s.setCoat);

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Your cat's coat" subtitle="Tap a coat to try it. The cat on the timer changes too.">
      <ScrollView style={{ maxHeight: height * 0.5 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', width: '100%' }}>
          {options.map(option => {
            const isSelected = option.id === selected;
            return (
              <Pressable
                key={option.id}
                onPress={() => setCoat(option.id)}
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                accessibilityState={{ checked: isSelected }}
                style={({ pressed }) => ({ width: `${100 / Columns}%`, padding: spacing.xs, opacity: pressed ? 0.85 : 1 })}
              >
                <View
                  style={{
                    alignItems: 'center',
                    paddingVertical: spacing.s,
                    borderRadius: radius.l,
                    borderWidth: 2,
                    borderColor: isSelected ? colors.accent : 'transparent',
                    backgroundColor: isSelected ? colors.accentSoft : colors.surfaceMuted,
                  }}
                >
                  <Mascot width={84} face="normal" progress={0} progressColor={colors.accent} coat={option.id} />
                  <AppText variant="label" align="center" numberOfLines={1} style={{ marginTop: spacing.xs, fontFamily: isSelected ? fonts.bodyExtraBold : fonts.bodySemiBold }}>
                    {option.label}
                  </AppText>
                  {isSelected && (
                    <View style={{ position: 'absolute', top: 6, right: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="check" size={12} color={colors.onAccent} strokeWidth={3} />
                    </View>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </BottomSheet>
  );
};

export default CoatSheet;
