import { AppState } from "../state/AppState";
import { useAppSettingsStore } from "../state/AppSettings";
import { cleanCatName } from "./mood";
import { t, TextKey } from "./i18n";
import { NapLineKeys, PlayLineKeys } from "./i18n/en/timer";

type NotificationDto = {
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

// The cat speaks in first person (#98): after a focus it wants to play, after a break it goes to nap.
// Texts are in the language set when the alert is scheduled (#129); a language change reschedules it (StateMachine).
const pick = (keys: readonly TextKey[]) => t(keys[Math.floor(Math.random() * keys.length)]);

type INotificationProvider = {
  provide: (type: AppState) => NotificationDto;
}

const useNotificationProvider = (): INotificationProvider => {
  const provide = (type: AppState): NotificationDto => {
    // Read now, so an alert scheduled later (or again) has the current name.
    const name = cleanCatName(useAppSettingsStore.getState().catName);
    switch (type) {
      case 'work':
        return {
          title: name ? t('notify.play.titleNamed', { name }) : t('notify.play.title'),
          body: pick(PlayLineKeys),
        };
      case 'shortBreak':
      case 'longBreak':
        return {
          title: name ? t('notify.nap.titleNamed', { name }) : t('notify.nap.title'),
          body: pick(NapLineKeys),
        };
      case 'idle':
      default:
        return {
          title: t('notify.error.title'),
          body: '',
        };
    }
  }

  return {
    provide,
  }
}

export type { NotificationDto }
export default useNotificationProvider;
