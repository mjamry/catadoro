import React from 'react';
import { View } from 'react-native';
import BottomSheet from '../ui/BottomSheet';
import AppText from '../ui/AppText';
import { useTheme } from '../../theme/useTheme';
import { useT } from '../../common/i18n';
import type { TextKey } from '../../common/i18n';

type CreditsSheetProps = {
  visible: boolean;
  onClose: () => void;
};

// What the app uses that wasn't written for it (#60). Kept in step with CREDITS.md in the repo.
const credits: { title: TextKey; body: TextKey }[] = [
  { title: 'settings.credits.fonts', body: 'settings.credits.fonts.body' },
  { title: 'settings.credits.icons', body: 'settings.credits.icons.body' },
  { title: 'settings.credits.cat', body: 'settings.credits.cat.body' },
  { title: 'settings.credits.code', body: 'settings.credits.code.body' },
];

const CreditsSheet = ({ visible, onClose }: CreditsSheetProps) => {
  const { spacing } = useTheme();
  const { t } = useT();

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('settings.credits')}>
      {credits.map(item => (
        <View key={item.title} style={{ marginHorizontal: spacing.s, marginBottom: spacing.m }}>
          <AppText variant="label">{t(item.title)}</AppText>
          <AppText variant="caption" tone="muted">{t(item.body)}</AppText>
        </View>
      ))}
    </BottomSheet>
  );
};

export default CreditsSheet;
