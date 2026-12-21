import { loadWordsDataset, capabilities, summarizeForms } from './data-loader.js';
import { loadProgress, saveProgress, recordResult, toggleWeak, resetProgress } from './storage.js';
import { buildQuestion } from './drills.js';

const PAGE_SIZE = 40;

const state = {
  meta: {},
  words: [],
  progress: loadProgress(),
  view: 'drill',
  mode: 'meaning',
  filters: { level: 'ALL', pos: 'ALL', pack: 'ALL', includeAutoLevel: true },
  options: { meaningDir: 'mixed', answerFormat: 'mcq' },
  currentItem: null,
  currentQuestion: null,
  selectedChoice: null,
  checked: false,
  bankQuery: '',
  bankPage: 1
};

const el = (id) => document.getElementById(id);

function getFilteredPool() {
  return state.words.filter((w) => {
    if (state.filters.level !== 'ALL' && w.level !== state.filters.level) return false;
    if (state.filters.pos !== 'ALL' && w.pos !== state.filters.pos) return false;
    if (state.filters.pack !== 'ALL' && w.pack !== state.filters.pack) return false;
    if (!state.filters.includeAutoLevel && w.levelAuto) return false;
    return true;
  });
}

function pickNextItem(pool) {
  if (!pool.length) return null;

  if (state.mode === 'mistakes') {
    const candidates = pool.filter((w) => {
      const p = state.progress.items[w.id];
      return p && (p.weak || p.wrong > p.correct);
    });
    if (candidates.length) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
  }

  const guard = capabilities[state.mode];
  const eligible = guard ? pool.filter(guard) : pool;
  const source = eligible.length ? eligible : pool;

  // Weight toward unseen or higher-error items
  const weighted = source.map((w) => {
    const p = state.progress.items[w.id];
    const weight = !p ? 3 : 1 + Math.max(0, p.wrong - p.correct) * 2 + (p.weak ? 2 : 0);
    return { w, weight };
  });
  const total = weighted.reduce((acc, x) => acc + x.weight, 0);
  let r = Math.random() * total;
  for (const x of weighted) {
    r -= x.weight;
    if (r <= 0) return x.w;
  }
  return source[0];
}

function renderCard() {
  const pool = getFilteredPool();
  el('poolCount').textContent = `${pool.length} words in filter`;

  const item = pickNextItem(pool);
  state.currentItem = item;
  state.selectedChoice = null;
  state.checked = false;

  el('feedbackBox').classList.add('hidden');
  el('nextBtn').classList.add('hidden');
  el('submitBtn').classList.remove('hidden');

  if (!item) {
    el('promptText').textContent = 'No words match current filters.';
    el('promptSub').textContent = 'Try resetting Level, POS, or Pack filters.';
    el('choicesBox').innerHTML = '';
    el('typingBox').classList.add('hidden');
    return;
  }

  const p = state.progress.items[item.id];
  el('flagBtn').textContent = p?.weak ? 'Weak ★' : 'Mark Weak';

  const q = buildQuestion(state.mode, item, pool, state.options);
  state.currentQuestion = q;

  const badges = [item.level, item.pos];
  if (item.levelAuto) badges.push('auto-level');
  if (item.pack) badges.push(`pack:${item.pack}`);
  el('cardBadges').innerHTML = badges
    .map((b) => `<span class="badge ${b === 'auto-level' ? 'warn' : ''}">${b}</span>`)
    .join('');

  el('cardStats').textContent = p ? `Seen ${p.seen} · Err ${p.wrong}` : 'New';
  el('promptText').textContent = q.prompt;
  el('promptSub').textContent = q.sub;

  if (q.format === 'typing') {
    el('choicesBox').innerHTML = '';
    el('typingBox').classList.remove('hidden');
    el('answerInput').value = '';
    el('answerInput').focus();
  } else {
    el('typingBox').classList.add('hidden');
    el('choicesBox').innerHTML = q.choices
      .map((c, i) => `<button type="button" class="choice-btn" data-val="${encodeURIComponent(c)}">${i + 1}. ${c}</button>`)
      .join('');
  }
}

function submitAnswer() {
  if (!state.currentQuestion || state.checked) return;
  const q = state.currentQuestion;
  const answer = q.format === 'typing' ? el('answerInput').value : state.selectedChoice;
  if (!answer) return;

  const ok = q.check(answer);
  state.checked = true;
  recordResult(state.progress, state.currentItem.id, ok);

  const fb = el('feedbackBox');
  fb.className = `feedback ${ok ? 'ok' : 'err'}`;
  fb.textContent = ok
    ? `Correct — ${q.expected}`
    : `Not quite — Expected: ${q.expected}`;
  fb.classList.remove('hidden');

  el('submitBtn').classList.add('hidden');
  el('nextBtn').classList.remove('hidden');
}

function renderBank() {
  const pool = getFilteredPool();
  const q = state.bankQuery.trim().toLowerCase();
  const filtered = q
    ? pool.filter((w) => w.lemma.toLowerCase().includes(q) || w.en.some((g) => g.toLowerCase().includes(q)))
    : pool;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  state.bankPage = Math.min(state.bankPage, totalPages);
  const start = (state.bankPage - 1) * PAGE_SIZE;
  const slice = filtered.slice(start, start + PAGE_SIZE);

  el('bankSummary').textContent = `${filtered.length} entries`;
  el('pageInfo').textContent = `Page ${state.bankPage} / ${totalPages}`;

  el('bankBody').innerHTML = slice.map((w) => {
    const isWeak = Boolean(state.progress.items[w.id]?.weak);
    return `
      <tr>
        <td><strong>${w.article ? w.article + ' ' : ''}${w.lemma}</strong></td>
        <td>${w.pos}</td>
        <td>${w.level}</td>
        <td>${w.en.join(', ')}</td>
        <td>${summarizeForms(w)}</td>
        <td><button type="button" class="ghost weak-toggle" data-id="${w.id}">${isWeak ? '★' : '☆'}</button></td>
      </tr>
    `;
  }).join('');
}

function renderProgress() {
  const entries = Object.values(state.progress.items);
  const seen = entries.length;
  const correct = entries.reduce((a, b) => a + b.correct, 0);
  const wrong = entries.reduce((a, b) => a + b.wrong, 0);
  const acc = correct + wrong ? Math.round((correct / (correct + wrong)) * 100) : 0;

  el('statsGrid').innerHTML = `
    <div class="stat-box"><span class="muted">Studied Words</span><strong>${seen}</strong></div>
    <div class="stat-box"><span class="muted">Accuracy</span><strong>${acc}%</strong></div>
    <div class="stat-box"><span class="muted">Weak Items</span><strong>${state.progress.weakIds.length}</strong></div>
    <div class="stat-box"><span class="muted">Total Mistakes</span><strong>${wrong}</strong></div>
  `;
}

function populateFilters() {
  const levels = [...new Set(state.words.map((w) => w.level))].sort();
  const posList = [...new Set(state.words.map((w) => w.pos))].sort();
  const packs = [...new Set(state.words.map((w) => w.pack).filter(Boolean))].sort();

  el('filterLevel').innerHTML = '<option value="ALL">All</option>' + levels.map((l) => `<option>${l}</option>`).join('');
  el('filterPos').innerHTML = '<option value="ALL">All</option>' + posList.map((p) => `<option>${p}</option>`).join('');
  el('filterPack').innerHTML = '<option value="ALL">All</option>' + packs.map((p) => `<option>${p}</option>`).join('');
}

function bindEvents() {
  document.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.view = btn.dataset.view;
      document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
      el(`view-${state.view}`).classList.add('active');
      if (state.view === 'bank') renderBank();
      if (state.view === 'progress') renderProgress();
    });
  });

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.mode;
      el('meaningControls').classList.toggle('hidden', state.mode !== 'meaning');
      renderCard();
    });
  });

  ['filterLevel', 'filterPos', 'filterPack'].forEach((id) => {
    el(id).addEventListener('change', () => {
      state.filters.level = el('filterLevel').value;
      state.filters.pos = el('filterPos').value;
      state.filters.pack = el('filterPack').value;
      state.bankPage = 1;
      renderCard();
      if (state.view === 'bank') renderBank();
    });
  });

  el('includeAutoLevel').addEventListener('change', () => {
    state.filters.includeAutoLevel = el('includeAutoLevel').checked;
    renderCard();
  });

  el('meaningDir').addEventListener('change', () => { state.options.meaningDir = el('meaningDir').value; renderCard(); });
  el('answerFormat').addEventListener('change', () => { state.options.answerFormat = el('answerFormat').value; renderCard(); });

  el('choicesBox').addEventListener('click', (e) => {
    const btn = e.target.closest('.choice-btn');
    if (!btn || state.checked) return;
    el('choicesBox').querySelectorAll('.choice-btn').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
    state.selectedChoice = decodeURIComponent(btn.dataset.val);
  });

  document.querySelectorAll('.umlaut-bar button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = el('answerInput');
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      input.value = input.value.slice(0, start) + btn.dataset.char + input.value.slice(end);
      input.focus();
    });
  });

  el('submitBtn').addEventListener('click', submitAnswer);
  el('nextBtn').addEventListener('click', renderCard);

  el('flagBtn').addEventListener('click', () => {
    if (!state.currentItem) return;
    const isWeak = toggleWeak(state.progress, state.currentItem.id);
    el('flagBtn').textContent = isWeak ? 'Weak ★' : 'Mark Weak';
  });

  document.addEventListener('keydown', (e) => {
    if (state.view !== 'drill') return;
    if (e.key === 'Enter') {
      if (state.checked) renderCard();
      else submitAnswer();
    }
    if (!state.checked && state.currentQuestion?.format === 'mcq' && ['1', '2', '3', '4'].includes(e.key)) {
      const btns = [...el('choicesBox').querySelectorAll('.choice-btn')];
      const target = btns[Number(e.key) - 1];
      if (target) target.click();
    }
  });

  el('bankSearch').addEventListener('input', (e) => { state.bankQuery = e.target.value; state.bankPage = 1; renderBank(); });
  el('prevPage').addEventListener('click', () => { if (state.bankPage > 1) { state.bankPage -= 1; renderBank(); } });
  el('nextPage').addEventListener('click', () => { state.bankPage += 1; renderBank(); });

  el('bankBody').addEventListener('click', (e) => {
    const btn = e.target.closest('.weak-toggle');
    if (!btn) return;
    toggleWeak(state.progress, btn.dataset.id);
    renderBank();
  });

  el('exportProgress').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state.progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'progress.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  el('importProgress').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = JSON.parse(await file.text());
    state.progress = {
      items: data.items && typeof data.items === 'object' ? data.items : {},
      weakIds: Array.isArray(data.weakIds) ? data.weakIds : []
    };
    saveProgress(state.progress);
    renderProgress();
    renderCard();
  });

  el('resetProgress').addEventListener('click', () => {
    state.progress = resetProgress();
    renderProgress();
    renderCard();
  });
}

async function init() {
  bindEvents();
  try {
    const { meta, words, countMismatch } = await loadWordsDataset('./words.min.json');
    state.meta = meta;
    state.words = words;
    const note = countMismatch ? ` (meta:${meta.count})` : '';
    el('datasetMeta').textContent = `${words.length} words${note} · offline`;
    populateFilters();
    renderCard();
  } catch (err) {
    el('datasetMeta').textContent = 'Load failed';
    el('promptText').textContent = 'Could not read words.min.json';
    el('promptSub').textContent = 'Run via a local server (e.g. python3 -m http.server) or GitHub Pages.';
    console.error(err);
  }
}

init();