// Cat lines for situations (#136, FT-17.6), mixed in now and then. Same order and length as the Polish ones.
import type { Situation } from '../../catLines.ts';

export const situationLinesEn: Record<Situation, readonly string[]> = {
  morning: [
    'Morning! Coffee for you, breakfast for me.',
    "Early start? I'm still in my pyjamas.",
    'Good morning. The sun spot is mine.',
    "Up already? Then I'll nap for both of us.",
  ],
  evening: [
    "It's late. One more, then the sofa?",
    'The moon is up. So am I, sadly.',
    "Evening shift? I'll keep you company.",
    "Don't stay up too late. I need your lap.",
  ],
  firstFocus: [
    "First one today. Let's make it count.",
    "First focus of the day. I'm watching.",
    'Fresh start. I believe in you.',
  ],
  afterExtend: [
    'Five more minutes? Fine. Just five.',
    "Extra time? I'm counting every second.",
    'Deal: five minutes. Not a second more.',
    'More work? My toy is getting cold.',
  ],
  streak: [
    'Day after day! So proud. Mostly.',
    'You keep coming back. Good human.',
    'Another day, another focus. I like routines.',
    'The streak goes on. Treat for me?',
  ],
};
