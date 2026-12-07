import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import BottomSheet from '../ui/BottomSheet';
import AppText from '../ui/AppText';
import Icon from '../ui/Icon';
import Mascot from '../mascot/Mascot';
import { coats } from '../mascot/coats';
import { useTheme } from '../../theme/useTheme';
import { useSettingsStore } from '../../state/Settings';
import { CoatSetting } from '../../common/settings';
import { codeOfCoat, customCoatId } from '../../common/customCat';
import { savedCat, useCustomCatsStore } from '../../state/CustomCats';
import { removeCustomCat } from '../../services/customCats';
import CustomCatImport from './CustomCatImport';
import { Translate, useT } from '../../common/i18n';

// "Classic" is the original ginger tabby; the others come from the coat catalogue.
const catalogue: CoatSetting[] = ['classic', ...coats.map(c => c.id as CoatSetting)];

// Coat names in the app language (#129); a custom cat (#142) is called by its own name.
export const coatName = (t: Translate, id: CoatSetting) => {
  const code = codeOfCoat(id);
  if (code) return savedCat(code)?.cat.name ?? t('settings.coat.classic');
  return t(`settings.coat.${id}` as Parameters<Translate>[0]);
};

const Columns = 3;
// Coat tiles and the "Add" tile share one height (#146): the cat plus its padding.
const TileHeight = 96;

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
  const customCats = useCustomCatsStore(s => s.cats);
  const [importing, setImporting] = useState(false);
  // Custom cats first (#142), then Classic and the catalogue.
  const options: CoatSetting[] = [...customCats.map(c => customCoatId(c.code) as CoatSetting), ...catalogue];

  const close = () => {
    setImporting(false);
    onClose();
  };

  const confirmRemove = (code: string, name: string) => {
    Alert.alert(t('settings.customCat.removeTitle', { name }), t('settings.customCat.removeBody'), [
      { text: t('settings.customCat.cancel'), style: 'cancel' },
      { text: t('settings.customCat.remove'), style: 'destructive', onPress: () => { removeCustomCat(code); } },
    ]);
  };

  return (
    <BottomSheet visible={visible} onClose={close} title={importing ? t('settings.customCat.title') : t('settings.coat.title')} subtitle={importing ? undefined : t('settings.coat.sheetSubtitle')} footer={importing ? <View /> : undefined}>
      {importing ? <CustomCatImport onDone={() => setImporting(false)} /> : <ScrollView style={{ maxHeight: height * 0.5 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap' }}>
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
                    justifyContent: 'center',
                    minHeight: TileHeight,
                    paddingVertical: spacing.s,
                    borderRadius: radius.l,
                    borderWidth: 2,
                    borderColor: isSelected ? colors.accent : 'transparent',
                    backgroundColor: isSelected ? colors.accentSoft : colors.surfaceMuted,
                  }}
                >
                  {/* No name under the cat (#146): the picture says enough; the name stays in accessibilityLabel. */}
                  <Mascot width={84} face="smile" progress={0} progressColor={colors.accent} coat={id} />
                  {codeOfCoat(id) && (
                    <Pressable
                      onPress={() => confirmRemove(codeOfCoat(id)!, label)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t('settings.customCat.remove')}: ${label}`}
                      hitSlop={8}
                      style={{ position: 'absolute', top: 6, left: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Icon name="close" size={12} color={colors.textMuted} strokeWidth={3} />
                    </Pressable>
                  )}
                  {isSelected && (
                    <View style={{ position: 'absolute', top: 6, right: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="check" size={12} color={colors.onAccent} strokeWidth={3} />
                    </View>
                  )}
                </View>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => setImporting(true)}
            accessibilityRole="button"
            accessibilityLabel={t('settings.coat.add')}
            style={({ pressed }) => ({ width: `${100 / Columns}%`, padding: spacing.xs, opacity: pressed ? 0.85 : 1 })}
          >
            <View style={{ alignItems: 'center', justifyContent: 'center', minHeight: TileHeight, borderRadius: radius.l, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.line, paddingHorizontal: spacing.xs }}>
              <Icon name="plus" size={22} color={colors.textMuted} />
              <AppText variant="label" align="center" numberOfLines={2} style={{ marginTop: spacing.xs }}>{t('settings.coat.add')}</AppText>
            </View>
          </Pressable>
        </View>
      </ScrollView>}
    </BottomSheet>
  );
};

export default CoatSheet;
