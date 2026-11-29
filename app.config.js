const isProdBuild = process.env.EXPO_PUBLIC_BUILD_TYPE === "PROD";
const appIdentifier = isProdBuild ? "com.codejam.catadoro" : `com.codejam.catadoro_${process.env.EXPO_PUBLIC_BUILD_TYPE}`;

export default {
  "name": isProdBuild ? "Catadoro" : `Catadoro_${process.env.EXPO_PUBLIC_BUILD_TYPE}`,
  "slug": "Catadoro",
  "version": "1.5.14",
  // The runtime changes only when native code changes, so OTA updates never reach an APK they can't run on (#105).
  "runtimeVersion": {
    "policy": "fingerprint"
  },
  "orientation": "portrait",
  "icon": "./assets/catadoro_icon.png",
  "userInterfaceStyle": "light",
  "splash": {
    "image": "./assets/catadoro_loading_screen.png",
    "resizeMode": "contain",
    "backgroundColor": "#ffffff"
  },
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
      "foregroundImage": "./assets/app_icon.png",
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
    "favicon": "./assets/app_icon.png"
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