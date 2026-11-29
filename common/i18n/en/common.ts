// English texts: common (#129). Keys are '<area>.<thing>'; {name} is filled in, plural entries take {count}.
// Generic words the shared UI components use (buttons, sheets, steppers).
export const commonEn = {
  'common.done': 'Done',
  'common.close': 'Close',
  'common.back': 'Back',
  'common.notNow': 'Not now',
  'common.labelValue': '{label}, {value}',
  'common.decrease': 'Decrease {label}',
  'common.increase': 'Increase {label}',
  'common.minutes': { one: '{count} minute', other: '{count} minutes' },
  'common.seconds': { one: '{count} second', other: '{count} seconds' },
} as const;
