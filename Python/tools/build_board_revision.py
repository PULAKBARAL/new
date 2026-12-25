"""Build the original, syllabus-focused supplement. Run from any directory."""
from pathlib import Path
import html
import json

ROOT = Path(__file__).resolve().parents[1]
QUESTIONS = []

def add(topic, kind, marks, level, prompt, answer, code='', output=None, files=None, checks=''):
    QUESTIONS.append(dict(id='q-review-'+str(len(QUESTIONS)+1), topic=topic,
        kind=kind, marks=marks, level=level, prompt=prompt, answer=answer,
        code=code, output=output, files=files or {}, checks=checks))

add('Fundamentals', 'MCQ', 1, 'Foundation', 'What does -11 // 4 evaluate to? (a) -2 (b) -3 (c) 2 (d) 3', '(b) -3. Floor division rounds down, toward negative infinity.')
add('Fundamentals', 'Fill in the Blanks', 1, 'Foundation', 'In x = int("17"), the right-hand expression evaluates to an object of type ____.', 'int. int("17.5") would raise ValueError; int(17.5) gives 17.')
add('Fundamentals', 'True / False', 1, 'Application', 'For built-in lists, a == b implies a is b.', 'False. Equality compares contents; identity asks whether the references designate the same object.')
add('Fundamentals', 'Assertion & Reason', 1, 'Application', 'A: int(-3.9) equals -3. R: Conversion from a finite float to int truncates toward zero.', '(a) Both true, and R explains A. This differs from floor division.')
add('Fundamentals', 'Output-Based', 2, 'Application', 'Predict the exact output, including numeric types.', 'Exponentiation is right-associative; / produces a float for these operands.', 'print(2 ** 3 ** 2)\nprint(9 / 2, 9 // 2)\nprint(-9 // 2, -9 % 2)', '512\n4.5 4\n-5 1\n')
add('Fundamentals', 'Error Identification', 2, 'Application', 'n = input("Number: "); print(n + 2) is intended to add 2 to an integer entered by the user. Identify and correct the error.', 'TypeError: input returns str. Use n = int(input("Number: ")), then print(n + 2). Assume valid integer input. Award 1 mark for cause and 1 for correction.')
add('Fundamentals', 'Programming', 3, 'Application', 'Write a function absolute_value(n) using a conditional, without abs(). It must handle negative, zero and positive integers.', 'Award 1 mark each for the negative test, returning -n, and returning n otherwise.', 'def absolute_value(n):\n    if n < 0:\n        return -n\n    return n\n\nprint(absolute_value(-8), absolute_value(0), absolute_value(5))', '8 0 5\n', checks='assert absolute_value(-1) == 1\nassert absolute_value(0) == 0')

add('Strings', 'MCQ', 1, 'Application', 'What is "a,,b".split(",")? (a) ["a", "b"] (b) ["a", "", "b"] (c) ("a", "b") (d) Error', '(b). An explicit separator retains the empty field between adjacent separators; split() without arguments treats runs of whitespace differently.')
add('Strings', 'Fill in the Blanks', 1, 'Foundation', 'The method that returns a three-item tuple (before, separator, after) at the first match is ____.', 'partition(). If the separator is absent, the result is (original_string, "", "").')
add('Strings', 'True / False', 1, 'Application', '"".isalpha() returns True because it contains no digits.', 'False. isalpha(), isdigit(), isalnum() and isspace() require at least one character.')
add('Strings', 'Assertion & Reason', 1, 'Application', 'A: s.upper() does not change s in place. R: Python strings are immutable.', '(a) Both true, and R explains A. Assign the returned string if it is needed later.')
add('Strings', 'Output-Based', 2, 'Application', 'Predict the output. In the first line, the second separator is a literal | character.', 'partition splits only at the first occurrence; count counts non-overlapping occurrences.', 's = "red:blue:green"\nprint(s.partition(":"), s.endswith("green"), sep="|")\nprint("aaaa".count("aa"), "Python"[-2::-2])', "('red', ':', 'blue:green')|True\n2 otP\n")
add('Strings', 'Error Identification', 2, 'Application', 's = "board"; s[0] = "B" should produce "Board". Correct the error.', 'TypeError: string items cannot be reassigned. Use s = "B" + s[1:]. Award 1 mark for explanation and 1 for a valid corrected assignment.')
add('Strings', 'Programming', 3, 'Application', 'Write word_frequency(text) returning a dictionary of whitespace-separated words counted case-insensitively. Retain punctuation as part of a word.', 'Award 1 mark for lower/split, 1 for updating counts, 1 for returning the dictionary. The empty input returns {}.', 'def word_frequency(text):\n    counts = {}\n    for word in text.lower().split():\n        counts[word] = counts.get(word, 0) + 1\n    return counts\n\nprint(word_frequency("Learn Python learn"))', "{'learn': 2, 'python': 1}\n", checks='assert word_frequency("") == {}\nassert word_frequency("a A a.") == {"a": 2, "a.": 1}')

add('Collections', 'MCQ', 1, 'Application', 'Which object can be a dictionary key? (a) [1, 2] (b) {"x": 1} (c) (1, [2]) (d) (1, 2)', '(d). A tuple is hashable only when all its elements are hashable.')
add('Collections', 'Fill in the Blanks', 1, 'Foundation', 'After d = {"A": 4}, d.setdefault("A", 9) returns ____, and d["A"] is ____.', '4; 4. setdefault returns the existing value and does not overwrite it.')
add('Collections', 'True / False', 1, 'Application', 'sorted((3, 1, 2)) returns a tuple.', 'False. It returns the new list [1, 2, 3].')
add('Collections', 'Assertion & Reason', 1, 'Application', 'A: In t = (1, [2, 3]), t[1].append(4) succeeds. R: It changes the referenced list, not which objects the tuple contains.', '(a) Both true, and R explains A. Tuple immutability does not make nested lists immutable.')
add('Collections', 'Output-Based', 2, 'Application', 'Trace aliasing and a shallow copy.', 'b aliases a. c is a new list. Removing an item from c does not change a.', 'a = [2, 4]\nb = a\nc = a[:]\nb.append(6)\nc.pop(0)\nprint(a, b, c)', '[2, 4, 6] [2, 4, 6] [4]\n')
add('Collections', 'Error Identification', 2, 'Application', 'L = [3, 1, 2]; L = L.sort(); print(L[0]) fails. Explain and correct it.', 'sort() sorts in place and returns None. Use L.sort(); print(L[0]), or L = sorted(L); print(L[0]). Both print 1.')
add('Collections', 'Programming', 3, 'Application', 'Write first_index(values, target) using linear search; return the first index or -1 if absent. Support lists and tuples.', 'Award 1 mark for traversal, 1 for returning the first matching index, 1 for the absent case after the loop.', 'def first_index(values, target):\n    for i in range(len(values)):\n        if values[i] == target:\n            return i\n    return -1\n\nprint(first_index((4, 7, 4), 4), first_index([], 4))', '0 -1\n', checks='assert first_index([3, 5, 7], 7) == 2\nassert first_index([3], 4) == -1')

add('Modules and functions', 'MCQ', 1, 'Application', 'Which value cannot be produced by random.randrange(2, 9, 2)? (a) 2 (b) 6 (c) 8 (d) 9', '(d). The possible values are 2, 4, 6 and 8. The stop bound is excluded.')
add('Modules and functions', 'Fill in the Blanks', 1, 'Foundation', 'A normal function that reaches its end without executing return returns ____.', 'None. Printing a value is not the same as returning it.')
add('Modules and functions', 'True / False', 1, 'Application', 'Assigning a new list to a parameter necessarily rebinds the caller\'s variable.', 'False. Parameter assignment rebinds a local name. In-place operations on the shared list are visible to the caller.')
add('Modules and functions', 'Assertion & Reason', 1, 'Application', 'A: def scale(x, factor=2): can be called as scale(5). R: The default supplies factor when no argument is provided for that parameter.', '(a) Both true, and R explains A.')
add('Modules and functions', 'Output-Based', 3, 'Analysis', 'Predict the three output lines and explain which assignment changes a global name.', 'The global statement affects total. values.append changes the shared list; values = [99] only rebinds the parameter.', 'total = 10\ndef change(values, step=2):\n    global total\n    total += step\n    values.append(total)\n    values = [99]\n    return len(values)\n\nitems = [1]\nprint(change(items))\nprint(items)\nprint(total)', '1\n[1, 12]\n12\n')
add('Modules and functions', 'Error Identification', 2, 'Application', 'x = 5\ndef increase():\n    x = x + 1\nincrease()\nCorrect the function if it is intended to update the global x.', 'UnboundLocalError: assignment makes x local and the right-hand side reads it before binding. Add global x as the first statement in increase(). The final global x is 6.')
add('Modules and functions', 'Programming', 3, 'Application', 'Write summary(values) returning the minimum, maximum and mean of a non-empty numeric list as one tuple.', 'Award 1 mark each for extrema, mean and tuple return. This question assumes non-empty input.', 'def summary(values):\n    return min(values), max(values), sum(values) / len(values)\n\nprint(summary([10, 20, 30]))', '(10, 30, 20.0)\n', checks='assert summary([-2]) == (-2, -2, -2.0)')

add('Exceptions', 'MCQ', 1, 'Application', 'Which exception does int("3.5") raise? (a) TypeError (b) ValueError (c) IndexError (d) None', '(b). The string is not an integer literal. int(3.5), with a float argument, succeeds and gives 3.')
add('Exceptions', 'Fill in the Blanks', 1, 'Foundation', 'Cleanup code that must run when control leaves a try statement normally or through an exception belongs in ____.', 'finally. This refers to normal Python control flow, not forced process termination.')
add('Exceptions', 'True / False', 1, 'Application', 'After a matching except handler runs, Python resumes at the failed statement inside try.', 'False. It runs any finally block, then continues after the try statement if the handler completed normally.')
add('Exceptions', 'Assertion & Reason', 1, 'Application', 'A: except ValueError does not handle 4 / 0. R: Integer division by zero raises ZeroDivisionError.', '(a) Both true, and R explains A. A handler must match the exception type or one of its base classes.')
add('Exceptions', 'Output-Based', 2, 'Application', 'Predict the output.', 'ValueError is caught; the following statement in try is skipped. finally then runs.', 'try:\n    print("start")\n    n = int("seven")\n    print("converted")\nexcept ValueError:\n    print("invalid")\nfinally:\n    print("done")', 'start\ninvalid\ndone\n')
add('Exceptions', 'Error Identification', 2, 'Application', 'try:\n    print([10, 20][2])\nexcept KeyError:\n    print("Missing")\nWhy is the error not handled? Correct it.', 'IndexError is raised for an out-of-range list index. Replace KeyError with IndexError. The corrected program prints Missing.')
add('Exceptions', 'Programming', 3, 'Application', 'Write quotient(a, b) returning a/b, or None when division by zero occurs. The inputs are numbers. Handle only the required exception.', 'Award 1 mark for try with division, 1 for the specific handler, 1 for return values. None signals failure and is not a numeric quotient.', 'def quotient(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None\n\nprint(quotient(9, 2), quotient(9, 0))', '4.5 None\n', checks='assert quotient(0, 2) == 0.0\nassert quotient(-6, 2) == -3.0')

add('Files', 'MCQ', 1, 'Application', 'Which mode supports reading and overwriting existing bytes without truncation and requires an existing file? (a) wb+ (b) ab+ (c) rb+ (d) rb', '(c). wb+ truncates; ab+ forces writes to the end; rb cannot write.')
add('Files', 'Fill in the Blanks', 1, 'Foundation', 'At EOF, text read() returns ____, text readlines() returns ____, and pickle.load() on a valid exhausted stream raises ____.', '""; []; EOFError. An empty line in a text file is normally "\\n", not EOF.')
add('Files', 'True / False', 1, 'Application', 'Changing a pickled string to a longer string can safely be done by seeking to the old record and dumping the new value over it.', 'False. The replacement can overlap the next record. Read, modify and rewrite the records.')
add('Files', 'Assertion & Reason', 1, 'Application', 'A: int(row[2]) may be needed before adding marks read by csv.reader. R: The default CSV reader returns each field as a string.', '(a) Both true, and R explains A. State whether the CSV has a header before writing the loop.')
add('Files', 'Output-Based', 2, 'Application', 'Predict output. The code creates its own file; repr displays newline characters explicitly.', 'read(2) consumes AB, then readline consumes the newline. The saved text position can be restored.', 'with open("trace.txt", "w", encoding="utf-8", newline="") as f:\n    f.write("AB\\nCDE\\n")\nwith open("trace.txt", encoding="utf-8") as f:\n    print(repr(f.read(2)))\n    position = f.tell()\n    print(repr(f.readline()))\n    f.seek(position)\n    print(repr(f.read()))', "'AB'\n'\\n'\n'\\nCDE\\n'\n")
add('Files', 'Error Identification', 2, 'Application', 'A headerless CSV contains Asha,90 and Ravi,80 on separate lines. The code total = 0; total += row[1] inside the reader loop fails. Correct it.', 'row[1] is str, so int + str raises TypeError. Use total += int(row[1]); the total is 170. Blank/malformed rows are excluded by the stated input format.')
add('Files', 'Programming', 5, 'Analysis', 'An existing trusted file records.dat contains separately pickled lists [roll, name, marks]. Write update(roll, marks) to update matching rolls, preserve all other records, and return the count changed. Do not rely on equal serialized record lengths.', 'Marking guide: read all records (1), matching and modification (1), preserve others (1), rewrite records correctly (1), count and return (1). Empty/no-match files return 0. The sample fixture contains [1, "Asha", 80] and [2, "Ravi", 60].', 'import pickle\n\ndef update(roll, marks):\n    records = []\n    changed = 0\n    with open("records.dat", "rb") as f:\n        try:\n            while True:\n                record = pickle.load(f)\n                if record[0] == roll:\n                    record[2] = marks\n                    changed += 1\n                records.append(record)\n        except EOFError:\n            pass\n    if changed:\n        with open("records.dat", "wb") as f:\n            for record in records:\n                pickle.dump(record, f)\n    return changed\n\nprint(update(2, 95))', '1\n', files={'records.dat': {'pickle': [[1, 'Asha', 80], [2, 'Ravi', 60]]}}, checks='with open("records.dat", "rb") as f:\n    assert pickle.load(f) == [1, "Asha", 80]\n    assert pickle.load(f) == [2, "Ravi", 95]\nassert update(99, 80) == 0\nassert update(2, 100000) == 1\nwith open("records.dat", "rb") as f:\n    assert pickle.load(f) == [1, "Asha", 80]\n    assert pickle.load(f) == [2, "Ravi", 100000]')

add('Stacks', 'MCQ', 1, 'Foundation', 'For a list stack whose top is its last element, which removes and returns the top? (a) S.pop(0) (b) S.pop() (c) S.remove() (d) S.append()', '(b). pop(0) removes the bottom under this convention.')
add('Stacks', 'Fill in the Blanks', 1, 'Foundation', 'Attempting to pop an empty stack is called ____.', 'Underflow. The raw Python list pop() raises IndexError; a stack function can check and report it first.')
add('Stacks', 'True / False', 1, 'Application', 'A Python list stack always has a fixed capacity called MAX.', 'False. A list resizes dynamically, subject to memory limits. A MAX capacity exists only when explicitly imposed by the program.')
add('Stacks', 'Assertion & Reason', 1, 'Application', 'A: After pushing A, B, C on an empty stack, the first pop returns C. R: Stack removal follows LIFO.', '(a) Both true, and R explains A.')
add('Stacks', 'Output-Based', 2, 'Application', 'Predict the output.', 'Pop removes 7; after pushing 9, top is 9. The next pop changes S before print displays it.', 'S = []\nfor n in [3, 5, 7]:\n    S.append(n)\nx = S.pop()\nS.append(x + 2)\nprint(S[-1], len(S))\nprint(S.pop(), S)', '9 3\n9 [3, 5]\n')
add('Stacks', 'Error Identification', 2, 'Application', 'A stack display function calls pop() repeatedly until S is empty. The requirement says display must not change S. Correct the logic.', 'Traverse indices from len(S)-1 down to 0 and print S[i]. Do not pop. Award 1 mark for identifying destructive removal and 1 for reverse traversal.')
add('Stacks', 'Programming', 3, 'Application', 'Records are [name, marks]. Write push_merit(records, S) to push names with marks strictly above 75, and pop_all(S) to display and remove them, then print Stack Empty.', 'Award 1 mark for the strict filter, 1 for append, 1 for LIFO removal and empty message. Marks exactly 75 are excluded.', 'def push_merit(records, S):\n    for name, marks in records:\n        if marks > 75:\n            S.append(name)\n\ndef pop_all(S):\n    while S:\n        print(S.pop())\n    print("Stack Empty")\n\nS = []\npush_merit([["Asha", 75], ["Ravi", 80], ["Mina", 91]], S)\npop_all(S)', 'Mina\nRavi\nStack Empty\n', checks='assert S == []\npush_merit([], S)\nassert S == []\npush_merit([["X", 75]], S)\nassert S == []')

# Vary assertion/reason outcomes so the key cannot be guessed from position.
for number, prompt, answer in (
    (11, 'A: s.upper() changes s in place. R: Python strings are immutable.',
     '(d) A is false; R is true. upper() returns a string; assign the result if needed.'),
    (25, 'A: def scale(x, factor=2): can be called as scale(5). R: Every Python function must have a default parameter.',
     '(c) A is true; R is false. Only factor has a default here. Functions can have no default parameters.'),
    (32, 'A: except ValueError does not handle 4 / 0. R: int("12") returns the integer 12.',
     '(b) Both are true, but R does not explain A. Division by zero raises ZeroDivisionError, which does not match ValueError.'),
    (46, 'A: After pushing A, B, C on an empty stack, the first pop returns A. R: Stack removal follows LIFO.',
     '(d) A is false; R is true. C was pushed last and is removed first.'),
):
    QUESTIONS[number - 1].update(prompt=prompt, answer=answer)

def escape(s): return html.escape(str(s))

def render_questions():
    parts=[]
    topic=None
    for q in QUESTIONS:
        if q['topic'] != topic:
            topic=q['topic']; parts.append('<h2>'+escape(topic)+'</h2>')
        parts.append('<article class="review-question" id="'+q['id']+'"><p class="review-meta">'+escape(q['kind'])+' · '+str(q['marks'])+' mark(s) · '+escape(q['level'])+'</p><h3>'+escape(q['prompt']).replace('\n','<br>')+'</h3>')
        # Programs are solutions; output questions show source before reveal.
        code='<pre><code class="language-python">'+escape(q['code'])+'</code></pre>' if q['code'] else ''
        if q['kind']=='Output-Based':parts.append(code)
        parts.append('<details><summary>Show solution and marking guidance</summary><p>'+escape(q['answer'])+'</p>')
        if q['kind']=='Programming':parts.append(code)
        if q['output'] is not None:parts.append('<p>Output (final newline included):</p><pre><code>'+escape(q['output'])+'</code></pre>')
        parts.append('</details></article>')
    return '\n'.join(parts)

if __name__=='__main__':
    template=(ROOT/'assets/board-revision-template.html').read_text(encoding='utf-8')
    target=ROOT/'sources/html/board_revision.html' if (ROOT/'sources/html/board_revision.html').exists() else ROOT/'board_revision.html'
    target.write_text(template.replace('<!-- QUESTIONS -->',render_questions()),encoding='utf-8')
    (ROOT/'assets/board-review-cases.json').write_text(json.dumps(QUESTIONS,ensure_ascii=False,indent=2),encoding='utf-8')
    print('Built',len(QUESTIONS),'original questions')
