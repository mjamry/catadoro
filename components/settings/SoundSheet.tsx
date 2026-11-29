import React from 'react';
import { Pressable, View } from 'react-native';
import BottomSheet from '../ui/BottomSheet';
import AppText from '../ui/AppText';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { ChannelIds, NotificationChannelId, useNotificationChannelIdStore } from '../../state/AppNotifications';
import { defaultNotificationChannelId } from '../../state/SettingsConsts';
import { playSoundPreview, stopSoundPreview } from '../../services/SoundPreview';
import { soundNumber } from '../../common/settings';
import { Translate, useT } from '../../common/i18n';

// "Sound 1 … Sound 7", as decided for the redesign (#84 catalogue in common/settings.ts), in the app language.
export const soundName = (t: Translate, sound: NotificationChannelId) => t('settings.sound.name', { number: soundNumber(sound) });

export const Radio = ({ selected }: { selected: boolean }) => {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: selected ? colors.accent : colors.textMuted,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {selected && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colors.accent }} />}
    </View>
  );
};

type SoundSheetProps = {
  visible: boolean;
  onClose: () => void;
};

// Alert sound picker (UI-07.2). Picking a sound plays it once (#84).
const SoundSheet = ({ visible, onClose }: SoundSheetProps) => {
  const { colors, radius, spacing } = useTheme();
  const { t } = useT();
  const selected = useNotificationChannelIdStore(s => s.notificationChannelId);
  const select = useNotificationChannelIdStore(s => s.setNotificationChannelId);

  return (
    <BottomSheet
      visible={visible}
      onClose={() => {
        stopSoundPreview();
        onClose();
      }}
      title={t('settings.sound.title')}
      subtitle={t('settings.sound.sheetSubtitle')}
    >
      <View accessibilityRole="radiogroup">
        {ChannelIds.map(channelId => {
          const isSelected = channelId === selected;
          return (
            <Pressable
              key={channelId}
              onPress={() => {
                select(channelId);
                playSoundPreview(channelId);
              }}
              accessibilityHint={t('settings.sound.optionHint')}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              accessibilityLabel={soundName(t, channelId)}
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
              <AppText style={{ marginLeft: spacing.m, fontFamily: fonts.bodyBold, fontSize: 17 }}>{soundName(t, channelId)}</AppText>
              {channelId === defaultNotificationChannelId && (
                <AppText variant="caption" tone="muted" style={{ marginLeft: spacing.s }}>{t('settings.sound.default')}</AppText>
              )}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
};

export default SoundSheet;
