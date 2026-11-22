// When the app may talk about updates (#108). Pure, so the rules are unit tested.
// UX rules: never during focus, easy to say later, quiet after saying no twice.

export const SnoozeMs = 3 * 24 * 60 * 60 * 1000;
export const MaxDismissals = 2;

export type Dismissal = {
  version: string;
  count: number;
  until: number;
};

export type PromptInput = {
  // New APK status from the version check.
  status: 'unknown' | 'upToDate' | 'available' | 'required';
  latestVersion: string | null;
  // 'work' = a focus session (running or paused); prompts wait for idle or a break.
  phase: string | undefined;
  dismissal: Dismissal | null;
  now: number;
};

export const isSnoozed = (dismissal: Dismissal | null, version: string | null, now: number) =>
  !!dismissal && !!version && dismissal.version === version &&
  (dismissal.count >= MaxDismissals || now < dismissal.until);

// The card on the timer screen.
export const shouldShowUpdateCard = ({ status, latestVersion, phase, dismissal, now }: PromptInput) =>
  status === 'available' && phase !== 'work' && !isSnoozed(dismissal, latestVersion, now);

// The dot on the settings button stays until the update is installed.
export const shouldShowUpdateDot = (status: PromptInput['status']) =>
  status === 'available' || status === 'required';

export const dismiss = (previous: Dismissal | null, version: string, now: number): Dismissal => ({
  version,
  count: previous && previous.version === version ? previous.count + 1 : 1,
  until: now + SnoozeMs,
});

// "App updated" toast: once, after an OTA update replaced what ran before.
// lastSeen is null on the very first start; then nothing is shown, only remembered.
export const shouldShowUpdatedToast = (current: string, lastSeen: string | null) =>
  lastSeen !== null && current !== 'embedded' && current !== lastSeen;
