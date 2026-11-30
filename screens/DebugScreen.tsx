import React, { useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
  Button
} from 'react-native';
import { useDebugStore } from '../state/DebugState';
import { DebugLogEntry, DebugLogLevel } from '../common/DebugLogEntry';
import useLoggerService from '../services/logger/LoggerService';

import IconButton from '../components/IconButton';
import { Routes } from '../common/Routes';
import useUseShareLogs from '../common/ShareLogsButton'
import { useNavigation } from '@react-navigation/native';
import { NavigationProps } from './RootScreenParams';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { applyLatestUpdate, getUpdateInfo } from '../common/updateInfo';
import * as Updates from 'expo-updates';
import { readUpdateLog } from '../services/updateHealth';
import { describeEntry } from '../common/updateHealth';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import { crashReportingEnabled, nativeTestCrash, sendTestError } from '../services/crashReporting';
import NewVersionPanel from '../components/debug/NewVersionPanel';
import HistoryPanel from '../components/debug/HistoryPanel';
// The cat player (and the animated cat's drawing code) is loaded when the Debug screen shows it.
const CatPlayerPanel = () => {
  try {
    const Panel = require('../components/debug/CatPlayerPanel').default;
    return <Panel />;
  } catch (err: any) {
    return <Text style={{ padding: 8 }}>{`Cat player unavailable: ${err?.message ?? err}`}</Text>;
  }
};

export const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignSelf: 'stretch',
    // A developer screen with fixed dark-on-light text: it stays light in every theme.
    backgroundColor: 'white',
  },
  title: {
    padding: 0,
    marginBottom: 4,
    textAlign: 'center',
    fontWeight: 'bold',
    color: 'black',
  },
  row: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  buttonRow: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-evenly',
  },
  logContainer: {
    borderBottomWidth: 1,
    borderBottomColor: 'LightGray',
  },
  rowContent: {
    flex: 1,
    alignSelf: 'stretch',
    display: 'flex',
    flexDirection: 'column',
  },
  icon: {
    right: 10,
    top: 5,
  },
  collapseIcon: {
    transform: 'rotate(180deg)',
  },
  logMessage: {
    height: 45,
  },
  logInfo: {
    backgroundColor: 'white',
    color: 'black',
  },
  logError: {
    backgroundColor: 'lightred',
    color: 'white',
  },
  logWarning: {
    backgroundColor: 'gold',
    color: 'white',
  },
  logDebug: {
    backgroundColor: '#D3D3D3',
    color: 'black',
  },
  switch: {
    fontSize: 5,
    display: 'flex',
    flexDirection: 'column',
  },
  button: {
    backgroundColor: 'silver',
  },
});

type DebugRowProps = {
  log: DebugLogEntry;
  id: number;
  isSimpleModeOn: boolean;
};

const DebugRow = (props: DebugRowProps) => {
  const { log, id, isSimpleModeOn } = props;
  const [isExpanded, setIsExpanded] = useState(false);

  const getLevelStyle = (level: DebugLogLevel) => {
    switch (level) {
      case 'I':
        return styles.logInfo;
      case 'E':
        return styles.logError;
      case 'W':
        return styles.logWarning;
      case 'D':
      default:
        return styles.logDebug;
    }
  };

  const getSimpleLog = () => {
    return (
      <View style={styles.logContainer}>
        <Text
          style={getLevelStyle(log.level)}
        >{`[${log.timestamp}] [${log.level}] [${log.prefix}] ${log.message}`}</Text>
      </View>
    );
  };

  const getExtendedLog = () => {
    return (
      <TouchableOpacity
        onPress={() => setIsExpanded(!isExpanded)}
        style={styles.logContainer}
      >
        <View key={id} style={[getLevelStyle(log.level), styles.logMessage]}>
          <View style={styles.row}>
            <Text>
              [{log.timestamp}] [{log.level}]
            </Text>
          </View>
          <View style={styles.row}>
            <Text>
              [{log.prefix}] {log.message}
            </Text>
          </View>
        </View>
        {isExpanded === true ? (
          <View style={getLevelStyle(log.level)}>
            <Text>{JSON.stringify(log.data)}</Text>
          </View>
        ) : (
          <></>
        )}
      </TouchableOpacity>
    );
  };

  return isSimpleModeOn ? getSimpleLog() : getExtendedLog();
};

const DebugScreen = () => {
  const logEntries = useDebugStore(state => state.logs);
  const clearLogs = useDebugStore(state => state.clear);
  const setIsDebugLogOn = useDebugStore(state => state.setIsDev);
  const isDebugLogOn = useDebugStore(state => state.isDebugLogLevel);
  const log = useLoggerService('DLog');
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [internalLogs, setInternalLogs] = useState<DebugLogEntry[]>([]);
  const [isSimpleModeOn, setSimpleMode] = useState(true);
  const share = useUseShareLogs();
  const nav = useNavigation<NavigationProps>();
  const insets = useSafeAreaInsets();
  const update = getUpdateInfo();
  const [updateStatus, setUpdateStatus] = useState('');

  // Lets a tester pull a fresh OTA update without restarting the app twice (#105).
  const [updateLog, setUpdateLog] = useState<string[]>([]);
  const showUpdateLog = async () => {
    const entries = await readUpdateLog();
    setUpdateLog(entries.length ? entries.slice(-15).map(describeEntry) : ['No expo-updates log entries']);
  };

  const checkForUpdate = async () => {
    setUpdateStatus('Checking…');
    try {
      const found = await applyLatestUpdate();
      if (!found) setUpdateStatus('No newer update on this channel');
    } catch (err: any) {
      setUpdateStatus(`Update check failed: ${err.message}`);
    }
  };
  
  const toggleDevMode = () => {
    setIsDebugLogOn(!isDebugLogOn);
  };

  const toggleSimpleMode = () => {
    setSimpleMode(!isSimpleModeOn);
  };

  // const handleSave = async () => {
  //   try {
  //     let dir = await DocumentPicker.getDocumentAsync();
  //     let fileName = getLogFileName();
  //     setIsBusy(true);
      
  //     await FileSystem.writeAsStringAsync(FileSystem.bundleDirectory, JSON.stringify(logEntries), { encoding: 'utf8' });
  //     log.info(`Log saved in: ${decodeURIComponent(FileSystem.bundleDirectory)}/${fileName}`);
  //   } catch (err: any) {
  //     log.error(`Log write error: ${err.message}`, err);
  //   } finally {
  //     setIsBusy(false);
  //   }
  // };

  const handleClearLog = () => {
    clearLogs();
  };

  return (
    <>
      <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.buttonRow}>
          <View style={styles.switch}>
            <Text>Debug logs</Text>
            <Switch onValueChange={toggleDevMode} value={isDebugLogOn} />
          </View>
          <View style={styles.switch}>
            <Text>Simple view</Text>
            <Switch onValueChange={toggleSimpleMode} value={isSimpleModeOn} />
          </View>
          <IconButton onPress={() => share()} size={'small'} type={'share'} />
          <IconButton onPress={() => nav.navigate(Routes.home)} size={'small'} type={'clock'} />
        </View>
        <View style={{ padding: 8 }}>
          <Text>{`Version ${Constants.expoConfig?.version ?? '?'} · APK ${Application.nativeApplicationVersion ?? '?'} · ${process.env.EXPO_PUBLIC_BUILD_TYPE ?? '?'}`}</Text>
          <Text>{`Updates ${update.enabled ? 'on' : 'off (dev)'} · channel ${update.channel}`}</Text>
          <Text>{`Runtime ${update.runtime}`}</Text>
          <Text>{update.isEmbedded ? 'Running the bundle built into the APK' : `Update ${update.updateId} · ${update.createdAt?.toLocaleString()}`}</Text>
          {/* A failed OTA falls back to the APK bundle quietly; this shows why (#133). */}
          <Text>{Updates.isEmergencyLaunch ? `Emergency launch: ${Updates.emergencyLaunchReason ?? 'unknown reason'}` : 'Normal launch'}</Text>
          {update.enabled && <Button title="Show expo-updates log (7 days)" onPress={showUpdateLog} />}
          {updateLog.map((line, i) => <Text key={i} style={{ fontSize: 11 }}>{line}</Text>)}
          {update.enabled && <Button title="Check for update now" onPress={checkForUpdate} />}
          {updateStatus !== '' && <Text>{updateStatus}</Text>}
          <Text>{`Crash reports ${crashReportingEnabled ? 'on' : 'off (dev build or no DSN)'}`}</Text>
          {crashReportingEnabled && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button title="Send test error" onPress={() => setUpdateStatus(sendTestError() ? 'Test error sent to Sentry' : 'Crash reports are off')} />
              <Button title="Native test crash" color="#D9402F" onPress={() => nativeTestCrash()} />
            </View>
          )}
        </View>
        {/* The tool panels scroll on their own, so an open one never pushes the log off the screen. */}
        <ScrollView style={{ maxHeight: '55%', flexGrow: 0 }}>
          <NewVersionPanel />
          <HistoryPanel />
          <CatPlayerPanel />
        </ScrollView>
        <FlatList
          data={logEntries.slice(0).reverse()}
          renderItem={logEntry => (
            <DebugRow
              log={logEntry.item}
              id={logEntry.index}
              isSimpleModeOn={isSimpleModeOn}
            />
          )}
        />
      </View>
    </>
  );
};

export default DebugScreen;
