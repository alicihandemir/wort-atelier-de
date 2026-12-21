function normalizeEntry(raw) {
  const glosses = Array.isArray(raw.en) ? raw.en.filter(Boolean) : [];
  return {
    id: String(raw.id || ''),
    lemma: String(raw.lemma || '').trim(),
    pos: String(raw.pos || 'other').trim(),
    level: String(raw.level || 'UNRATED').trim(),
    levelAuto: Boolean(raw.level_auto),
    zipf: typeof raw.zipf === 'number' ? raw.zipf : 0,
    pack: raw.pack ? String(raw.pack) : null,
    en: glosses,
    article: raw.article || null,
    plural: raw.plural || null,
    pluralAlt: raw.plural_alt || null,
    pluralRare: raw.plural_rare || null,
    genitive: raw.genitive || null,
    pluralOnly: Boolean(raw.plural_only),
    separable: Boolean(raw.separable),
    prefix: raw.prefix || null,
    present: raw.present || null,
    preteriteIch: raw.preterite_ich || null,
    participle2: raw.participle2 || null,
    aux: raw.aux || null,
    subjunctive2Ich: raw.subjunctive2_ich || null,
    imperative: raw.imperative || null,
    formsComplete: raw.forms_complete !== false,
    irregular: Boolean(raw.irregular),
    caseRule: raw.case || null,
    conjType: raw.type || null,
    verbPosition: raw.verb_position || null,
    comparative: raw.comparative || null,
    superlative: raw.superlative || null
  };
}

export async function loadWordsDataset(url = './words.min.json') {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} while loading ${url}`);
  }
  const data = await res.json();
  const meta = data.meta || {};
  const rawWords = Array.isArray(data.words) ? data.words : [];
  const words = rawWords.map(normalizeEntry).filter((w) => w.id && w.lemma && w.en.length > 0);

  return {
    meta,
    words,
    countMismatch: typeof meta.count === 'number' && meta.count !== rawWords.length
  };
}

export const capabilities = {
  article: (w) => w.pos === 'noun' && Boolean(w.article),
  conjugation: (w) => w.pos === 'verb' && Object.values(w.present || {}).some(Boolean),
  participle2: (w) => w.pos === 'verb' && Boolean(w.participle2),
  command: (w) => w.pos === 'verb' && Boolean(w.imperative?.du || w.imperative?.ihr),
  case: (w) => Boolean(w.caseRule),
  wordOrder: (w) => Boolean(w.verbPosition),
  comparison: (w) => Boolean(w.comparative || w.superlative)
};

export function summarizeForms(w) {
  if (w.pos === 'noun') {
    const parts = [w.article, w.lemma].filter(Boolean).join(' ');
    const pl = w.pluralOnly ? 'plural only' : (w.plural ? `pl. ${w.plural}` : '');
    return [parts, pl].filter(Boolean).join(' · ');
  }
  if (w.pos === 'verb') {
    const aux = w.aux ? `${w.aux} ` : '';
    const p2 = w.participle2 ? `${aux}${w.participle2}` : '';
    return [w.preteriteIch, p2, w.separable ? 'sep.' : ''].filter(Boolean).join(' · ');
  }
  if (w.comparative || w.superlative) {
    return [w.comparative, w.superlative].filter(Boolean).join(' / ');
  }
  return w.caseRule || w.verbPosition || '—';
}