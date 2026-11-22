import { useSettingsStore } from './Settings';

// Focus and break lengths now live in the single settings store (#75); kept as an alias for existing imports.
export const useTimersStore = useSettingsStore;
