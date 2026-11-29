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
import { Translate, useT } from '../../common/i18n';

// "Classic" is the original ginger tabby; the others come from the coat catalogue.
const options: CoatId[] = ['classic', ...coats.map(c => c.id as CoatId)];

// Coat names in the app language (#129); the catalogue's English labels stay for the code.
export const coatName = (t: Translate, id: CoatId) => t(`settings.coat.${id}`);

const Columns = 3;

type CoatSheetProps = {
  visible: boolean;
  onClose: () => void;
};

// "Make it your cat" (FT-12): pick a coat; the cat on every screen changes at once.
const CoatSheet = ({ visible, onClose }: CoatSheetProps) => {
  const { colors, radius, spacing } = useTheme();
  const { height } = useWindowDimensions();
  const { t } = useT();
  const selected = useSettingsStore(s => s.coat);
  const setCoat = useSettingsStore(s => s.setCoat);

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('settings.coat.title')} subtitle={t('settings.coat.sheetSubtitle')}>
      <ScrollView style={{ maxHeight: height * 0.5 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', width: '100%' }}>
          {options.map(id => {
            const isSelected = id === selected;
            const label = coatName(t, id);
            return (
              <Pressable
                key={id}
                onPress={() => setCoat(id)}
                accessibilityRole="radio"
                accessibilityLabel={label}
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
                  <Mascot width={84} face="smile" progress={0} progressColor={colors.accent} coat={id} />
                  <AppText variant="label" align="center" numberOfLines={1} style={{ marginTop: spacing.xs, fontFamily: isSelected ? fonts.bodyExtraBold : fonts.bodySemiBold }}>
                    {label}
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
