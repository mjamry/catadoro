import React, { useState } from 'react';
import { Button, Switch, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import AnimatedMascot from '../mascot/AnimatedMascot';
import { useCatRig } from '../mascot/useCatRig';
import { clipNames, clips } from '../../common/catClips';
import { MOODS, RigMood } from '../../common/catRig';
import { useSettingsStore } from '../../state/Settings';
import { useTheme } from '../../theme/useTheme';

const PreviewWidth = 200;
const moodNames = Object.keys(MOODS) as RigMood[];

// Debug tools for the animated cat (#101): play any clip, see any mood, and switch the timer over to it.
const CatPlayerPanel = () => {
  const { colors } = useTheme();
  const rig = useCatRig();
  const progress = useSharedValue(0.35);
  const [open, setOpen] = useState(false);
  const [loop, setLoop] = useState(false);
  const [message, setMessage] = useState('');
  const animatedCat = useSettingsStore(s => s.animatedCat);
  const setAnimatedCat = useSettingsStore(s => s.setAnimatedCat);

  const play = (name: (typeof clipNames)[number]) => {
    rig.controller.play(name, { loop });
    setMessage(`${clips[name].label}${loop ? ' (loop)' : ''}`);
  };

  return (
    <View style={{ padding: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text>Animated cat on the timer (experimental)</Text>
        <Switch value={animatedCat} onValueChange={setAnimatedCat} />
      </View>
      <Button title={open ? 'Hide cat player' : 'Show cat player'} onPress={() => setOpen(!open)} />
      {open && (
        <>
          <View style={{ alignItems: 'center', backgroundColor: colors.background, paddingTop: 36, paddingBottom: 8, marginVertical: 8, overflow: 'hidden' }}>
            <View style={{ width: PreviewWidth, height: PreviewWidth * 0.82 }}>
              <AnimatedMascot width={PreviewWidth} rig={rig} progress={progress} progressColor={colors.accent} />
            </View>
          </View>
          <Text>{message || 'Pick a clip or a mood'}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text>Loop clips</Text>
            <Switch value={loop} onValueChange={setLoop} />
            <Button title="Stop" onPress={() => { rig.controller.stop(); setMessage('Stopped'); }} />
            <Button title="Hearts" onPress={() => rig.controller.burst()} />
          </View>
          <Text style={{ marginTop: 4 }}>Moods</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {moodNames.map(mood => (
              <Button key={mood} title={mood} onPress={() => { rig.controller.stop(); rig.controller.setMood(mood); setMessage(`Mood: ${mood}`); }} />
            ))}
          </View>
          <Text style={{ marginTop: 4 }}>Clips</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {clipNames.map(name => (
              <Button key={name} title={clips[name].label} onPress={() => play(name)} />
            ))}
          </View>
        </>
      )}
    </View>
  );
};

export default CatPlayerPanel;
