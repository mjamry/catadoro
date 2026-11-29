import React from 'react';
import { Pressable, View } from 'react-native';
import BottomSheet from '../ui/BottomSheet';
import AppText from '../ui/AppText';
import { Radio } from './SoundSheet';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { useSettingsStore } from '../../state/Settings';
import { LanguageSettingId, LanguageSettings } from '../../common/settings';
import { TextKey, Translate, useT } from '../../common/i18n';

// "Polski" and "English" are written in their own language, so anyone can find theirs.
const labels: Record<LanguageSettingId, TextKey> = {
  system: 'settings.language.system',
  pl: 'settings.language.pl',
  en: 'settings.language.en',
};

export const languageName = (t: Translate, id: LanguageSettingId) => t(labels[id]);

type LanguageSheetProps = {
  visible: boolean;
  onClose: () => void;
};

// App language picker (#129, FT-18.2): System / Polski / English. The app switches at once.
const LanguageSheet = ({ visible, onClose }: LanguageSheetProps) => {
  const { colors, radius, spacing } = useTheme();
  const { t } = useT();
  const selected = useSettingsStore(s => s.language);
  const setLanguage = useSettingsStore(s => s.setLanguage);

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('settings.language.title')} subtitle={t('settings.language.sheetSubtitle')}>
      <View accessibilityRole="radiogroup">
        {LanguageSettings.map(id => {
          const isSelected = id === selected;
          return (
            <Pressable
              key={id}
              onPress={() => setLanguage(id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              accessibilityLabel={languageName(t, id)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 52,
                paddingHorizontal: spacing.m,
                borderRadius: radius.l,
                backgroundColor: isSelected ? colors.accentSoft : pressed ? colors.surfaceMuted : 'transparent',
              })}
            >
              <Radio selected={isSelected} />
              <AppText style={{ marginLeft: spacing.m, fontFamily: fonts.bodyBold, fontSize: 17 }}>{languageName(t, id)}</AppText>
              {id === 'system' && (
                <AppText variant="caption" tone="muted" style={{ marginLeft: spacing.s, flexShrink: 1 }}>{t('settings.language.system.hint')}</AppText>
              )}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
};

export default LanguageSheet;
