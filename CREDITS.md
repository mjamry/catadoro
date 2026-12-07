# Open-source licences

Third-party code that Catadoro ships, and what its licence asks for (#60).
The app shows the required notice in Settings › About › Open-source licences.

| What | Licence | What it asks for |
|---|---|---|
| React Native, Expo, React Navigation, Reanimated, Skia, Zustand, Sentry SDK and the other libraries in `package.json` | MIT / BSD / Apache-2.0 | Keep the copyright and licence notice with copies of the software: the notices ship inside each package, and the app names them in the licences sheet. |
| Icons: Lucide (`lucide-react-native`) | ISC | Keep the copyright and permission notice: shown in the licences sheet. |
| Font: Nunito (`@expo-google-fonts/nunito`) | SIL Open Font License 1.1 | The licence travels inside the font files, which ship unchanged. Nothing to show in the app. |
| Font: Fredoka (`assets/fonts`, from google/fonts) | SIL Open Font License 1.1, no Reserved Font Name | Modified: we added ą ć ę ń ś ź ż and capitals from the font's own marks (`scripts/fonts/build-fredoka-pl.py`, #145). A modified font must stay under the OFL and keep its licence: `assets/fonts/Fredoka-OFL.txt`. It may not be sold on its own. |

All artwork (the cat, icons, splash) is our own. The alert sounds are CC0 (below).

## Alert sounds

The 7 cat sounds in `assets/sounds` come from [Freesound](https://freesound.org) under **Creative Commons 0** (public domain: no notice needed, listed here to keep track of where they came from, #132).
Each was trimmed to the meow (at most 2 s), turned to mono 44.1 kHz WAV and set to the same loudness.

| File | Sound | Author | Licence |
|---|---|---|---|
| `catadoro_notification_1.wav` | [cat meow](https://freesound.org/people/tuberatanka/sounds/110011/) | tuberatanka | CC0 1.0 |
| `catadoro_notification_2.wav` | [Lucky Meowing.wav](https://freesound.org/people/konstati/sounds/478733/) | konstati | CC0 1.0 |
| `catadoro_notification_3.wav` | [Cat Meow #1](https://freesound.org/people/FairhavenCollection/sounds/372900/) | FairhavenCollection | CC0 1.0 |
| `catadoro_notification_4.wav` | [cat-meow-mp3](https://freesound.org/people/Eddy_86_/sounds/733767/) | Eddy_86_ | CC0 1.0 |
| `catadoro_notification_5.wav` | [meow51252153 (2).ogg](https://freesound.org/people/suicdxsaturday/sounds/698633/) | suicdxsaturday | CC0 1.0 |
| `catadoro_notification_6.wav` | [Cat meow 2](https://freesound.org/people/MBPL/sounds/668816/) | MBPL | CC0 1.0 |
| `catadoro_notification_7.wav` | [Cat meow.wav](https://freesound.org/people/KaiAndersen/sounds/454805/) | KaiAndersen | CC0 1.0 |
