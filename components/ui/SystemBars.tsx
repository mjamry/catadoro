import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import { useTheme } from '../../theme/useTheme';

// Status bar icons and the window behind the app follow the theme (#93): light icons on Night,
// and the window colour matches the screen so nothing flashes white between screens.
const SystemBars = () => {
  const { colors, isNight } = useTheme();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => undefined);
  }, [colors.background]);

  return <StatusBar barStyle={isNight ? 'light-content' : 'dark-content'} />;
};

export default SystemBars;
