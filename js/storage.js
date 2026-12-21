const STORAGE_KEY = 'wortatelier_de_progress_v2';

export function createEmptyProgress() {
  return {
    items: {},   // id -> { seen, correct, wrong, streak, weak, lastSeen }
    weakIds: []
  };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw);
    return {
      items: parsed.items && typeof parsed.items === 'object' ? parsed.items : {},
      weakIds: Array.isArray(parsed.weakIds) ? parsed.weakIds : []
    };
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(progress) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

export function recordResult(progress, id, isCorrect) {
  const prev = progress.items[id] || {
    seen: 0, correct: 0, wrong: 0, streak: 0, weak: false, lastSeen: 0
  };
  prev.seen += 1;
  if (isCorrect) {
    prev.correct += 1;
    prev.streak += 1;
  } else {
    prev.wrong += 1;
    prev.streak = 0;
  }
  prev.lastSeen = Date.now();
  progress.items[id] = prev;
  saveProgress(progress);
}

export function toggleWeak(progress, id) {
  const entry = progress.items[id] || {
    seen: 0, correct: 0, wrong: 0, streak: 0, weak: false, lastSeen: 0
  };
  entry.weak = !entry.weak;
  progress.items[id] = entry;
  const set = new Set(progress.weakIds);
  if (entry.weak) set.add(id);
  else set.delete(id);
  progress.weakIds = [...set];
  saveProgress(progress);
  return entry.weak;
}

export function resetProgress() {
  const empty = createEmptyProgress();
  saveProgress(empty);
  return empty;
}