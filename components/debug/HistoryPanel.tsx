import React, { useCallback, useEffect, useState } from 'react';
import { Button, Text, View } from 'react-native';
import { describeRecord } from '../../common/history';
import { StoredRecord, clearRecords, countRecords, latestRecords } from '../../services/history/HistoryRepository';
import { seedHistory } from '../../services/history/seed';

const Shown = 20;

// Debug tools for the session history (#85): the latest rows and a way to start over.
const HistoryPanel = () => {
  const [records, setRecords] = useState<StoredRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const [rows, count] = await Promise.all([latestRecords(Shown), countRecords()]);
    setRecords(rows);
    setTotal(count);
  }, []);

  useEffect(() => { if (open) load(); }, [open, load]);

  const clear = async () => {
    await clearRecords();
    await load();
  };

  // Half a year of made-up sessions to look at the stats screen with.
  const seed = async () => {
    await seedHistory();
    await load();
  };

  return (
    <View style={{ padding: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Button title={open ? 'Hide history' : 'Show history'} onPress={() => setOpen(!open)} />
        {open && <Button title="Refresh" onPress={load} />}
        {open && <Button title="Seed fake history" onPress={seed} />}
        {open && <Button title="Clear history" color="#D9402F" onPress={clear} />}
      </View>
      {open && (
        <>
          <Text>{`History: ${total} record${total === 1 ? '' : 's'}${total > Shown ? `, last ${Shown} shown` : ''}`}</Text>
          {records.map(r => <Text key={r.id} style={{ fontSize: 12 }}>{describeRecord(r)}</Text>)}
        </>
      )}
    </View>
  );
};

export default HistoryPanel;
