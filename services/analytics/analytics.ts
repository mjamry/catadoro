import { Observe } from 'expo-observe';
import { AnalyticsEvent } from '../../common/analyticsEvents';
import { useAnalyticsStore } from '../../state/Analytics';
import { recordUsageEvent } from '../crashReporting';

// Anonymous usage stats through Expo Observe (#109).
// Sending stays off until the user says yes; Observe drops (marks as sent) anything recorded while off.

const buildType = process.env.EXPO_PUBLIC_BUILD_TYPE || 'unknown';

// Each configure() call replaces the whole configuration, so it is always set in full here.
const configure = (enabled: boolean) => {
  Observe.configure({
    environment: buildType,
    dispatchingEnabled: enabled,
    // Crashes go to Sentry (#106); Observe's error reporting is still in preview.
    errorHandlingEnabled: false,
    networkTraces: false,
  });
};

// Events from before the stored consent was read; sent only if it turns out to be 'granted'.
let pending: AnalyticsEvent[] = [];

const send = (event: AnalyticsEvent) => {
  const attributes = 'attributes' in event ? event.attributes : undefined;
  Observe.logEvent(event.name, attributes ? { attributes } : undefined);
  // Readable copy in Sentry metrics (PL-06.5): Observe custom events need a paid plan to view.
  recordUsageEvent(event.name, attributes);
};

export const initAnalytics = () => {
  configure(false);
  Observe.setGlobalAttributes({ buildType });

  const apply = (consent: string, loaded: boolean) => {
    configure(consent === 'granted');
    if (!loaded) return;
    if (consent === 'granted') pending.forEach(send);
    pending = [];
  };

  const { consent, loaded } = useAnalyticsStore.getState();
  apply(consent, loaded);
  useAnalyticsStore.subscribe((state, previous) => {
    if (state.consent === previous.consent && state.loaded === previous.loaded) return;
    apply(state.consent, state.loaded);
    if (previous.loaded && previous.consent !== 'granted' && state.consent === 'granted') {
      send({ name: 'analytics.opted_in' });
    }
  });
};

export const track = (event: AnalyticsEvent) => {
  const { consent, loaded } = useAnalyticsStore.getState();
  if (!loaded) {
    if (pending.length < 50) pending.push(event);
    return;
  }
  if (consent === 'granted') send(event);
};
