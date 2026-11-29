import React from 'react';
import { View } from 'react-native';
import Constants from 'expo-constants';
import { useNavigation } from '@react-navigation/native';
import { Routes } from '../common/Routes';
import { useTheme } from '../theme/useTheme';
import IconButton from '../components/IconButton';
import AppText from '../components/ui/AppText';
import { useEnvironmentStore } from '../state/Environment';
import useUseShareLogs from '../common/ShareLogsButton';
import { NavigationProps } from './RootScreenParams';
import Mascot from '../components/mascot/Mascot';
import { useT } from '../common/i18n';

type Props = {
  error?: string;
}

const ErrorScreen = (props: Props) => {
  const { colors, spacing } = useTheme();
  const buildType = useEnvironmentStore(s => s.buildType);
  const nav = useNavigation<NavigationProps>();
  const share = useUseShareLogs();
  const { t } = useT();

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
        paddingTop: Constants.statusBarHeight,
        paddingHorizontal: spacing.xl,
      }}
    >
      <Mascot width={140} face="angry" progress={0} progressColor={colors.brand} />
      <AppText variant="title" align="center" style={{ marginTop: spacing.l }}>{t('timer.error.title')}</AppText>
      <AppText variant="body" tone="muted" align="center" style={{ marginTop: spacing.xs }}>
        {t('timer.error.body')}
      </AppText>
      <View style={{ flexDirection: 'row', marginTop: spacing.l }}>
        <IconButton size="medium" type="clock" onPress={() => nav.navigate(Routes.home)} accessibilityLabel={t('timer.error.back')} />
        <IconButton size="medium" type="share" onPress={() => share()} />
        {buildType !== 'PROD' && <IconButton size="medium" type="bug" onPress={() => nav.navigate(Routes.debug)} />}
      </View>
      {buildType !== 'PROD' && props.error && (
        <AppText variant="caption" tone="muted" style={{ marginTop: spacing.l }}>{props.error}</AppText>
      )}
    </View>
  );
};

export default ErrorScreen;
