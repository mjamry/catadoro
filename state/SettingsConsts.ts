import type { NotificationChannelId } from "./AppNotifications";
import { DefaultSettings } from "../common/settings";

// User settings and their defaults are in common/settings.ts and state/Settings.ts (#75).
//AppStateStore
export const cycleStateKey = 'catadoro_cycle_state';
export const defaultNotificationChannelId: NotificationChannelId = DefaultSettings.notificationChannelId;

// Update prompts (#108): dismissals, primer seen, last OTA update shown in the toast.
export const updatePromptsKey = 'catadoro_update_prompts';

// Anonymous usage stats consent (#109): 'unknown' until asked, then 'granted' or 'denied'.
export const analyticsConsentKey = 'catadoro_analytics_consent';
