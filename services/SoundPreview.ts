import { AudioPlayer, createAudioPlayer } from 'expo-audio';
import { NotificationChannelId } from '../state/AppNotifications';
import { AlertSoundId, isCatSound } from '../common/settings';
import { playPhoneSound, stopPhoneSound } from '../modules/alert-sound';

// The same files the notification channels use (expo-notifications plugin in app.config.js).
const sources: Record<NotificationChannelId, number> = {
  catadoro_notification_1: require('../assets/sounds/catadoro_notification_1.wav'),
  catadoro_notification_2: require('../assets/sounds/catadoro_notification_2.wav'),
  catadoro_notification_3: require('../assets/sounds/catadoro_notification_3.wav'),
  catadoro_notification_4: require('../assets/sounds/catadoro_notification_4.wav'),
  catadoro_notification_5: require('../assets/sounds/catadoro_notification_5.wav'),
  catadoro_notification_6: require('../assets/sounds/catadoro_notification_6.wav'),
  catadoro_notification_7: require('../assets/sounds/catadoro_notification_7.wav'),
};

let player: AudioPlayer | null = null;

// Stops the sound that is playing, if any, and frees the player.
export const stopSoundPreview = () => {
  player?.remove();
  player = null;
  stopPhoneSound();
};

// Plays an alert sound once (#84). A new preview stops the previous one.
// Phone sounds (#140) play through Android; silent plays nothing.
export const playSoundPreview = (sound: AlertSoundId, customSoundUri = '') => {
  stopSoundPreview();
  if (sound === 'silent') return;
  if (!isCatSound(sound)) {
    playPhoneSound(sound === 'phone_custom' ? customSoundUri : null);
    return;
  }
  playCatSound(sound);
};

const playCatSound = (channelId: NotificationChannelId) => {
  try {
    const current = createAudioPlayer(sources[channelId]);
    player = current;
    current.addListener('playbackStatusUpdate', status => {
      if (status.didJustFinish && player === current) stopSoundPreview();
    });
    current.play();
  } catch (err) {
    // A preview is a nice-to-have; selecting the sound still works without it.
    console.log('Sound preview failed', err);
    stopSoundPreview();
  }
};
