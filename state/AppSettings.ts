import { useSettingsStore } from './Settings';

// Behaviour settings now live in the single settings store (#75); kept as an alias for existing imports.
export const useAppSettingsStore = useSettingsStore;
