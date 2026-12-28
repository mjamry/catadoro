<div align="center">

<img src="site/img/icon-transparent.png" width="120" alt="Catadoro icon: a smiling cat">

# Catadoro

**A pomodoro timer for Android with a cat that waits for your break**

[![Latest release](https://img.shields.io/github/v/release/mjamry/catadoro?label=release&color=D9402F)](https://github.com/mjamry/catadoro/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/mjamry/catadoro/total?color=1F7A55)](https://github.com/mjamry/catadoro/releases)
![Android 7 or newer](https://img.shields.io/badge/Android-7%2B-EE9A45)

[Website](https://mjamry.github.io/catadoro/) · [Download](https://github.com/mjamry/catadoro/releases/latest) · [Report a problem](https://github.com/mjamry/catadoro/issues) · [Privacy policy](https://mjamry.github.io/catadoro/privacy/)

</div>

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="site/img/focus-night.webp"><img src="site/img/focus-light.webp" width="23%" alt="Timer near the end of a focus session, with a bored cat"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="site/img/break-night.webp"><img src="site/img/break-light.webp" width="23%" alt="Timer during a break, with a happy cat"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="site/img/coats-night.webp"><img src="site/img/coats-light.webp" width="23%" alt="Choosing the cat's coat"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="site/img/stats-night.webp"><img src="site/img/stats-light.webp" width="23%" alt="Weekly statistics with sample data"></picture>
</p>

## About

The [pomodoro technique](https://en.wikipedia.org/wiki/Pomodoro_Technique) is a simple way to work: focus on one task for a set time, rest for a few minutes, and take a longer break after a few sessions.

Catadoro keeps those sessions for you, and also reminds you of the pet waiting next to your desk. The longer you work, the more the cat on the screen gets bored. When the break comes, it's time to play, with the cat in the app and with the real one.

## Features

- **Your own session lengths:** focus, short break and long break
- **A cat with moods:** its face shows how long it has been waiting, and the line around its head shows the progress
- **16 coats**, and your own cat's name
- **Alerts on time**, even with the screen off, with seven cat sounds or any sound from your phone
- **Statistics** by week, month and year, with a streak and breaks taken
- **Daily goal** and an optional reminder
- **Light and Night theme**
- **English and Polish**
- **No account and no ads**

## Download

Get the newest APK from [Releases](https://github.com/mjamry/catadoro/releases/latest), open it on your phone and allow the installation when Android asks. The app tells you when there is a new version.

It needs a 64-bit phone with Android 7 or newer. Catadoro is still being tested, so it isn't on Google Play yet.

## Development

Built with [Expo](https://expo.dev), React Native and TypeScript. The cat is drawn with [Skia](https://shopify.github.io/react-native-skia/).

You need Node.js, Yarn, and Android Studio with an emulator or a connected phone. The app has its own native modules, so it doesn't run in Expo Go.

```sh
git clone https://github.com/mjamry/catadoro.git
cd catadoro
yarn install
echo "EXPO_PUBLIC_BUILD_TYPE=DEV" > .env.local
yarn android
```

Checks to run before a commit:

```sh
yarn lint
yarn tsc --noEmit
yarn test
```

| Folder | What is in it |
|---|---|
| `screens`, `components` | Screens and their parts, including the cat |
| `common` | Timer rules, cat moods, settings and texts |
| `services`, `state` | Notifications, statistics, updates and app state |
| `modules` | Native Android modules |
| `theme` | Colours, fonts and themes |
| `site` | The website: plain HTML, CSS and JavaScript, no build step |

## Contributing

Found a bug or have an idea? [Open an issue](https://github.com/mjamry/catadoro/issues). For code changes, open an issue first, then branch from `develop` as `change/#<issue>` or `fix/#<issue>`.

## Credits

Fonts: Fredoka and Nunito. Icons: Lucide. Cat sounds: recordings from Freesound. Authors and licences are in [CREDITS.md](CREDITS.md).
