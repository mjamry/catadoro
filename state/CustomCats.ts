import { create } from 'zustand';
import type { CustomCat } from '../common/customCat';

// Custom cats saved on the phone (#142), read from their files at start (services/customCats.ts).
// Newest first, so the picker can list them in that order.
export type SavedCat = { code: string; cat: CustomCat; savedAt: number };

type CustomCatsStore = {
  loaded: boolean;
  cats: SavedCat[];
  set: (cats: SavedCat[]) => void;
};

export const useCustomCatsStore = create<CustomCatsStore>(set => ({
  loaded: false,
  cats: [],
  set: cats => set({ loaded: true, cats: [...cats].sort((a, b) => b.savedAt - a.savedAt) }),
}));

export const savedCat = (code: string): SavedCat | undefined =>
  useCustomCatsStore.getState().cats.find(c => c.code === code);
