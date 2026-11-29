import React from 'react';
import { View } from 'react-native';
import BottomSheet from '../ui/BottomSheet';
import AppText from '../ui/AppText';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import type { SendLogsResult } from '../../services/crashReporting';
import { useT } from '../../common/i18n';

type LogsSentSheetProps = {
  // null = closed
  result: SendLogsResult | null;
  onClose: () => void;
};

// After "Send logs to the developer" (#114): the short code to quote, or why nothing was sent.
const LogsSentSheet = ({ result, onClose }: LogsSentSheetProps) => {
  const { colors, radius, spacing } = useTheme();
  const { t } = useT();
  const sent = result?.ok === true;

  return (
    <BottomSheet
      visible={result !== null}
      onClose={onClose}
      title={sent ? t('settings.logs.sent') : t('settings.reports.unavailable')}
      subtitle={
        sent
          ? t('settings.logs.sentSubtitle')
          : t('settings.reports.unavailableSubtitle')
      }
    >
      {result?.ok === true && (
        <View accessible accessibilityLabel={t('settings.logs.codeLabel', { code: result.code.split('').join(' ') })} style={{ alignItems: 'center', paddingVertical: spacing.l, borderRadius: radius.l, backgroundColor: colors.surfaceMuted }}>
          <AppText selectable style={{ fontFamily: fonts.displayBold, fontSize: 40, lineHeight: 48, letterSpacing: 6 }}>{result.code}</AppText>
        </View>
      )}
      <AppText variant="caption" tone="muted" style={{ marginTop: spacing.m }}>
        {sent
          ? t('settings.logs.sentNote')
          : t('settings.logs.unavailableNote')}
      </AppText>
    </BottomSheet>
  );
};

export default LogsSentSheet;
