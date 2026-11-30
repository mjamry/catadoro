// App entry (#133). Sentry starts before the app code is loaded, so an error thrown while loading it
// (as in 1.6.2, #131) is reported instead of only making expo-updates roll back to the built-in bundle.
import { registerRootComponent } from 'expo';
import { initCrashReporting, reportError } from './services/crashReporting';

initCrashReporting();

let App;
try {
  App = require('./App').default;
} catch (error) {
  reportError(error, { where: 'startup: loading the app code' });
  throw error;
}

registerRootComponent(App);
