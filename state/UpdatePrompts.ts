import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { Dismissal, dismiss } from '../common/updatePrompt';
import { updatePromptsKey } from './SettingsConsts';

// What the user already saw or said no to (#108). Kept across restarts.
type Persisted = {
  dismissal: Dismissal | null;
  primerSeen: boolean;
  // Update ID ('embedded' for the APK bundle) that the "App updated" toast last covered.
  lastSeenUpdateId: string | null;
};

type UpdatePromptsStore = Persisted & {
  loaded: boolean;
  // The What's new sheet; also opened from settings and the forced update screen.
  sheetVisible: boolean;
  dismissCard: (version: string) => void;
  setPrimerSeen: () => void;
  setLastSeenUpdateId: (id: string) => void;
  showSheet: () => void;
  hideSheet: () => void;
};

const empty: Persisted = { dismissal: null, primerSeen: false, lastSeenUpdateId: null };

const save = (state: Persisted) => {
  const { dismissal, primerSeen, lastSeenUpdateId } = state;
  SecureStore.setItemAsync(updatePromptsKey, JSON.stringify({ dismissal, primerSeen, lastSeenUpdateId }));
};

export const useUpdatePromptsStore = create<UpdatePromptsStore>((set, get) => ({
  ...empty,
  loaded: false,
  sheetVisible: false,
  dismissCard: (version) => {
    set({ dismissal: dismiss(get().dismissal, version, Date.now()) });
    save(get());
  },
  setPrimerSeen: () => {
    set({ primerSeen: true });
    save(get());
  },
  setLastSeenUpdateId: (id) => {
    set({ lastSeenUpdateId: id });
    save(get());
  },
  showSheet: () => set({ sheetVisible: true }),
  hideSheet: () => set({ sheetVisible: false }),
}));

SecureStore.getItemAsync(updatePromptsKey)
  .then(value => {
    const stored = value ? (JSON.parse(value) as Partial<Persisted>) : {};
    useUpdatePromptsStore.setState({ ...empty, ...stored, loaded: true });
  })
  .catch(() => useUpdatePromptsStore.setState({ loaded: true }));
