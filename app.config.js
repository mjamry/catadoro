const isProdBuild = process.env.EXPO_PUBLIC_BUILD_TYPE === "PROD";
const appIdentifier = isProdBuild ? "com.codejam.catadoro" : `com.codejam.catadoro_${process.env.EXPO_PUBLIC_BUILD_TYPE}`;

export default {
  "name": isProdBuild ? "Catadoro" : `Catadoro_${process.env.EXPO_PUBLIC_BUILD_TYPE}`,
  "slug": "Catadoro",
  "version": "1.7.0",
  // The runtime changes only when native code changes, so OTA updates never reach an APK they can't run on (#105).
  "runtimeVersion": {
    "policy": "fingerprint"
  },
  "orientation": "portrait",
  // App icon (#94): the happy cat face on white, drawn from the mascot paths by .dev/icon/build-icons.mjs.
  "icon": "./assets/icon.png",
  // Android follows the phone's light/dark mode until JS applies the theme setting (theme/colorScheme.ts),
  // so the splash can use its dark version (#94).
  "userInterfaceStyle": "automatic",
  "assetBundlePatterns": [
    "**/*"
  ],
  "ios": {
    "supportsTablet": true,
    "bundleIdentifier": "com.codejam.catadoro"
  },
  // Android draws edge to edge: the app background shows behind the status and navigation bars.
  "backgroundColor": "#FFF4E6",
  "android": {
    "adaptiveIcon": {
      // The cat sits inside the 66 dp safe circle, so every launcher mask keeps the ears.
      "foregroundImage": "./assets/adaptive-icon.png",
      // Android 13+ themed icons.
      "monochromeImage": "./assets/adaptive-icon-monochrome.png",
      "backgroundColor": "#ffffff"
    },
    "package": appIdentifier,
    "versionCode": 1,
    "permissions": [
      "android.permission.SCHEDULE_EXACT_ALARM",
      // Install a new APK downloaded by the app (#107); the user still allows it once in Android settings.
      "android.permission.REQUEST_INSTALL_PACKAGES"
    ]
  },
  "web": {
    "favicon": "./assets/favicon.png"
  },
  "extra": {
    "eas": {
      "projectId": "b843c11e-43a9-4a80-856d-7ad38402c644"
    }
  },
  "plugins": [
    // App language (#129): English and Polish, also listed in Android's per-app language settings.
    // Native config (locales_config.xml, configChanges), so it ships in the 1.6.0 APK ahead of the translations.
    [
      "expo-localization",
      {
        "supportsRTL": false,
        "supportedLocales": { "android": ["en", "pl"], "ios": ["en", "pl"] }
      }
    ],
    [
      "expo-notifications",
      {
        "icon": "./assets/notification_icon.png",
        "sounds": [
          "./assets/sounds/catadoro_notification_1.wav",
          "./assets/sounds/catadoro_notification_2.wav",
          "./assets/sounds/catadoro_notification_3.wav",
          "./assets/sounds/catadoro_notification_4.wav",
          "./assets/sounds/catadoro_notification_5.wav",
          "./assets/sounds/catadoro_notification_6.wav",
          "./assets/sounds/catadoro_notification_7.wav"
        ]
      }
    ],
    "expo-secure-store",
    // Splash (UI-11.3, #94): the cat on Cream, or the Night cat when Android is in dark mode.
    // Android 12+ cuts the image to a circle of 2/3 its width, so the cat sits inside it; the images are
    // transparent, the colour comes from backgroundColor. Native config: ships with the next APK.
    [
      "expo-splash-screen",
      {
        "image": "./assets/splash.png",
        "imageWidth": 240,
        "resizeMode": "contain",
        "backgroundColor": "#FFF4E6",
        "dark": {
          "image": "./assets/splash-dark.png",
          "backgroundColor": "#1E1714"
        }
      }
    ],
    // Org and project come from SENTRY_ORG / SENTRY_PROJECT, so the runtime fingerprint doesn't depend on them (#106).
    "@sentry/react-native"
  ],
  // Check on every start without waiting: a new update downloads in the background and runs from the next start.
  "updates": {
    "url": "https://u.expo.dev/b843c11e-43a9-4a80-856d-7ad38402c644",
    "checkAutomatically": "ON_LOAD",
    "fallbackToCacheTimeout": 0
  }
}