import * as Notifications from 'expo-notifications';
import {
  AlertSoundId,
  CustomChannelPrefix,
  NoVibrationSuffix,
  PhoneDefaultChannelId,
  SilentChannelId,
  SoundIds,
  alertChannelId,
  customChannelBase,
  soundName,
} from '../common/settings';
import { currentLanguage, t } from '../common/i18n';
import { createPhoneSoundChannel } from '../modules/alert-sound';

const VibrationPattern = [0, 255, 255, 255, 0, 250];

type ChannelSound = { sound?: string | null };

// A vibrating and a non-vibrating channel for one sound (#84). Android fixes both when they are created.
const channelPair = (base: string, name: string, sound: ChannelSound): Promise<unknown>[] => [
  Notifications.setNotificationChannelAsync(base, {
    name,
    importance: Notifications.AndroidImportance.HIGH,
    ...sound,
    vibrationPattern: VibrationPattern,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  }),
  Notifications.setNotificationChannelAsync(`${base}${NoVibrationSuffix}`, {
    name: t('notify.channel.noVibration', { sound: name }),
    importance: Notifications.AndroidImportance.HIGH,
    ...sound,
    enableVibrate: false,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  }),
];

// Name of a picked phone sound, for the channel and the settings row.
export const phoneSoundName = (title: string): string => title || t('settings.sound.phoneSound');

// Channels for a sound picked from the phone (#140), made by the native module. False if they couldn't be made.
export const createCustomSoundChannels = (uri: string, title: string): boolean => {
  const base = customChannelBase(uri);
  const name = phoneSoundName(title);
  const vibrating = createPhoneSoundChannel(base, name, uri, true);
  const quiet = createPhoneSoundChannel(`${base}${NoVibrationSuffix}`, t('notify.channel.noVibration', { sound: name }), uri, false);
  return vibrating && quiet;
};

// Removes the channels of phone sounds that are no longer picked, so Android's list stays short.
export const removeOldCustomChannels = async (currentUri: string) => {
  const keep = currentUri ? customChannelBase(currentUri) : null;
  const channels = await Notifications.getNotificationChannelsAsync().catch(() => []);
  await Promise.all(
    channels
      .filter(c => c.id.startsWith(CustomChannelPrefix) && c.id !== keep && c.id !== `${keep}${NoVibrationSuffix}`)
      .map(c => Notifications.deleteNotificationChannelAsync(c.id).catch(() => undefined)),
  );
};

// Every alert channel: the cat sounds, the phone's default sound, silent, and the picked phone sound if any.
export const prepareAlertChannels = (customSoundUri: string, customSoundTitle: string): Promise<unknown>[] => {
  const output: Promise<unknown>[] = [];
  SoundIds.forEach(sound => {
    output.push(...channelPair(sound, soundName(sound, currentLanguage()), { sound: `${sound}.wav` }));
  });
  // No sound key: Android uses the phone's default notification sound.
  output.push(...channelPair(PhoneDefaultChannelId, t('notify.channel.phoneDefault'), {}));
  // null: no sound at all; vibration still follows the Vibrate setting.
  output.push(...channelPair(SilentChannelId, t('notify.channel.silent'), { sound: null }));
  if (customSoundUri) {
    createCustomSoundChannels(customSoundUri, customSoundTitle);
    output.push(removeOldCustomChannels(customSoundUri));
  }
  return output;
};

// The channel to post the alert on. A picked phone sound whose channel is missing (removed by the user,
// or the native module failed) falls back to the phone's default sound, so the alert always comes.
export const resolveAlertChannel = async (sound: AlertSoundId, vibrate: boolean, customSoundUri: string): Promise<string> => {
  const id = alertChannelId(sound, vibrate, customSoundUri);
  if (sound !== 'phone_custom') return id;
  const channel = await Notifications.getNotificationChannelAsync(id).catch(() => null);
  return channel ? id : alertChannelId('phone_default', vibrate);
};
