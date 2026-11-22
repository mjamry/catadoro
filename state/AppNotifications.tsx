import { SoundIds, SoundId } from '../common/settings';
import { useSettingsStore } from './Settings';

// The seven alert sounds, one Android notification channel each.
export const ChannelIds = SoundIds;
export type NotificationChannelId = SoundId;

// The chosen sound now lives in the single settings store (#75); kept as an alias for existing imports.
export const useNotificationChannelIdStore = useSettingsStore;
