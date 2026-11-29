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

// Open-source licences (#60): the notices the MIT, BSD, Apache and ISC licences ask to ship with the app.
// Fonts (OFL) carry their licence inside the font files; the artwork is our own. Kept in step with CREDITS.md.
const credits: { title: TextKey; body: TextKey }[] = [
  { title: 'settings.credits.libraries', body: 'settings.credits.libraries.body' },
  { title: 'settings.credits.icons', body: 'settings.credits.icons.body' },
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
