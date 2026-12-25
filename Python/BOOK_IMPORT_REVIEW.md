# Book import and chapter hub review

Authoritative sources: `sources/tex/`; PDFs: `downloads/`. Current source/PDF bytes are verified against `sources/book_checksums.json`; authorised corrections and original hashes are recorded in `sources/book_errata.json`. The redundant uploaded folder was removed.

| Book | Source questions | Imported | Merged into another record |
|---|---:|---:|---:|
| Class 11 Computer Science | 232 | 232 | 0 |
| Functions | 113 | 113 | 0 |
| Text Files | 84 | 84 | 0 |
| Binary and CSV Files | 182 | 182 | 0 |
| CSV Files | 72 | 72 | 70 |
| Stack | 47 | 47 | 0 |
| Computer Networks | 74 | 74 | 0 |
| Database Concepts and SQL | 90 | 90 | 0 |
| Python–MySQL | 51 | 51 | 0 |
| Exception Handling | 55 | 55 | 0 |
| Board Paper Pattern: Python | 22 | 22 | 13 |

1022 source questions; 939 canonical book records, plus 528 migrated website board questions. 1467 inline questions across 21 chapter pages. Other existing lesson questions remain reachable through chapter links and global search.

## Verification

Source counts, stable-ID/alias coverage, verbatim code preservation, PDF presence, chapter payload counts and redirects passed. Largest complete chapter question payload: 195,608 bytes; Learn loads no question payload. Search indexes load only after typing.

Book code checks: 112 passed; 0 require review; 91 skipped with explicit reasons. See `assets/qbank/output-checks.json`. These checks do not establish correctness of every answer.

## Possible errors and items needing attention

- Source answers are preserved, including questionable claims. The brief prohibits silently correcting them.
- Text Files Q2 describes tell() as a byte offset. In text mode its return value is an opaque position cookie; the new lesson warns about this.
- Text Files Q11 describes binary data as exactly as held in memory. Serialised data is not necessarily a literal memory image.
- Stack Q1 offers both LIFO and FILO. Its explanation acknowledges this; the question is self-assessed, not automatically graded.
- csv-q48: Same question, different explanation: both answers preserved
- csv-q67: Same question, different explanation: both answers preserved
- board-pattern-q1: Same question, different explanation: both answers preserved
- board-pattern-q2: Same question, different explanation: both answers preserved
- board-pattern-q3: Same question, different explanation: both answers preserved
- board-pattern-q4: Same question, different explanation: both answers preserved
- board-pattern-q5: Same question, different explanation: both answers preserved
- board-pattern-q6: Same question, different explanation: both answers preserved
- board-pattern-q7: Same question, different explanation: both answers preserved
- board-pattern-q8: Same question, different explanation: both answers preserved
- board-pattern-q12: Same question, different explanation: both answers preserved
- board-pattern-q17: Same question, different explanation: both answers preserved

### Output comparisons needing review

None.

### Diagrams

All 13 diagram occurrences are cropped from the supplied PDFs (including the authorised Q3.19 correction): 11 network diagrams and two Class 11 flowcharts. PNGs total 265,432 bytes. All crops were visually inspected for complete labels and connections.
Images load lazily, resize within the chapter panel, have descriptive alt text and explicit dimensions, and link to the full-size PNG and source PDF page. They remain inside the original question/answer location.
Crop coordinates, physical PDF page numbers and resolution are recorded in `sources/diagram_crops.json`. To reproduce the PNGs, install Poppler with `pdftoppm` on PATH and run `python Python/tools/extract_book_diagrams.py` before the normal import/build. Ordinary website rebuilds use the saved PNGs and need no PDF renderer.

| Question | PDF page | PNG |
|---|---:|---|
| networks-q54 | 17 | `image/books/networks-q54-1.png` |
| networks-q54 | 17 | `image/books/networks-q54-2.png` |
| networks-q54 | 18 | `image/books/networks-q54-3.png` |
| networks-q60 | 19 | `image/books/networks-q60-1.png` |
| networks-q61 | 20 | `image/books/networks-q61-1.png` |
| networks-q62 | 21 | `image/books/networks-q62-1.png` |
| networks-q63 | 22 | `image/books/networks-q63-1.png` |
| networks-q64 | 23 | `image/books/networks-q64-1.png` |
| networks-q65 | 24 | `image/books/networks-q65-1.png` |
| networks-q70 | 26 | `image/books/networks-q70-1.png` |
| networks-q71 | 27 | `image/books/networks-q71-1.png` |
| class11-q3.8 | 15 | `image/books/class11-q3.8-1.png` |
| class11-q3.19 | 18 | `image/books/class11-q3.19-1.png` |

## Duplicates

Exact normalised question matches are merged only with code blocks preserved verbatim. Different explanations remain available as answer variants. All source IDs map to canonical IDs. Complete merge list: `assets/qbank/import-report.json`.
3 possible overlaps with the older website bank are listed in `assets/qbank/duplicate-review.json`. Near matches are not automatically removed because differences in code, conditions or explanations can matter.

## Remaining root temporary files


## Page changes

- `python.html` and `question_bank.html`: class/chapter cards, progress, on-demand question search, book downloads and board route.
- `chapter-*.html`: shared Learn / Practise / Board / Test layout, mobile bottom tabs, filters, saved output drafts, explicit completion/review flags, mixed quizzes and previous/next links.
- Eight old `board_*.html` pages: fragment-preserving redirects to the matching chapter and question. Source HTML remains in `sources/html/`.
- Other original lesson URLs remain unchanged. Selected existing notes are also available on demand inside the new Learn panels.
- Existing `sh-progress-v2` data is retained. Book state is stored under its `books` property; previous board-question opens are recognised separately from explicit completion.

## Preview and rebuild

From the repository root in PowerShell:

```powershell
python Python/tools/import_tex_books.py
python Python/tools/build_chapter_hub.py
python Python/tools/check_books.py
python -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/Python/python.html . For phone testing on the same trusted Wi-Fi, use `python -m http.server 8000 --bind 0.0.0.0`, allow private-network access if Windows asks, and open `http://YOUR-PC-LAN-IP:8000/Python/python.html` on the phone. Use `ipconfig` to find the PC IPv4 address. Stop the server with Ctrl+C.

Check phone navigation, horizontal code/table scrolling, answer hiding, output drafts, persistence after reload, review flags, quiz scoring, PDF downloads and old bookmarks. Check SQL reference tables, diagram enlargement and source PDF links.

Rendered browser/mobile layout and full browser integration have not been verified in this session. Existing legacy lesson pages still have their prior CDN dependencies; the new chapter UI uses local CSS and JavaScript only. No commit, push or merge has been made.

## Reviewed website overlaps

- `q-bfn-47` → `functions-q41`; both explanations retained.
- `q-bex-54` → `exceptions-q46`; both solutions and their sample runs retained.
- `q-net-264` → `networks-q40` in the new bank; the original lesson URL remains available.
- `q-fnq-88` is retained separately: its code omits the final print, so it has a different output.

## Chapter-by-chapter inventory

| Page | Inline questions | Question data bytes |
|---|---:|---:|
| `chapter-computer-system.html` | 20 | 21179 |
| `chapter-number-system-encoding-schemes-and-boolean-logic.html` | 20 | 23424 |
| `chapter-introduction-to-problem-solving.html` | 20 | 25867 |
| `chapter-getting-started-with-python.html` | 34 | 39724 |
| `chapter-flow-of-control.html` | 27 | 30634 |
| `chapter-strings.html` | 35 | 40311 |
| `chapter-lists.html` | 30 | 33392 |
| `chapter-tuples.html` | 29 | 31507 |
| `chapter-dictionaries.html` | 29 | 33050 |
| `chapter-introduction-to-python-modules.html` | 26 | 31115 |
| `chapter-societal-impact.html` | 20 | 29790 |
| `chapter-functions.html` | 189 | 195608 |
| `chapter-exceptions.html` | 120 | 108953 |
| `chapter-text-files.html` | 126 | 155335 |
| `chapter-binary-files.html` | 122 | 155686 |
| `chapter-csv.html` | 100 | 125631 |
| `chapter-stack.html` | 111 | 104248 |
| `chapter-networks.html` | 127 | 124229 |
| `chapter-sql.html` | 159 | 165432 |
| `chapter-python-mysql.html` | 102 | 112932 |
| `chapter-board-pattern.html` | 21 | 32668 |

## Follow-up fixes (6 December 2026)

- Restored the exact story.txt contents on Text Files Q79–Q81, including direct links and quiz views. Added the eight-row STUDENT reference table to Python–MySQL practice and Board panels.
- Merged the two board-pattern chapters into one Board Paper Pattern page linked from both classes. Stable question IDs and the old Class 11 board URL are preserved. Chapter/title text no longer contains LaTeX double/triple hyphens.
- At narrow widths, the four bottom tabs use equal shrinking grid tracks. Tables and code scroll within their containers; flex children, notes, images and previous/next links cannot force their parent wider. The 390px layout still requires a rendered browser check; source and structure checks are not a visual test.
- Class 11 revision material is chapter-specific. Added short Learn notes for Exceptions, Networks, SQL and Python–MySQL. These four supplied books have no appendices: their introductions, reference material and worked explanations were used instead. Editorial summaries live in sources/chapter_notes.json.
- Corrected TeX control-word delimiter whitespace, preserving the doubled backslashes in the Python Windows-path literal without inserting spaces.
- Removed the redundant CBSE_CS_All_Question_Books folder after verifying all 11 TeX/PDF pairs against retained copies; SHA-256 checksums are saved in sources/book_checksums.json. Moved Study_Hub_Python_Improvement_Prompt.md to the repository root. Removed unused assets/qbank/search.json and its generation step. Root temporary files were initially retained; the requested cleanup was completed on 7 December (see below).
- Re-ran import, content, link, code, progress, navigation and syntax checks. No commit, push or merge.

## Corrections and cleanup (7 December 2026)

- Q3.19 loop now returns just above the decision, without resetting sum or i. Corrected the TeX, the PDF vector path on physical page 18, and the PNG crop. Inspected the corrected crop. The PDF was updated directly because local TeX compilation was unavailable; a full TeX rebuild remains unverified. Source/PDF hashes and provenance are recorded in sources/book_errata.json.
- Board Pattern Q10: error-correction; Q11: short-answer (with an alternative output question); Q15, Q16, Q18 and Q22: program; Q20 and Q21: case-study. Output draft boxes now appear only for predict-output questions; Q18 has none. Regression checks cover these types and Q18 rendering.
- Removed the nine unused website files after checking references. Removed the requested root temporary files and folders. Exact removal list:
- `Python/assets/qbank/lesson-Python_Basic_PartI.html`
- `Python/assets/qbank/lesson-Python_Basic_PartII.html`
- `Python/assets/qbank/lesson-python_network.html`
- `Python/assets/qbank/lesson-Python_SQL_Interface.html`
- `Python/assets/qbank/lesson-python_SQL.html`
- `Python/assets/qbank/lesson-python_stack_questions.html`
- `Python/assets/qbank/board-paper-pattern-cbse-sample-paper-2026-27-1.json`
- `Python/assets/qbank/board-paper-pattern-cbse-sample-paper-2026-27-study-1.json`
- `Python/test.html`
- `audit_python_tmp.py`
- `audit_results_tmp.json`
- `file_questions_tmp.json`
- `finish_review_tmp.py`
- `mysql_review_tmp.txt`
- `New Text Document.txt`
- `review_python_tmp.py`
- `revise_more_tmp.py`
- `revise_python_tmp.py`
- `revision_log_tmp.json`
- `dom_review_tmp`
- `__pycache__`
