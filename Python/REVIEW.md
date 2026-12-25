# Python board-preparation review

## Answers checked, mock papers like the real one, simple lessons (24 December 2026)

- Every answer was checked: the program was run, the question was solved first, or the text was compared with a source.
  What was wrong is corrected in the source files (`sources/book_errata.json` has the
  reason for each corrected book question). `tools/check_answers.py` runs in every build, so these mistakes cannot come back.
- Questions show the tables and files that they use (`tools/references.py`, `assets/qbank/reference.json`).
- Mock papers are a stored list now: `sources/mock_papers.json`. The normal build never changes it, so a paper number
  always gives the same paper. To choose new papers run `python Python/tools/make_papers.py --write`. **Do this only
  before you give paper numbers to a class.** `tools/check_mock.py` checks all 1,998 papers in every build.
- Full papers have the choices (A) OR (B) of the CBSE sample paper 2026–27.
- 33 questions on topics that the syllabus does not name are marked as extra (`tools/outside_syllabus.py`).
- The short lessons in `sources/learn` are written in simple English. In ten chapters they are one part of the lesson
  (`SHORT` in `tools/build_chapter_hub.py`). The original lessons in `sources/theory` are unchanged.
- Class 11 chapters start with the easy questions that the site marks.
- Every file is asked for with a version (`?v=...`, made by `tools/stamp.py`), so a student never gets a mix of old and new files.
- `.../home/Python/` opens the home page (`index.html`).

## Easier to find, easier to follow (23 December 2026)

A separate reviewer used the site as a student on a phone and reported 20 problems. After
the changes it checked all of them again and found 12 smaller ones, which were also fixed.

- Every page has four main links and a Menu with all tools and chapters.
- The home page has a Class 11 / 12 switch, short chapter rows, "Continue" links and a search
  that accepts small spelling mistakes. Search words are in `tools/chapter_info.py`.
- Lessons with several parts have a "Part 1 of 3" bar and Next buttons. The text is unchanged.
- Questions are called "Question 12" (same number as in the PDF book) or "Extra question 5".
- Assertion and reason questions have options and are marked by the site.
- 49 older answers that were hidden behind the word "Details" are visible again.
- Mock papers: answers and marks are kept until the student starts another paper.
- My revision hides the old answer. A right answer removes the question from the list.
- Older pages show a link to the new chapter at the top (`CHAPTERS` in `assets/clean.js`).

## Labs, mock papers and offline use (23 December 2026)

New pages: `mock-test.html`, `python-lab.html`, `sql-lab.html`, `my-revision.html`,
`quick-reference.html`, `practical.html`, `syllabus.html`. The home page and chapter
pages have a common menu, a dark theme and Run buttons. All older addresses still work.

Rebuild and check everything with one command:

```text
python Python/tools/build_all.py
```

What to edit:

| To change | Edit |
|---|---|
| Question books | `sources/tex/*.tex`, then copy the new PDF to `downloads/` and update `sources/book_checksums.json` |
| Extra Class 11 one-mark questions | `sources/extra_mcq_src.py` (keys are found by running the code) |
| Challenges | `sources/challenges_src.py` (expected results come from the solutions; `more()` makes the extra values) |
| Sample files and tables | `sources/practice_data.json` (`own` and `own_files`: tables and files of one question; `more`: extra rows that only the SQL challenges use for checking) |
| Quick reference, practical, syllabus | `sources/reference_src.py` |
| Mock papers: pattern, question pools, questions that may not be used | `tools/make_papers.py`, then run it with `--write` (this changes the paper numbers) |
| Short lessons in simple English | `sources/learn/*.html` |
| Marks or kind of a question | `REVIEWED_MARKS`, `REVIEWED_TYPES` in `tools/build_chapter_hub.py` |

A mock paper number gives the same questions until you run `make_papers.py --write`. New
questions do not change the stored papers.

Python runs in the browser with Pyodide and SQL with sql.js. Both are stored in
`assets/vendor/`, so no page needs another website. When a file there is replaced, change
`VENDOR` in `sw.js` (`sh-vendor-1` to `sh-vendor-2`) so that phones fetch the new copy.

The older lesson pages use `assets/legacy-base.css` and `assets/legacy-tailwind.css`,
compiled once with Tailwind 3.4. If you use a new Tailwind class on those pages, compile
these files again or write the style in the page.

SQL Lab uses SQLite with a layer that accepts the MySQL commands in the syllabus. The
`mysql.connector` in Python Lab is a small copy of the parts CBSE uses.

## Chapter hub and book import (6 December 2026)

The current chapter hub is described in [BOOK_IMPORT_REVIEW.md](BOOK_IMPORT_REVIEW.md).
It imports all eleven supplied books, preserves sources and PDFs, uses chapter-specific
question files, and retains existing URLs through links or fragment-aware redirects.
The earlier review below is historical; its page layout and question counts predate this import.

All 13 imported diagram placeholders now use PNG crops from the original PDFs
(11 network diagrams and two flowcharts). The crops are saved under `image/books/`;
`sources/diagram_crops.json` records their source pages and crop rectangles. To
regenerate them, run `python Python/tools/extract_book_diagrams.py` with Poppler's
`pdftoppm` on PATH. Normal rebuilds use the saved PNGs. The image links, dimensions,
alt text and complete mapping are checked by `check_books.py`.

On 7 December, Q3.19's loop return was corrected in the TeX, downloadable PDF
and PNG crop; see `sources/book_errata.json` for provenance. Eight Board Pattern
questions now have specific types, and Q18 no longer has an output draft box.
The nine obsolete website files and requested root temporary files/folders were
removed; `sources/cleanup-2026-12-07.json` lists the exact paths.

Rebuild the current hub with:

```text
python Python/tools/import_tex_books.py
python Python/tools/build_chapter_hub.py
python Python/tools/check_books.py
python Python/tools/check_site.py
python Python/tools/check_board_revision.py
node Python/tools/check_chapters.cjs
node Python/tools/check_navigation.cjs
node Python/tools/check_logic.cjs
node Python/tools/check_performance.cjs
```

The old supplement builder now writes to the preserved source HTML. Run the chapter
builder after changing that supplement. The index refresher reads preserved board sources
so redirect pages cannot replace question previews.


Review completed: 14 November 2026. Scope: Python learning content for CBSE
Computer Science (083), Classes XI and XII, including Python–MySQL connectivity.

Start with `board_revision.html`, linked from `python.html`. The supplement has a
syllabus map, essential revision notes, and 49 original solved questions across
seven formats. Marks and difficulty labels are editorial guidance, not official
CBSE allocations. Optional enrichment is distinguished from prescribed topics.

## Corrections

- Clarified dictionary hashability, mutability, function scope and return values,
  string methods, statistics.mode(), input assumptions, and text-file positions.
- Replaced unsafe variable-length pickle overwrites with read–modify–rewrite.
- Clarified CSV assumptions and Python–MySQL cursor, transaction and ordering
  behaviour.
- Single-choice quiz grading excludes detected multiple-answer items; those use
  the full revealed solution. Updated the saved-question identifier prefix.
- Balanced the new assertion–reason answer positions and corrected topic filters.
- Refreshed question-bank previews and validated static and dynamic destinations.

## Follow-up improvements (14 November 2026)

- Corrected function-definition timing, global-name rebinding versus object
  mutation, invalid parameter names, keyword spelling, dictionary hashability,
  imports and missing input assumptions.
- The rectangle solution now uses nested loops as requested. The student-stack
  POP function now performs the requested complete drain and display itself.
- Qualified networking bandwidth and MAC-address explanations, stated the
  copper Ethernet assumption, and removed the unsupported traffic-ratio claim.
- Repaired the networking page's extra closing tags.
- Removed answer text from indexed previews, including inline coloured answers.
- Added scope filters and diverse chapter practice sets of up to ten core items.
- Added editorial marks, difficulty and rubric estimates throughout the bank.
  These are practice suggestions, not independently calibrated exam allocations;
  question-specific solution guidance takes precedence. Scope tags are generated
  from topic classifications and explicit extension terms and remain editable.
- Fixed unique reveal counting and stable question IDs for quiz/progress storage.
  The new `sh-progress-v2` namespace leaves the old positional records untouched
  but does not reuse them, because they cannot safely be assigned to questions.
- Added dialog keyboard focus handling, focus restoration, accessible selection
  state and malformed-hash handling for topic navigation.

## Verification and limits

### Visual refresh (15 November 2026)

- Applied a shared warm-white and teal presentation layer to 26 course pages.
- Rebuilt the Python home page with a study routine, clear learn/practise/revise
  routes, searchable chapter cards and all 22 existing chapter destinations.
- The home page no longer downloads Tailwind, Font Awesome, highlighting assets
  or web fonts. Existing lesson pages retain their functional dependencies;
  duplicate Google font requests were removed throughout the course pages.
- Added shared study navigation, skip links and mobile section/topic selectors.
  Mobile sidebars are hidden only when their replacement controls are available.
- Added visible keyboard focus and reduced-motion styling, responsive card grids,
  quieter panels, consistent solution controls and readable code blocks.
- Navigation regression checks pass for section/topic selection, empty-topic
  exclusion, fragment synchronization and keyboard activation. Browser rendering
  remains unverified under the environment restrictions described below.
- Removed upfront syntax-highlighting script/style downloads from 23 lesson pages.
  Highlighting now requests one shared script only when code approaches the
  viewport; colours are local CSS. Hidden blocks are not highlighted upfront.
  Code and Copy remain usable if the optional script cannot load. Dedicated
  regressions verify deferred requests, deduplication and offline fallback.
  Existing lesson pages still use their legacy Tailwind CDN runtime; a fully
  local compiled replacement has not been implemented or performance-benchmarked.

### Academic and functional checks

- 116 automatically extracted deterministic code/output pairs matched execution.
  This is a subset of the existing examples, not execution of every question.
- 14 executable supplement cases passed, including file fixtures and edge checks.
- All 1,937 question-bank destinations validated, including dynamic file questions.
- 55 inline JavaScript blocks and all shared JavaScript assets passed syntax checks.
- Local reference scanning found no missing assets, including networking images.
- Dependency-free tests execute the actual UI functions against small fixtures:
  unique reveal counting, reordered stable MCQ IDs, multiple-answer exclusion,
  filtering against the full question bank, mixed-format practice and keyboard logic.
- Full DOM integration tests are supplied but were not executed: jsdom was not
  available and environment package/network restrictions prevented installation.
  Browser security previously blocked local-file preview. Rendered layout and
  full browser interactions therefore remain unverified.
- MySQL examples were reviewed but not executed against a live MySQL server.
- Git diff whitespace checking passes with Windows CRLF line endings handled.

## Rebuilding and checking

From the repository root:

```text
python Python/tools/build_board_revision.py
python Python/tools/refresh_question_index.py
python Python/tools/check_board_revision.py
node --check Python/assets/study.js
node --check Python/assets/qbank-data.js
python Python/tools/check_site.py
node Python/tools/check_logic.cjs
node Python/tools/check_navigation.cjs
node Python/tools/check_performance.cjs
```

Optional full DOM suite (requires `jsdom`):
`node Python/tools/check_interactions.cjs`. Set `DOM_TEST_MODULE` to the jsdom
entry point when installed outside the normal Node module path. It deliberately
does not fetch CDN assets or open a browser and cannot verify visual layout.

The builder reads `assets/board-revision-template.html`. Edit that template and
the builder's question definitions before regenerating the supplement.

## Official references

- [2026–27 syllabus](https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart2/Computer_Science_SecP2_2026-27.pdf)
- [2026–27 sample paper](https://cbseacademic.nic.in/web_material/SQP/ClassXII_2026_27/ComputerScience-SQP.pdf)
- [2026–27 marking scheme](https://cbseacademic.nic.in/web_material/SQP/ClassXII_2026_27/ComputerScience-MS.pdf)

The sample paper specifies 37 questions, 70 marks and three hours, with section
allocations 21×1, 7×2, 3×3, 4×4 and 2×5. This includes networking and databases;
the Python supplement is not a complete 70-mark Computer Science mock paper.
Recheck these references when the academic session changes.
