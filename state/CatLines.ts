import { useRef } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import Storage from 'expo-sqlite/kv-store';
import { LineMood, pickLineIndex, poolSize, rememberLine } from '../common/catLines';

// The last lines the cat said per mood (#128), kept on the phone so a restart doesn't repeat them.
type CatLinesStore = {
  recent: Partial<Record<LineMood, number[]>>;
  pick: (mood: LineMood) => number;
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
      pick: (mood) => {
        const size = poolSize(mood);
        const recent = get().recent[mood] ?? [];
        const index = pickLineIndex(size, recent);
        set({ recent: { ...get().recent, [mood]: rememberLine(recent, index, size) } });
        return index;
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

// The line for the current mood: picked once when the mood changes, the same on every re-render.
export const useCatLineIndex = (mood: LineMood): number => {
  const picked = useRef<{ mood: LineMood; index: number } | null>(null);
  if (picked.current?.mood !== mood) {
    picked.current = { mood, index: useCatLinesStore.getState().pick(mood) };
  }
  return picked.current.index;
};
