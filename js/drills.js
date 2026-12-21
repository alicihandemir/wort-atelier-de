const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

function pickDistractors(pool, target, formatter, count = 3) {
  const samePos = pool.filter((w) => w.id !== target.id && w.pos === target.pos);
  const fallback = pool.filter((w) => w.id !== target.id);
  const source = samePos.length >= count ? samePos : fallback;

  const picked = [];
  const seen = new Set([norm(formatter(target))]);
  const shuffled = [...source].sort(() => Math.random() - 0.5);

  for (const item of shuffled) {
    const label = formatter(item);
    const key = norm(label);
    if (!label || seen.has(key)) continue;
    seen.add(key);
    picked.push(label);
    if (picked.length === count) break;
  }
  return picked;
}

export function buildQuestion(mode, item, pool, options) {
  if (mode === 'article') {
    const optionsList = ['der', 'die', 'das'];
    return {
      mode,
      prompt: item.lemma,
      sub: `Meaning: ${item.en.join(', ')}${item.pluralOnly ? ' · Plural-only' : ''}`,
      format: 'mcq',
      choices: optionsList,
      check: (ans) => norm(ans) === norm(item.article),
      expected: `${item.article} ${item.lemma}${item.plural ? ` (pl. ${item.plural})` : ''}`
    };
  }

  if (mode === 'verb') {
    const targetForm = item.participle2 || item.present?.er_sie_es || item.preteriteIch;
    const promptForm = item.participle2 ? 'Partizip II' : '3rd sg. present';
    const choices = [targetForm, ...pickDistractors(pool, item, (w) => w.participle2 || w.present?.er_sie_es || w.preteriteIch)];
    return {
      mode,
      prompt: item.lemma,
      sub: `${promptForm} · ${item.en.join(', ')}`,
      format: options.answerFormat === 'typing' ? 'typing' : 'mcq',
      choices: choices.sort(() => Math.random() - 0.5),
      check: (ans) => norm(ans) === norm(targetForm),
      expected: `${item.aux ? item.aux + ' ' : ''}${targetForm} (pret. ${item.preteriteIch || '—'})`
    };
  }

  if (mode === 'separable') {
    const expected = item.imperative?.du || item.prefix || '—';
    const choices = [expected, ...pickDistractors(pool, item, (w) => w.imperative?.du || w.prefix || '')];
    return {
      mode,
      prompt: item.lemma,
      sub: item.separable ? 'Separable verb — du imperative / prefix' : 'Imperative (du)',
      format: 'mcq',
      choices: choices.sort(() => Math.random() - 0.5),
      check: (ans) => norm(ans) === norm(expected),
      expected: `du: ${item.imperative?.du || '—'} · ihr: ${item.imperative?.ihr || '—'}`
    };
  }

  if (mode === 'syntax') {
    const target = item.caseRule || item.verbPosition || item.comparative || item.superlative;
    const choices = [target, ...pickDistractors(pool, item, (w) => w.caseRule || w.verbPosition || w.comparative || w.superlative || '')];
    return {
      mode,
      prompt: item.lemma,
      sub: `${item.pos} · ${item.en.join(', ')}`,
      format: 'mcq',
      choices: choices.sort(() => Math.random() - 0.5),
      check: (ans) => norm(ans) === norm(target),
      expected: [item.caseRule, item.verbPosition, item.comparative, item.superlative].filter(Boolean).join(' · ')
    };
  }

  // Default: Meaning (DE <-> EN) for ALL POS
  const dir = options.meaningDir === 'mixed'
    ? (Math.random() < 0.5 ? 'de2en' : 'en2de')
    : options.meaningDir;

  if (dir === 'en2de') {
    const prompt = item.en.slice(0, 2).join(' / ');
    const choices = [item.lemma, ...pickDistractors(pool, item, (w) => w.lemma)];
    return {
      mode: 'meaning',
      prompt,
      sub: `POS: ${item.pos}`,
      format: options.answerFormat,
      choices: choices.sort(() => Math.random() - 0.5),
      check: (ans) => norm(ans) === norm(item.lemma),
      expected: `${item.article ? item.article + ' ' : ''}${item.lemma}`
    };
  }

  const primaryEn = item.en[0];
  const choices = [primaryEn, ...pickDistractors(pool, item, (w) => w.en[0])];
  return {
    mode: 'meaning',
    prompt: item.article ? `${item.article} ${item.lemma}` : item.lemma,
    sub: `POS: ${item.pos}`,
    format: options.answerFormat,
    choices: choices.sort(() => Math.random() - 0.5),
    check: (ans) => item.en.some((g) => norm(g) === norm(ans)),
    expected: item.en.join(', ')
  };
}