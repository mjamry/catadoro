// Polish texts: common (#129). Every English key must be here (a missing one is a type error).
import type { Entry } from '../translate';
import type { commonEn } from '../en/common';

export const commonPl: Record<keyof typeof commonEn, Entry> = {
  'common.done': 'Gotowe',
  'common.close': 'Zamknij',
  'common.back': 'Wstecz',
  'common.notNow': 'Nie teraz',
  'common.labelValue': '{label}, {value}',
  'common.decrease': 'Zmniejsz: {label}',
  'common.increase': 'Zwiększ: {label}',
  'common.minutes': { one: '{count} minuta', few: '{count} minuty', many: '{count} minut', other: '{count} minuty' },
  'common.seconds': { one: '{count} sekunda', few: '{count} sekundy', many: '{count} sekund', other: '{count} sekundy' },
};
