# WortAtelier DE

A lightweight German vocabulary and grammar trainer that runs in your browser. The app is a static site: it has no build step, backend, or package dependencies.

**Try it online:** [Open WortAtelier DE on GitHub Pages](https://alicihandemir.github.io/wort-atelier-de/).

## Features

- **Meaning:** practise German-to-English, English-to-German, or mixed vocabulary. Choose one or more parts of speech and use multiple choice or typing.
- **Article:** choose *der*, *die*, or *das* for a noun.
- **Verb Conjugation:** practise present-tense forms for selected grammatical persons.
- **Partizip II:** practise German past participles.
- **Command:** practise *du* and *ihr* imperative forms; filter separable and non-separable verbs.
- **Case, Word Order, and Comparison:** practise preposition case rules, conjunction word order, and adjective comparative or superlative forms.
- **Mistake Hunter:** prioritizes weak words and words answered incorrectly more often than correctly.
- **Word Bank:** search German lemmas and English glosses, review forms, and mark words as weak.
- **Progress:** review study totals and accuracy, and export, import, or reset progress.
- **Filters:** narrow practice and the word bank by level and topic pack, and optionally exclude automatically estimated levels.

## Run locally (optional)

Use these steps if you want to run the checked-out files on your computer. You need a modern browser and a local static web server. Python's built-in server is one option; no packages need to be installed.

1. Open a terminal in the repository folder.
2. Start the server:

   ```powershell
   python -m http.server 8000
   ```

3. Visit [http://localhost:8000](http://localhost:8000).
4. Stop the server with `Ctrl+C` when finished.

Serve the folder over HTTP rather than opening `index.html` directly. The app loads its JavaScript modules and word data using browser `fetch`, which may be blocked from a `file://` URL.

The live site above is hosted as static files with GitHub Pages. To deploy a fork, publish the repository root so `index.html`, `styles.css`, `js/`, and `words.min.json` remain at their expected paths.

## Using the app

### Drills

Choose an exercise from the left-hand menu. Exercise-specific options appear above the question. In Meaning, the word-type checkboxes allow one category, several categories, or all types. In Verb Conjugation and Command, select the grammatical persons or verb types you want to practise.

For multiple choice, click an option or press `1`–`4`. Press `Enter` to check an answer and again to move to the next question. In typing mode, enter your answer and use the German character buttons when needed. Use **Mark Weak** to add or remove a word from weak-word practice.

### Word Bank

Search by German lemma or English gloss. Use the level and pack filters to narrow the results. The star button toggles whether a word is marked weak. Entries are shown 40 per page.

### Progress and saved data

Progress is saved in your browser's `localStorage` for this site's origin; it is not uploaded to a backend. Different browsers or hostnames have separate progress.

- **Export progress.json** downloads a backup.
- **Import progress.json** loads a backup and replaces the progress currently in the browser.
- **Reset All Progress** clears the saved progress.

## Word dataset

[`words.min.json`](./words.min.json) contains approximately 5,039 German entries, including English glosses, approximate levels, parts of speech, and available noun, verb, and grammar information. Some entries belong to the `elektro` topic pack.

Level labels are the project author's estimates, not official CEFR or Goethe classifications. Entries marked `level_auto` have an automatically estimated level based on word frequency. Frequency values come from `wordfreq`.

The dataset metadata lists its sources and attribution notes:

- [german-nouns](https://github.com/gambolputty/german-nouns)
- [german-verbs-database](https://github.com/viorelsfetea/german-verbs-database)
- [wordfreq](https://github.com/rspeer/wordfreq)
- English glosses and level assignments written for this project

## Licensing

The application license is in [`LICENSE`](./LICENSE) (GNU GPL version 3). The word dataset has additional source and attribution requirements: some noun and verb data derives from Wiktionary under CC BY-SA. Before redistributing `words.min.json`, follow the dataset's embedded licensing note, including attribution and applicable share-alike terms.