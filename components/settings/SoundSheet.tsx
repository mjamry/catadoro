import React from 'react';
import { Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import BottomSheet from '../ui/BottomSheet';
import AppText from '../ui/AppText';
import Icon from '../ui/Icon';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { ChannelIds, useNotificationChannelIdStore } from '../../state/AppNotifications';
import { defaultNotificationChannelId } from '../../state/SettingsConsts';
import { playSoundPreview, stopSoundPreview } from '../../services/SoundPreview';
import { createCustomSoundChannels, removeOldCustomChannels } from '../../services/alertChannels';
import { phoneSoundsAvailable, pickPhoneSound } from '../../modules/alert-sound';
import { AlertSoundId, SoundId, soundNumber } from '../../common/settings';
import { Translate, useT } from '../../common/i18n';

// "Sound 1 … Sound 7", as decided for the redesign (#84 catalogue in common/settings.ts), in the app language.
export const soundName = (t: Translate, sound: SoundId) => t('settings.sound.name', { number: soundNumber(sound) });

// Name of any alert sound (#140), for the sheet and the Settings row.
export const alertSoundName = (t: Translate, sound: AlertSoundId, customSoundTitle: string): string => {
  if (sound === 'phone_default') return t('settings.sound.phoneDefault');
  if (sound === 'silent') return t('settings.sound.silent');
  if (sound === 'phone_custom') return customSoundTitle || t('settings.sound.phoneSound');
  return soundName(t, sound);
};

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

const GroupHeader = ({ title }: { title: string }) => {
  const { spacing } = useTheme();
  return (
    <AppText
      variant="label"
      tone="muted"
      accessibilityRole="header"
      style={{ fontFamily: fonts.bodyExtraBold, textTransform: 'uppercase', letterSpacing: 1, marginTop: spacing.m, marginBottom: spacing.xs, marginLeft: spacing.m }}
    >
      {title}
    </AppText>
  );
};

type OptionProps = {
  label: string;
  subtitle?: string;
  note?: string;
  selected: boolean;
  onPress: () => void;
};

// One choice: tapping selects it and plays it (#84).
const SoundOption = ({ label, subtitle, note, selected, onPress }: OptionProps) => {
  const { colors, radius, spacing } = useTheme();
  const { t } = useT();
  return (
    <Pressable
      onPress={onPress}
      accessibilityHint={t('settings.sound.optionHint')}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={subtitle ? `${label}. ${subtitle}` : label}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 52,
        paddingHorizontal: spacing.m,
        paddingVertical: spacing.xs,
        borderRadius: radius.l,
        backgroundColor: selected ? colors.accentSoft : pressed ? colors.surfaceMuted : 'transparent',
      })}
    >
      <Radio selected={selected} />
      <View style={{ marginLeft: spacing.m, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <AppText style={{ fontFamily: fonts.bodyBold, fontSize: 17, flexShrink: 1 }} numberOfLines={1}>{label}</AppText>
          {note && <AppText variant="caption" tone="muted" style={{ marginLeft: spacing.s }}>{note}</AppText>}
        </View>
        {subtitle && <AppText variant="caption" tone="muted">{subtitle}</AppText>}
      </View>
    </Pressable>
  );
};

type SoundSheetProps = {
  visible: boolean;
  onClose: () => void;
};

// Alert sound picker (UI-07.2): the cat sounds, then the phone's sounds (#140).
const SoundSheet = ({ visible, onClose }: SoundSheetProps) => {
  const { colors, radius, spacing } = useTheme();
  const { height } = useWindowDimensions();
  const { t } = useT();
  const selected = useNotificationChannelIdStore(s => s.notificationChannelId);
  const select = useNotificationChannelIdStore(s => s.setNotificationChannelId);
  const customSoundUri = useNotificationChannelIdStore(s => s.customSoundUri);
  const customSoundTitle = useNotificationChannelIdStore(s => s.customSoundTitle);
  const setCustomSound = useNotificationChannelIdStore(s => s.setCustomSound);
  const canPick = Platform.OS === 'android' && phoneSoundsAvailable();

  const choose = (sound: AlertSoundId) => {
    select(sound);
    playSoundPreview(sound, customSoundUri);
  };

  // Android's own sound list; the pick gets its own channels before it becomes the alert sound.
  const pickFromPhone = async () => {
    stopSoundPreview();
    const picked = await pickPhoneSound(customSoundUri || null, t('settings.sound.title'));
    if (!picked) return;
    if (!createCustomSoundChannels(picked.uri, picked.title)) return;
    setCustomSound(picked.uri, picked.title);
    removeOldCustomChannels(picked.uri).catch(() => undefined);
    playSoundPreview('phone_custom', picked.uri);
  };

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
      <ScrollView style={{ maxHeight: height * 0.55 }}>
        <GroupHeader title={t('settings.sound.group.cat')} />
        <View accessibilityRole="radiogroup">
          {ChannelIds.map(sound => (
            <SoundOption
              key={sound}
              label={soundName(t, sound)}
              note={sound === defaultNotificationChannelId ? t('settings.sound.default') : undefined}
              selected={sound === selected}
              onPress={() => choose(sound)}
            />
          ))}
        </View>

        <GroupHeader title={t('settings.sound.group.phone')} />
        <View accessibilityRole="radiogroup">
          <SoundOption label={t('settings.sound.phoneDefault')} selected={selected === 'phone_default'} onPress={() => choose('phone_default')} />
          <SoundOption
            label={t('settings.sound.silent')}
            subtitle={t('settings.sound.silent.subtitle')}
            selected={selected === 'silent'}
            onPress={() => choose('silent')}
          />
          {customSoundUri !== '' && (
            <SoundOption
              label={alertSoundName(t, 'phone_custom', customSoundTitle)}
              selected={selected === 'phone_custom'}
              onPress={() => choose('phone_custom')}
            />
          )}
        </View>
        {canPick && (
          <Pressable
            onPress={pickFromPhone}
            accessibilityRole="button"
            accessibilityHint={t('settings.sound.pick.hint')}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              minHeight: 52,
              paddingHorizontal: spacing.m,
              borderRadius: radius.l,
              backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
            })}
          >
            <Icon name="plus" size={24} color={colors.accent} />
            <AppText style={{ marginLeft: spacing.m, fontFamily: fonts.bodyBold, fontSize: 17, color: colors.accent, flex: 1 }}>
              {customSoundUri ? t('settings.sound.pickAnother') : t('settings.sound.pick')}
            </AppText>
          </Pressable>
        )}
      </ScrollView>
    </BottomSheet>
  );
};

export default SoundSheet;
