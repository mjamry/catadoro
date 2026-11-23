import { create } from 'zustand';
import { DebugLogEntry } from '../common/DebugLogEntry';
import { trimLogs } from '../common/logs';

type DebugState = {
  isDebugLogLevel: boolean;
  logs: DebugLogEntry[];
  setIsDev: (isDev: boolean) => void;
  addLog: (log: DebugLogEntry) => void;
  clear: () => void;
};

const useDebugStore = create<DebugState>(set => ({
  isDebugLogLevel: true,
  setIsDev: (isDev: boolean) => set(() => ({ isDebugLogLevel: isDev })),
  logs: [],
  addLog: (log: DebugLogEntry) =>
    // Only the latest lines are kept: this used to grow for as long as the app ran.
    set(state => ({ logs: trimLogs([...state.logs, log]) })),
  clear: () => set(() => ({ logs: [] })),
}));

export { useDebugStore };
