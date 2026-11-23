import React from 'react';
import { View } from 'react-native';
import BottomSheet from '../ui/BottomSheet';
import AppText from '../ui/AppText';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import type { SendLogsResult } from '../../services/crashReporting';

type LogsSentSheetProps = {
  // null = closed
  result: SendLogsResult | null;
  onClose: () => void;
};

// After "Send logs to the developer" (#114): the short code to quote, or why nothing was sent.
const LogsSentSheet = ({ result, onClose }: LogsSentSheetProps) => {
  const { colors, radius, spacing } = useTheme();
  const sent = result?.ok === true;

  return (
    <BottomSheet
      visible={result !== null}
      onClose={onClose}
      title={sent ? 'Logs sent' : 'Not available in this build'}
      subtitle={
        sent
          ? 'Quote this code when you report a problem, so it can be found.'
          : 'This build does not send reports (a development build, or reporting is not set up).'
      }
    >
      {result?.ok === true && (
        <View accessible accessibilityLabel={`Reference code ${result.code.split('').join(' ')}`} style={{ alignItems: 'center', paddingVertical: spacing.l, borderRadius: radius.l, backgroundColor: colors.surfaceMuted }}>
          <AppText selectable style={{ fontFamily: fonts.displayBold, fontSize: 40, lineHeight: 48, letterSpacing: 6 }}>{result.code}</AppText>
        </View>
      )}
      <AppText variant="caption" tone="muted" style={{ marginTop: spacing.m }}>
        {sent
          ? 'The log has the last few hundred lines of what the app did. Your cat\'s name and anything that looks like an email are removed first. Offline? It is sent when the phone is back online.'
          : 'To look at the logs yourself, open Debug and tap share.'}
      </AppText>
    </BottomSheet>
  );
};

export default LogsSentSheet;
