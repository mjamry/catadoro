import { create } from 'zustand';
import type { DirectorEvent } from '../common/catDirector';

// What happens in a session that the cat reacts to (#102). The state machine emits, the animated cat listens;
// an event counts once, however many things are listening (or none: then it is simply not heard).
type CatEventStore = {
  seq: number;
  event: DirectorEvent | null;
  emit: (event: DirectorEvent) => void;
};

export const useCatEventStore = create<CatEventStore>(set => ({
  seq: 0,
  event: null,
  emit: event => set(state => ({ seq: state.seq + 1, event })),
}));

export const emitCatEvent = (event: DirectorEvent) => useCatEventStore.getState().emit(event);
