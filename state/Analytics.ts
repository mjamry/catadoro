import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { analyticsConsentKey } from './SettingsConsts';

// Consent for anonymous usage stats (#109). Nothing is sent unless this is 'granted'.
export type Consent = 'unknown' | 'granted' | 'denied';

type AnalyticsStore = {
  consent: Consent;
  loaded: boolean;
  // The one-time question; shown after the first completed focus session.
  askVisible: boolean;
  setConsent: (consent: Exclude<Consent, 'unknown'>) => void;
  showAsk: () => void;
  hideAsk: () => void;
};

export const useAnalyticsStore = create<AnalyticsStore>((set) => ({
  consent: 'unknown',
  loaded: false,
  askVisible: false,
  setConsent: (consent) => {
    set({ consent, askVisible: false });
    SecureStore.setItemAsync(analyticsConsentKey, consent);
  },
  showAsk: () => set({ askVisible: true }),
  hideAsk: () => set({ askVisible: false }),
}));

SecureStore.getItemAsync(analyticsConsentKey)
  .then(value => {
    const consent: Consent = value === 'granted' || value === 'denied' ? value : 'unknown';
    useAnalyticsStore.setState({ consent, loaded: true });
  })
  .catch(() => useAnalyticsStore.setState({ loaded: true }));
