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
        title={sent ? 'Thank you!' : 'Not available in this build'}
        subtitle={
          sent
            ? 'Your feedback is on its way. If you are offline it is sent when the phone is back online.'
            : 'This build does not send reports (a development build, or reporting is not set up).'
        }
      >
        {result.ok && result.code && (
          <AppText tone="muted">{`The log went with it. Reference code: ${result.code}`}</AppText>
        )}
      </BottomSheet>
    );
  }

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Send feedback"
      subtitle="Something broken, confusing or missing? Tell the developer."
      footer={
        <View style={{ marginTop: spacing.l }}>
          <PrimaryButton title="Send" tone="accent" disabled={!canSend} onPress={send} />
          <GhostButton title="Not now" onPress={onClose} />
        </View>
      }
    >
      <View style={{ paddingBottom: keyboard }}>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder="What happened, or what would you like?"
          placeholderTextColor={colors.textDisabled}
          multiline
          maxLength={MessageMax}
          accessibilityLabel="Your feedback"
          style={{ ...input, minHeight: 104, maxHeight: 160, paddingTop: spacing.m, textAlignVertical: 'top' }}
        />
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email (optional, only to reply)"
          placeholderTextColor={colors.textDisabled}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Your email, optional"
          style={{ ...input, marginTop: spacing.s, borderWidth: emailOk ? 0 : 2, borderColor: colors.accent }}
        />
        {!emailOk && <AppText variant="caption" style={{ marginTop: spacing.xs, color: colors.negative }}>That does not look like an email address.</AppText>}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.m }}>
          <View style={{ flex: 1, marginRight: spacing.m }}>
            <AppText variant="bodyStrong" style={{ fontFamily: fonts.bodyBold }}>Attach recent logs</AppText>
            <AppText variant="caption" tone="muted">Helps find the cause. Your cat's name is removed.</AppText>
          </View>
          <Toggle label="Attach recent logs" value={withLogs} onChange={setWithLogs} />
        </View>
      </View>
    </BottomSheet>
  );
};

export default FeedbackSheet;
