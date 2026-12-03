import { requireOptionalNativeModule } from 'expo';

export type PickedSound = { uri: string; title: string };

type AlertSoundModule = {
  pickSound(existingUri: string | null, title: string): Promise<PickedSound | null>;
  createChannel(id: string, name: string, uri: string, vibrate: boolean): boolean;
  soundTitle(uri: string): string;
  play(uri: string | null): boolean;
  stop(): void;
};

// Missing on iOS, in Expo Go and in APKs built before #140: then only the cat sounds,
// the phone's default sound and silent can be picked.
const native = requireOptionalNativeModule<AlertSoundModule>('AlertSound');

// True when sounds from the phone can be picked and previewed.
export const phoneSoundsAvailable = (): boolean => native !== null;

// Opens Android's notification sound list; null when nothing was picked or it can't open.
export const pickPhoneSound = async (existingUri: string | null, title: string): Promise<PickedSound | null> => {
  if (!native) return null;
  try {
    return await native.pickSound(existingUri, title);
  } catch {
    return null;
  }
};

// A channel that plays a phone sound (expo-notifications only plays sounds bundled with the app).
export const createPhoneSoundChannel = (id: string, name: string, uri: string, vibrate: boolean): boolean => {
  if (!native) return false;
  try {
    return native.createChannel(id, name, uri, vibrate);
  } catch {
    return false;
  }
};

// The sound's name in the phone's language, '' if it can't be read.
export const phoneSoundTitle = (uri: string): string => {
  if (!native) return '';
  try {
    return native.soundTitle(uri);
  } catch {
    return '';
  }
};

// Plays a phone sound once; null = the phone's default notification sound.
export const playPhoneSound = (uri: string | null): boolean => {
  if (!native) return false;
  try {
    return native.play(uri);
  } catch {
    return false;
  }
};

export const stopPhoneSound = () => {
  try {
    native?.stop();
  } catch {
    // Nothing is playing.
  }
};
