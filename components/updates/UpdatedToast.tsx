import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, ReduceMotion } from 'react-native-reanimated';
import AppText from '../ui/AppText';
import Icon from '../ui/Icon';
import { useTheme } from '../../theme/useTheme';
import { useUpdatePromptsStore } from '../../state/UpdatePrompts';
import { getUpdateInfo } from '../../common/updateInfo';
import { shouldShowUpdatedToast } from '../../common/updatePrompt';
import { useT } from '../../common/i18n';

const VisibleMs = 6000;

// "App updated", once, after an OTA update was applied on the last start (#108).
// Shown on idle or break screens only; it waits while a focus session runs.
const UpdatedToast = ({ phase }: { phase: string | undefined }) => {
  const { colors, radius, spacing, tileTones } = useTheme();
  const { loaded, lastSeenUpdateId, setLastSeenUpdateId } = useUpdatePromptsStore();
  const [visible, setVisible] = useState(false);
  const { t } = useT();

  useEffect(() => {
    if (!loaded || phase === 'work') return;
    const info = getUpdateInfo();
    if (!info.enabled) return;
    const current = info.updateId ?? 'embedded';
    if (current === lastSeenUpdateId) return;
    if (shouldShowUpdatedToast(current, lastSeenUpdateId)) setVisible(true);
    setLastSeenUpdateId(current);
  }, [loaded, phase]);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setVisible(false), VisibleMs);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View
      entering={FadeInDown.reduceMotion(ReduceMotion.System)}
      exiting={FadeOutDown.reduceMotion(ReduceMotion.System)}
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        left: spacing.l,
        right: spacing.l,
        bottom: spacing.l,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.text,
        borderRadius: radius.l,
        paddingVertical: spacing.xs,
        paddingLeft: spacing.m,
      }}
    >
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: tileTones.break.icon, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="check" size={16} color={colors.surface} strokeWidth={3} />
      </View>
      <AppText variant="bodyStrong" style={{ flex: 1, color: colors.background, marginLeft: spacing.m }}>
        {t('update.toast.updated')}
      </AppText>
      <Pressable
        onPress={() => setVisible(false)}
        accessibilityRole="button"
        accessibilityLabel={t('update.toast.dismiss')}
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="close" size={20} color={colors.background} />
      </Pressable>
    </Animated.View>
  );
};

export default UpdatedToast;
