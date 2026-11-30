// Polish situational cat lines (#136), written in Polish. No gendered past forms.
import type { Situation } from '../../catLines.ts';

export const situationLinesPl: Record<Situation, readonly string[]> = {
  morning: [
    'Dzień dobry! Kawa dla ciebie, śniadanie dla mnie.',
    'Wczesny start? Ja jeszcze w piżamie.',
    'Dzień dobry. Plama słońca jest moja.',
    'Już na nogach? To ja pośpię za nas dwoje.',
  ],
  evening: [
    'Późno już. Jeszcze jedno i kanapa?',
    'Księżyc już wstał. Ja niestety też.',
    'Wieczorna zmiana? Dotrzymam ci towarzystwa.',
    'Nie siedź za długo. Potrzebuję twoich kolan.',
  ],
  firstFocus: [
    'Pierwsze dzisiaj. Niech się liczy.',
    'Pierwsze skupienie dnia. Obserwuję.',
    'Świeży start. Wierzę w ciebie.',
  ],
  afterExtend: [
    'Jeszcze pięć minut? Dobra. Tylko pięć.',
    'Dogrywka? Liczę każdą sekundę.',
    'Umowa: pięć minut. Ani sekundy dłużej.',
    'Jeszcze praca? Zabawka mi stygnie.',
  ],
  streak: [
    'Dzień po dniu! Duma mnie rozpiera. Prawie.',
    'Wracasz codziennie. Dobry człowiek.',
    'Kolejny dzień, kolejne skupienie. Lubię rutynę.',
    'Seria trwa. Przysmak dla mnie?',
  ],
};
