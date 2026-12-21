const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

export const VERB_PERSONS = [
  { key: 'ich', label: 'ich (I)' },
  { key: 'du', label: 'du (you, singular)' },
  { key: 'er_sie_es', label: 'er/sie/es (he/she/it)' },
  { key: 'wir', label: 'wir (we)' },
  { key: 'ihr', label: 'ihr (you, plural)' },
  { key: 'sie_Sie', label: 'sie/Sie (they/you formal)' }
];

function pickDistractors(pool, target, formatter, count = 3) {
  const samePos = pool.filter((w) => w.id !== target.id && w.pos === target.pos && formatter(w));
  const fallback = pool.filter((w) => w.id !== target.id && formatter(w));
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

  if (mode === 'conjugation') {
    const selectedPersons = options.conjugationPersons.length
      ? options.conjugationPersons
      : VERB_PERSONS.map((person) => person.key);
    const availablePersons = selectedPersons.filter((person) => item.present?.[person]);
    const personKey = availablePersons[Math.floor(Math.random() * availablePersons.length)];
    const person = VERB_PERSONS.find((entry) => entry.key === personKey);
    const targetForm = item.present[personKey];
    const choices = [targetForm, ...pickDistractors(pool, item, (w) => w.present?.[personKey])];
    return {
      mode,
      prompt: item.lemma,
      sub: `Present tense · ${person.label} · ${item.en.join(', ')}`,
      format: options.answerFormat === 'typing' ? 'typing' : 'mcq',
      choices: choices.sort(() => Math.random() - 0.5),
      check: (ans) => norm(ans) === norm(targetForm),
      expected: `${person.label}: ${targetForm}`
    };
  }

  if (mode === 'participle2') {
    const targetForm = item.participle2;
    const choices = [targetForm, ...pickDistractors(pool, item, (w) => w.participle2)];
    return {
      mode,
      prompt: item.lemma,
      sub: `Partizip II · ${item.en.join(', ')}`,
      format: options.answerFormat === 'typing' ? 'typing' : 'mcq',
      choices: choices.sort(() => Math.random() - 0.5),
      check: (ans) => norm(ans) === norm(targetForm),
      expected: `${targetForm}${item.aux ? ` (with ${item.aux})` : ''}`
    };
  }

  if (mode === 'command') {
    const selectedPersons = options.commandPersons.length ? options.commandPersons : ['du', 'ihr'];
    const availablePersons = selectedPersons.filter((person) => item.imperative?.[person]);
    const personKey = availablePersons[Math.floor(Math.random() * availablePersons.length)];
    const targetForm = item.imperative[personKey];
    const verbType = item.separable ? 'separable' : 'non-separable';
    const choices = [targetForm, ...pickDistractors(pool, item, (w) => w.imperative?.[personKey])];
    return {
      mode,
      prompt: item.lemma,
      sub: `${personKey} command · ${verbType} verb`,
      format: 'mcq',
      choices: choices.sort(() => Math.random() - 0.5),
      check: (ans) => norm(ans) === norm(targetForm),
      expected: `${personKey}: ${targetForm}`
    };
  }

  if (mode === 'case') {
    const target = item.caseRule;
    const choices = [target, ...pickDistractors(pool, item, (w) => w.caseRule)];
    return {
      mode,
      prompt: item.lemma,
      sub: `Case · ${item.en.join(', ')}`,
      format: 'mcq',
      choices: choices.sort(() => Math.random() - 0.5),
      check: (ans) => norm(ans) === norm(target),
      expected: target
    };
  }

  if (mode === 'wordOrder') {
    const target = item.verbPosition;
    const choices = [target, ...pickDistractors(pool, item, (w) => w.verbPosition)];
    return {
      mode,
      prompt: item.lemma,
      sub: `Word order · ${item.en.join(', ')}`,
      format: 'mcq',
      choices: choices.sort(() => Math.random() - 0.5),
      check: (ans) => norm(ans) === norm(target),
      expected: target
    };
  }

  if (mode === 'comparison') {
    const availableForms = ['comparative', 'superlative'].filter((key) => item[key]);
    const formKey = availableForms[Math.floor(Math.random() * availableForms.length)];
    const target = item[formKey];
    const label = formKey === 'comparative' ? 'Comparative' : 'Superlative';
    const choices = [target, ...pickDistractors(pool, item, (w) => w[formKey])];
    return {
      mode,
      prompt: item.lemma,
      sub: `${label} · ${item.en.join(', ')}`,
      format: 'mcq',
      choices: choices.sort(() => Math.random() - 0.5),
      check: (ans) => norm(ans) === norm(target),
      expected: target
    };
  }

  // Default: Meaning (DE <-> EN) for ALL POS
  const dir = options.meaningDir === 'mixed'
    ? (Math.random() < 0.5 ? 'de2en' : 'en2de')
    : options.meaningDir;
  const directionLabel = dir === 'en2de' ? 'Translate to German' : 'Translate to English';

  if (dir === 'en2de') {
    const prompt = item.en.slice(0, 2).join(' / ');
    const choices = [item.lemma, ...pickDistractors(pool, item, (w) => w.lemma)];
    return {
      mode: 'meaning',
      prompt,
      sub: directionLabel,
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
    sub: directionLabel,
    format: options.answerFormat,
    choices: choices.sort(() => Math.random() - 0.5),
    check: (ans) => item.en.some((g) => norm(g) === norm(ans)),
    expected: item.en.join(', ')
  };
}