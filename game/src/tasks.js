// The 24-task journal: accept at a landmark, carry or discover, get paid in
// coins and road-ink. Pure state machine — the engine feeds it arrivals.
import { TASKS, landmarkById, WIN_TASKS } from './world-data.js';

export function createJournal() {
  return { nextIndex: 0, active: null, completed: [], coins: 0, phase: 'offer' };
}

// The task currently on offer (the next unfinished one of the 24).
export function offeredTask(journal) {
  return journal.nextIndex < TASKS.length ? { ...TASKS[journal.nextIndex], index: journal.nextIndex } : null;
}

export function taskHeadline(task) {
  const from = landmarkById(task.from).name, to = landmarkById(task.to).name;
  return task.kind === 'deliver'
    ? `TASK: deliver ${task.item} from ${from} to ${to}`
    : `TASK: discover ${task.item} at ${to}`;
}

// Where the player must go right now: pickup first for deliveries, then drop-off.
export function taskTargetId(journal) {
  if (!journal.active) { const t = offeredTask(journal); return t ? t.from : null; }
  return journal.phase === 'pickup' ? journal.active.from : journal.active.to;
}

export function acceptTask(journal) {
  const t = offeredTask(journal);
  if (!t || journal.active) return null;
  journal.active = t;
  journal.phase = t.kind === 'deliver' ? 'pickup' : 'travel';
  return t;
}

// Called when the player arrives within reach of a landmark. Returns an event.
export function arriveAtLandmark(journal, landmarkId) {
  const t = journal.active;
  if (!t) return null;
  if (journal.phase === 'pickup' && landmarkId === t.from) {
    journal.phase = 'deliver';
    return { type: 'picked-up', task: t, text: `Picked up ${t.item}. Carry it to ${landmarkById(t.to).name}.` };
  }
  if ((journal.phase === 'deliver' || journal.phase === 'travel') && landmarkId === t.to) {
    journal.coins += t.coins;
    journal.completed.push(t.index);
    journal.active = null;
    journal.nextIndex++;
    journal.phase = 'offer';
    return {
      type: 'completed', task: t, coins: t.coins,
      text: t.kind === 'deliver'
        ? `Delivered ${t.item} to ${landmarkById(t.to).name}! +${t.coins} coins`
        : `Discovered ${t.item}! +${t.coins} coins`,
      won: journal.completed.length >= WIN_TASKS,
      allDone: journal.nextIndex >= TASKS.length,
    };
  }
  return null;
}

export const journalProgress = (journal) => ({
  done: journal.completed.length, total: TASKS.length, winAt: WIN_TASKS,
});
