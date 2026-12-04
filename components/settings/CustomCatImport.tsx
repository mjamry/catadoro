import React, { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import AppText from '../ui/AppText';
import Mascot from '../mascot/Mascot';
import { FaceName } from '../mascot/mascotPaths';
import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/fonts';
import { useT } from '../../common/i18n';
import type { TextKey } from '../../common/i18n';
import { CatSource, CustomCat, MaxCustomCats, customCoatId, parseCatInput } from '../../common/customCat';
import { downloadCatFile, saveCustomCat } from '../../services/customCats';
import { useSettingsStore } from '../../state/Settings';

type Props = {
  onDone: () => void;
};

type State =
  | { step: 'enter'; error?: TextKey }
  | { step: 'loading' }
  | { step: 'preview'; source: CatSource; cat: CustomCat; text: string; saving?: boolean; error?: TextKey };

const PreviewFaces: FaceName[] = ['normal', 'happy', 'sad', 'squint'];

const errorKey = (error: string): TextKey => {
  switch (error) {
    case 'notFound': return 'settings.customCat.error.notFound';
    case 'offline': return 'settings.customCat.error.offline';
    case 'newerVersion': return 'settings.customCat.error.newerVersion';
    case 'full': return 'settings.customCat.error.full';
    case 'failed': return 'settings.customCat.error.failed';
    default: return 'settings.customCat.error.damaged';
  }
};

// Add a custom cat (#142): a code or link, the file is downloaded and checked, shown in every mood, then saved.
const CustomCatImport = ({ onDone }: Props) => {
  const { colors, radius, spacing } = useTheme();
  const { t } = useT();
  const setCoat = useSettingsStore(s => s.setCoat);
  const [input, setInput] = useState('');
  const [state, setState] = useState<State>({ step: 'enter' });

  const fetchCat = async () => {
    const source = parseCatInput(input);
    if (!source) return setState({ step: 'enter', error: 'settings.customCat.error.invalidInput' });
    setState({ step: 'loading' });
    const result = await downloadCatFile(source);
    if (result.ok === true) setState({ step: 'preview', source, cat: result.cat, text: result.text });
    else setState({ step: 'enter', error: errorKey((result as { error: string }).error) });
  };

  const save = async () => {
    if (state.step !== 'preview') return;
    setState({ ...state, saving: true, error: undefined });
    const result = await saveCustomCat(state.source.code, state.text);
    if (result.ok === true) {
      setCoat(customCoatId(state.source.code) as `custom:${string}`);
      onDone();
    } else {
      setState({ ...state, saving: false, error: errorKey((result as { error: string }).error) });
    }
  };

  const button = (title: string, onPress: () => void, primary = true, disabled = false) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.m,
        borderRadius: radius.l,
        backgroundColor: primary ? colors.accent : colors.surfaceMuted,
        opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      <AppText style={{ fontFamily: fonts.bodyExtraBold, color: primary ? colors.onAccent : colors.text }}>{title}</AppText>
    </Pressable>
  );

  if (state.step === 'preview') {
    return (
      <View>
        <AppText variant="body" style={{ marginHorizontal: spacing.s }}>{t('settings.customCat.preview', { name: state.cat.name })}</AppText>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginVertical: spacing.m }}>
          {PreviewFaces.map(face => (
            <Mascot key={face} width={72} face={face} progress={0} progressColor={colors.accent} preview={state.cat} />
          ))}
        </View>
        {state.error && <AppText variant="caption" style={{ color: colors.accent, marginHorizontal: spacing.s, marginBottom: spacing.s }}>{t(state.error, { count: MaxCustomCats })}</AppText>}
        <View style={{ flexDirection: 'row', gap: spacing.s }}>
          {button(t('settings.customCat.back'), () => setState({ step: 'enter' }), false, state.saving)}
          {button(t('settings.customCat.save'), save, true, state.saving)}
        </View>
      </View>
    );
  }

  return (
    <View>
      <AppText variant="body" tone="muted" style={{ marginHorizontal: spacing.s }}>{t('settings.customCat.hint')}</AppText>
      <TextInput
        value={input}
        onChangeText={setInput}
        placeholder={t('settings.customCat.placeholder')}
        placeholderTextColor={colors.textMuted}
        // Not "characters": links are case-sensitive; codes are upper-cased when read (parseCatInput).
        autoCapitalize="none"
        autoCorrect={false}
        onSubmitEditing={fetchCat}
        accessibilityLabel={t('settings.customCat.title')}
        style={{
          marginTop: spacing.m,
          paddingHorizontal: spacing.m,
          paddingVertical: spacing.s,
          borderRadius: radius.l,
          backgroundColor: colors.surfaceMuted,
          color: colors.text,
          fontFamily: fonts.bodySemiBold,
          fontSize: 17,
        }}
      />
      {state.step === 'enter' && state.error && (
        <AppText variant="caption" style={{ color: colors.accent, marginTop: spacing.s, marginHorizontal: spacing.s }}>{t(state.error, { count: MaxCustomCats })}</AppText>
      )}
      <View style={{ flexDirection: 'row', gap: spacing.s, marginTop: spacing.m }}>
        {button(t('settings.customCat.back'), onDone, false)}
        {state.step === 'loading'
          ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.accent} accessibilityLabel={t('settings.customCat.loading')} /></View>
          : button(t('settings.customCat.get'), fetchCat, true, !input.trim())}
      </View>
    </View>
  );
};

export default CustomCatImport;
