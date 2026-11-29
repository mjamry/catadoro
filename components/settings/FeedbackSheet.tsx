import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, TextInput, View } from 'react-native';
import BottomSheet from '../ui/BottomSheet';
import AppText from '../ui/AppText';
import Toggle from '../ui/Toggle';
import { GhostButton, PrimaryButton } from '../ui/Buttons';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { feedbackReady, validEmail } from '../../common/logs';
import { FeedbackResult, sendFeedback } from '../../services/crashReporting';
import { useT } from '../../common/i18n';

type FeedbackSheetProps = {
  visible: boolean;
  onClose: () => void;
};

const MessageMax = 1000;

// How far the keyboard covers the bottom of the screen: the sheet is a modal over the whole window,
// so it has to lift its form itself.
const useKeyboardHeight = () => {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', e => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
};

// "Send feedback" (#115): a few words, an optional email, optionally the recent log. Never opened by the app itself.
const FeedbackSheet = ({ visible, onClose }: FeedbackSheetProps) => {
  const { colors, radius, spacing } = useTheme();
  const keyboard = useKeyboardHeight();
  const { t } = useT();
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [withLogs, setWithLogs] = useState(true);
  const [result, setResult] = useState<FeedbackResult | null>(null);

  // A fresh form every time it opens.
  useEffect(() => {
    if (visible) {
      setMessage('');
      setEmail('');
      setWithLogs(true);
      setResult(null);
    }
  }, [visible]);

  const emailOk = validEmail(email);
  const canSend = feedbackReady(message) && emailOk;

  const input = {
    minHeight: 48,
    paddingHorizontal: spacing.m,
    borderRadius: radius.l,
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
  } as const;

  const send = () => {
    Keyboard.dismiss();
    setResult(sendFeedback({ message, email, withLogs }));
  };

  // After sending: thanks (with the code if the log went along), or why nothing was sent.
  if (result) {
    const sent = result.ok;
    return (
      <BottomSheet
        visible={visible}
        onClose={onClose}
        title={sent ? t('settings.feedback.thanks') : t('settings.reports.unavailable')}
        subtitle={
          sent
            ? t('settings.feedback.sentSubtitle')
            : t('settings.reports.unavailableSubtitle')
        }
      >
        {result.ok && result.code && (
          <AppText tone="muted">{t('settings.feedback.logCode', { code: result.code })}</AppText>
        )}
      </BottomSheet>
    );
  }

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('settings.feedback')}
      subtitle={t('settings.feedback.sheetSubtitle')}
      footer={
        <View style={{ marginTop: spacing.l }}>
          <PrimaryButton title={t('settings.feedback.send')} tone="accent" disabled={!canSend} onPress={send} />
          <GhostButton title={t('common.notNow')} onPress={onClose} />
        </View>
      }
    >
      <View style={{ paddingBottom: keyboard }}>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder={t('settings.feedback.placeholder')}
          placeholderTextColor={colors.textDisabled}
          multiline
          maxLength={MessageMax}
          accessibilityLabel={t('settings.feedback.label')}
          style={{ ...input, minHeight: 104, maxHeight: 160, paddingTop: spacing.m, textAlignVertical: 'top' }}
        />
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder={t('settings.feedback.emailPlaceholder')}
          placeholderTextColor={colors.textDisabled}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={t('settings.feedback.emailLabel')}
          style={{ ...input, marginTop: spacing.s, borderWidth: emailOk ? 0 : 2, borderColor: colors.accent }}
        />
        {!emailOk && <AppText variant="caption" style={{ marginTop: spacing.xs, color: colors.negative }}>{t('settings.feedback.emailInvalid')}</AppText>}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.m }}>
          <View style={{ flex: 1, marginRight: spacing.m }}>
            <AppText variant="bodyStrong" style={{ fontFamily: fonts.bodyBold }}>{t('settings.feedback.attachLogs')}</AppText>
            <AppText variant="caption" tone="muted">{t('settings.feedback.attachLogs.subtitle')}</AppText>
          </View>
          <Toggle label={t('settings.feedback.attachLogs')} value={withLogs} onChange={setWithLogs} />
        </View>
      </View>
    </BottomSheet>
  );
};

export default FeedbackSheet;
