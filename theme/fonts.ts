import { useFonts } from 'expo-font';

// Font family names as registered by useAppFonts().
// Android keeps registered fonts for the life of the process, and expo-font skips a name that is
// already registered. An update applied with Updates.reloadAsync() keeps the process, so a changed
// font file needs a new family name, or the old file stays in use (#145).
export const fonts = {
  body: 'Nunito_500Medium',
  bodySemiBold: 'Nunito_600SemiBold',
  bodyBold: 'Nunito_700Bold',
  bodyExtraBold: 'Nunito_800ExtraBold',
  displayRegular: 'FredokaPL_400Regular',
  display: 'FredokaPL_600SemiBold',
  displayBold: 'FredokaPL_700Bold',
} as const;

// Loads all app fonts; returns true once they can be used.
export const useAppFonts = (): boolean => {
  // Font files are required one by one so only the weights in use end up in the bundle.
  // Fredoka comes from assets/fonts: the package version has no ą ć ę ń ś ź ż (#145).
  const [loaded, error] = useFonts({
    Nunito_500Medium: require('@expo-google-fonts/nunito/Nunito_500Medium.ttf'),
    Nunito_600SemiBold: require('@expo-google-fonts/nunito/Nunito_600SemiBold.ttf'),
    Nunito_700Bold: require('@expo-google-fonts/nunito/Nunito_700Bold.ttf'),
    Nunito_800ExtraBold: require('@expo-google-fonts/nunito/Nunito_800ExtraBold.ttf'),
    FredokaPL_400Regular: require('../assets/fonts/Fredoka_400Regular.ttf'),
    FredokaPL_600SemiBold: require('../assets/fonts/Fredoka_600SemiBold.ttf'),
    FredokaPL_700Bold: require('../assets/fonts/Fredoka_700Bold.ttf'),
  });
  // On a load error fall back to system fonts rather than blocking the app.
  return loaded || !!error;
};
