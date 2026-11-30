import { useRef } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import Storage from 'expo-sqlite/kv-store';
import { LineContext, LineMood, LinePick, LinePoolKey, pickLine, pickPoolKey, pickPoolSize, rememberLine } from '../common/catLines';

// The last lines the cat said per mood and per situation (#128, #136), kept on the phone so a restart
// doesn't repeat them.
type CatLinesStore = {
  recent: Partial<Record<LinePoolKey, number[]>>;
  pick: (mood: LineMood, context: LineContext) => LinePick;
};

const syncStorage = {
  getItem: (key: string) => Storage.getItemSync(key),
  setItem: (key: string, value: string) => Storage.setItemSync(key, value),
  removeItem: (key: string) => {
    Storage.removeItemSync(key);
  },
};

export const useCatLinesStore = create<CatLinesStore>()(
  persist(
    (set, get) => ({
      recent: {},
      pick: (mood, context) => {
        const recent = get().recent;
        const picked = pickLine(mood, context, key => recent[key] ?? []);
        const key = pickPoolKey(mood, picked);
        set({ recent: { ...recent, [key]: rememberLine(recent[key] ?? [], picked.index, pickPoolSize(mood, picked)) } });
        return picked;
      },
    }),
    {
      name: 'catadoro_cat_lines',
      version: 1,
      storage: createJSONStorage(() => syncStorage),
      partialize: ({ recent }) => ({ recent }),
    },
  ),
);

// The line for the current mood: picked once when the mood changes (with the situation of that moment),
// the same on every re-render.
export const useCatLinePick = (mood: LineMood, context: LineContext): LinePick => {
  const picked = useRef<{ mood: LineMood; pick: LinePick } | null>(null);
  if (picked.current?.mood !== mood) {
    picked.current = { mood, pick: useCatLinesStore.getState().pick(mood, context) };
  }
  return picked.current.pick;
};
