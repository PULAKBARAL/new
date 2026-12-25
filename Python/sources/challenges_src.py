"""Challenges for Python Lab and SQL Lab. Expected results are produced by running the solutions
(tools/build_challenges.py), so edit only the task, the calls and the solution."""
P = []  # id, title, topic, level, mode, task, calls, solution
# A call is a text, or a dict: call, files (written before the call: a text, or a list of records for a .dat file),
# mode (print or return, when it is not the mode of the challenge),
# note (shown when the test fails) and label (shown in place of the call, for a look into the file afterwards).
# records(name) and rows(name) give what is in a .dat or .csv file.


def p(i, title, topic, level, mode, task, calls, solution, start=None):
    P.append(dict(id='py-' + i, title=title, topic=topic, level=level, mode=mode, task=task, calls=calls, solution=solution.strip('\n'), start=start))


p('even', 'Even or odd', 'Functions', 'Easy', 'return', 'Write a function <code>Parity(n)</code> that <strong>returns</strong> <code>"Even"</code> or <code>"Odd"</code>.', ['Parity(8)', 'Parity(7)', 'Parity(0)'], '''
def Parity(n):
    if n % 2 == 0:
        return "Even"
    else:
        return "Odd"
''')
p('simple', 'Simple interest with a default rate', 'Default parameters', 'Easy', 'return', 'Write a function <code>Interest(p, t, r=5)</code> that <strong>returns</strong> the simple interest p × r × t / 100.', ['Interest(1000, 2)', 'Interest(1000, 2, 10)', 'Interest(0, 3)'], '''
def Interest(p, t, r=5):
    return p * r * t / 100
''')
p('minmax', 'Smallest and largest together', 'Returning values', 'Easy', 'return', 'Write a function <code>Ends(L)</code> that <strong>returns</strong> the smallest and the largest number of a list, in that order, as one tuple.', ['Ends([4, 9, 2, 7])', 'Ends([5])', 'Ends([-3, -8])'], '''
def Ends(L):
    return min(L), max(L)
''')
p('digits', 'Sum of digits', 'Loops', 'Easy', 'return', 'Write a function <code>DigitSum(n)</code> that <strong>returns</strong> the sum of the digits of a positive integer.', ['DigitSum(275)', 'DigitSum(9)', 'DigitSum(1000)'], '''
def DigitSum(n):
    total = 0
    while n > 0:
        total = total + n % 10
        n = n // 10
    return total
''')
p('vowels', 'Count the vowels', 'Strings', 'Easy', 'return', 'Write a function <code>CountVowels(s)</code> that <strong>returns</strong> the number of vowels in a string. Capital vowels count too.', ['CountVowels("Education")', 'CountVowels("sky")', 'CountVowels("AEIOU aeiou")'], '''
def CountVowels(s):
    count = 0
    for ch in s:
        if ch.lower() in "aeiou":
            count = count + 1
    return count
''')
p('palin', 'Palindrome', 'Strings', 'Easy', 'return', 'Write a function <code>IsPalindrome(word)</code> that <strong>returns</strong> <code>True</code> if the word reads the same backwards, ignoring capitals, and <code>False</code> otherwise.', ['IsPalindrome("Madam")', 'IsPalindrome("Python")', 'IsPalindrome("a")'], '''
def IsPalindrome(word):
    word = word.lower()
    return word == word[::-1]
''')
p('short', 'Show the long words', 'Lists', 'Easy', 'print', 'Write a function <code>LongWords(L)</code> that <strong>displays</strong> every word with more than 5 letters, each on a new line.', ['LongWords(["mango", "banana", "fig", "coconut"])', 'LongWords(["papaya"])'], '''
def LongWords(L):
    for word in L:
        if len(word) > 5:
            print(word)
''')
p('squares', 'Squares of the odd numbers', 'Lists', 'Easy', 'return', 'Write a function <code>OddSquares(L)</code> that <strong>returns</strong> a new list with the squares of the odd numbers.', ['OddSquares([1, 2, 3, 4, 5])', 'OddSquares([2, 4])', 'OddSquares([])'], '''
def OddSquares(L):
    result = []
    for n in L:
        if n % 2 == 1:
            result.append(n * n)
    return result
''')
p('prime', 'Prime number', 'Loops', 'Medium', 'return', 'Write a function <code>IsPrime(n)</code> that <strong>returns</strong> <code>True</code> for a prime number and <code>False</code> otherwise. 1 is not a prime number.', ['IsPrime(7)', 'IsPrime(1)', 'IsPrime(2)', 'IsPrime(4)', 'IsPrime(49)'], '''
def IsPrime(n):
    if n < 2:
        return False
    for i in range(2, n):
        if n % i == 0:
            return False
    return True
''')
p('change', 'Change the letters', 'Strings', 'Medium', 'return', 'Write a function <code>Encode(s)</code> that <strong>returns</strong> a new string: capital letters become small, small letters become capital, digits become <code>*</code>, and all other characters stay as they are.', ['Encode("CBSE 2027")', 'Encode("ab-CD-12")', 'Encode("")'], '''
def Encode(s):
    result = ""
    for ch in s:
        if ch.isupper():
            result = result + ch.lower()
        elif ch.islower():
            result = result + ch.upper()
        elif ch.isdigit():
            result = result + "*"
        else:
            result = result + ch
    return result
''')
p('second', 'Second largest', 'Lists', 'Medium', 'return', 'Write a function <code>SecondLargest(L)</code> that <strong>returns</strong> the second largest <em>different</em> number in a list. The list has at least two different numbers.', ['SecondLargest([4, 9, 2, 9, 7])', 'SecondLargest([1, 2])', 'SecondLargest([-5, -1, -3])'], '''
def SecondLargest(L):
    big = max(L)
    rest = []
    for n in L:
        if n != big:
            rest.append(n)
    return max(rest)
''')
p('swap', 'Exchange neighbours', 'Lists', 'Medium', 'return', 'Write a function <code>SwapPairs(L)</code> that exchanges each pair of neighbouring elements and <strong>returns</strong> the list. If the number of elements is odd, the last one stays in its place.', ['SwapPairs([1, 2, 3, 4])', 'SwapPairs([1, 2, 3])', 'SwapPairs([7])'], '''
def SwapPairs(L):
    for i in range(0, len(L) - 1, 2):
        L[i], L[i + 1] = L[i + 1], L[i]
    return L
''')
p('shift', 'Shift the zeros', 'Lists', 'Medium', 'return', 'Write a function <code>ZerosLast(L)</code> that <strong>returns</strong> a list with all zeros moved to the end. The other numbers keep their order.', ['ZerosLast([0, 5, 0, 3, 8])', 'ZerosLast([0, 0])', 'ZerosLast([1, 2])'], '''
def ZerosLast(L):
    result = []
    for n in L:
        if n != 0:
            result.append(n)
    zeros = len(L) - len(result)
    return result + [0] * zeros
''')
p('pairs', 'Rising pairs', 'Tuples', 'Medium', 'return', 'Write a function <code>CountRising(T)</code> that receives a nested tuple of number pairs and <strong>returns</strong> how many pairs have the second number greater than the first.', ['CountRising(((1, 5), (4, 2), (3, 3), (0, 9)))', 'CountRising(())'], '''
def CountRising(T):
    count = 0
    for a, b in T:
        if b > a:
            count = count + 1
    return count
''')
p('freq', 'Letter count', 'Dictionaries', 'Medium', 'return', 'Write a function <code>Frequency(s)</code> that <strong>returns</strong> a dictionary with each character of the string as a key and the number of times it occurs as the value.', ['Frequency("noon")', 'Frequency("a b a")', 'Frequency("")'], '''
def Frequency(s):
    d = {}
    for ch in s:
        if ch in d:
            d[ch] = d[ch] + 1
        else:
            d[ch] = 1
    return d
''')
p('topper', 'Names of the toppers', 'Dictionaries', 'Medium', 'return', 'The dictionary <code>D</code> has names as keys and marks as values. Write a function <code>Toppers(D)</code> that <strong>returns</strong> a list of the names having the highest marks.', ['Toppers({"Asha": 91, "Ravi": 78, "Meera": 91})', 'Toppers({"Dev": 40})'], '''
def Toppers(D):
    high = max(D.values())
    names = []
    for name in D:
        if D[name] == high:
            names.append(name)
    return names
''')
p('safe', 'Safe division', 'Exception handling', 'Easy', 'print', 'Write a function <code>Divide(a, b)</code> that <strong>displays</strong> a / b. If b is 0, it displays <code>Cannot divide by zero</code>. In both cases it finally displays <code>Done</code>.', ['Divide(9, 2)', 'Divide(5, 0)'], '''
def Divide(a, b):
    try:
        print(a / b)
    except ZeroDivisionError:
        print("Cannot divide by zero")
    finally:
        print("Done")
''')
p('number', 'Add only the valid numbers', 'Exception handling', 'Medium', 'return', 'The list <code>L</code> contains strings. Write a function <code>AddValid(L)</code> that <strong>returns</strong> the sum of the strings that can be changed to integers. Use <code>try</code> and <code>except</code> to skip the others.', ['AddValid(["12", "abc", "8", "4.5"])', 'AddValid([])', 'AddValid(["-3", "7", ""])'], '''
def AddValid(L):
    total = 0
    for item in L:
        try:
            total = total + int(item)
        except ValueError:
            pass
    return total
''')
p('lines', 'Count the lines', 'Text files', 'Easy', 'return', 'Write a function <code>CountLines(fname)</code> that <strong>returns</strong> the number of lines in a text file.', ['CountLines("POEM.TXT")', 'CountLines("STORY.TXT")', {'call': 'CountLines("TEST.TXT")', 'files': {'TEST.TXT': 'Tea\n\nMilk\n'}, 'note': 'TEST.TXT has three lines: Tea, an empty line and Milk.'}], '''
def CountLines(fname):
    f = open(fname, "r")
    lines = f.readlines()
    f.close()
    return len(lines)
''')
p('word', 'Count a word', 'Text files', 'Medium', 'return', 'Write a function <code>CountWord(fname, word)</code> that <strong>returns</strong> how many times the word occurs in a text file. Match the word exactly, with the same capital letters.', ['CountWord("NEWS.TXT", "India")', 'CountWord("POEM.TXT", "miles")', 'CountWord("POEM.TXT", "river")', {'call': 'CountWord("TEST.TXT", "India")', 'files': {'TEST.TXT': 'India or Indian ? India !\nindia and India\n'}, 'note': 'TEST.TXT has the lines “India or Indian ? India !” and “india and India”. The words Indian and india are other words.'}], '''
def CountWord(fname, word):
    f = open(fname, "r")
    words = f.read().split()
    f.close()
    count = 0
    for w in words:
        if w == word:
            count = count + 1
    return count
''')
p('begin', 'Lines beginning with A', 'Text files', 'Medium', 'print', 'Write a function <code>ShowA()</code> that <strong>displays</strong> the lines of <code>STORY.TXT</code> that begin with the letter <code>A</code>.', ['ShowA()', {'call': 'ShowA()', 'files': {'STORY.TXT': 'All is well.\nThis is Asha.\n\nAt last\n'}, 'note': 'Here STORY.TXT has the lines “All is well.”, “This is Asha.”, an empty line and “At last”.'}], '''
def ShowA():
    f = open("STORY.TXT", "r")
    for line in f:
        if line[0] == "A":
            print(line.strip())
    f.close()
''')
p('year', 'Lines with a number', 'Text files', 'Medium', 'print', 'Write a function <code>ShowNumbers()</code> that <strong>displays</strong> every word of <code>NEWS.TXT</code> that is made only of digits, each on a new line.', ['ShowNumbers()', {'call': 'ShowNumbers()', 'files': {'NEWS.TXT': 'Room B12 has 40 seats\n7 of them are new\n'}, 'note': 'Here NEWS.TXT has the lines “Room B12 has 40 seats” and “7 of them are new”.'}], '''
def ShowNumbers():
    f = open("NEWS.TXT", "r")
    for word in f.read().split():
        if word.isdigit():
            print(word)
    f.close()
''')
p('bsearch', 'Search a binary file', 'Binary files', 'Medium', 'return', 'Each record of <code>STUDENT.DAT</code> is a list [RollNo, Name, Marks]. Write a function <code>FindName(roll)</code> that <strong>returns</strong> the name of the student, or <code>"Not found"</code>.', ['FindName(3)', 'FindName(99)', 'FindName(5)'], '''
import pickle

def FindName(roll):
    f = open("STUDENT.DAT", "rb")
    name = "Not found"
    try:
        while True:
            rec = pickle.load(f)
            if rec[0] == roll:
                name = rec[1]
    except EOFError:
        f.close()
    return name
''', 'import pickle\n\n')
p('bupdate', 'Update a binary file', 'Binary files', 'Hard', 'return', 'Write a function <code>AddGrace(limit, grace)</code> that adds <code>grace</code> to the marks of every student in <code>STUDENT.DAT</code> (each record is a list [RollNo, Name, Marks]) with marks below <code>limit</code>. It <strong>returns</strong> the number of records changed. The file must contain the new marks.', ['AddGrace(70, 5)', {'call': 'records("STUDENT.DAT")', 'label': 'The records in STUDENT.DAT after AddGrace(70, 5)', 'note': 'All records must be in the file, the changed and the unchanged ones.'}, 'AddGrace(70, 5)', 'AddGrace(10, 5)'], '''
import pickle

def AddGrace(limit, grace):
    records = []
    f = open("STUDENT.DAT", "rb")
    try:
        while True:
            records.append(pickle.load(f))
    except EOFError:
        f.close()
    count = 0
    f = open("STUDENT.DAT", "wb")
    for rec in records:
        if rec[2] < limit:
            rec[2] = rec[2] + grace
            count = count + 1
        pickle.dump(rec, f)
    f.close()
    return count
''', 'import pickle\n\n')
p('csvsum', 'Total from a CSV file', 'CSV files', 'Medium', 'return', '<code>EMP.CSV</code> has the headings EmpID, Name, Dept and Salary. Write a function <code>DeptTotal(dept)</code> that <strong>returns</strong> the total salary of one department as an integer.', ['DeptTotal("Sales")', 'DeptTotal("HR")', 'DeptTotal("Legal")'], '''
import csv

def DeptTotal(dept):
    total = 0
    f = open("EMP.CSV", "r", newline="")
    r = csv.reader(f)
    next(r)
    for row in r:
        if row[2] == dept:
            total = total + int(row[3])
    f.close()
    return total
''', 'import csv\n\n')
p('csvadd', 'Add a CSV record', 'CSV files', 'Medium', 'return', 'Write a function <code>AddStudent(roll, name, marks)</code> that adds one row to <code>STUDENT.CSV</code> and then <strong>returns</strong> the number of rows in the file, including the heading row.', ['AddStudent(6, "Tara", 67)', 'AddStudent(7, "Imran", 54)', {'call': 'rows("STUDENT.CSV")', 'label': 'The rows in STUDENT.CSV afterwards', 'note': 'Every row needs the roll number, the name and the marks.'}], '''
import csv

def AddStudent(roll, name, marks):
    f = open("STUDENT.CSV", "a", newline="")
    w = csv.writer(f)
    w.writerow([roll, name, marks])
    f.close()
    f = open("STUDENT.CSV", "r", newline="")
    rows = list(csv.reader(f))
    f.close()
    return len(rows)
''', 'import csv\n\n')
p('push', 'Push selected names', 'Stack', 'Easy', 'return', 'The dictionary <code>Stock</code> has items as keys and quantities as values. Write a function <code>PushLow(Stock)</code> that pushes the items with quantity below 20 on a stack and <strong>returns</strong> the stack (a list).', ['PushLow({"Pen": 45, "Glue": 12, "Chalk": 8})', 'PushLow({"Pen": 20})'], '''
def PushLow(Stock):
    S = []
    for item in Stock:
        if Stock[item] < 20:
            S.append(item)
    return S
''')
p('pop', 'Pop and display', 'Stack', 'Medium', 'print', 'Write a function <code>PopAll(S)</code> that pops the elements of a stack one by one and <strong>displays</strong> each on a new line. At the end it displays <code>Stack Empty</code>.', ['PopAll([10, 20, 30])', 'PopAll([])', {'call': '(lambda S: (PopAll(S), len(S))[1])([4, 5, 6])', 'mode': 'return', 'label': 'The number of elements left in S after PopAll(S)', 'note': 'Use pop(), so that the stack is empty at the end.'}], '''
def PopAll(S):
    while len(S) > 0:
        print(S.pop())
    print("Stack Empty")
''')
p('bracket', 'Reverse with a stack', 'Stack', 'Medium', 'return', 'Write a function <code>ReverseWords(s)</code> that <strong>returns</strong> one string with the words of a sentence in reverse order. Push the words on a stack and pop them.', [{'call': x, 'mode': 'words', 'note': 'Join the words with one space between them.'} for x in ('ReverseWords("I like Python")', 'ReverseWords("stack")')], '''
def ReverseWords(s):
    S = []
    for word in s.split():
        S.append(word)
    result = []
    while S != []:
        result.append(S.pop())
    return " ".join(result)
''')
p('mean', 'Average of nested marks', 'Lists', 'Hard', 'return', 'Each element of <code>L</code> is a list such as <code>["Asha", 80, 90]</code>: a name and one or more marks. Write a function <code>Averages(L)</code> that <strong>returns</strong> a dictionary of name and average marks, rounded to 1 decimal place.', ['Averages([["Asha", 80, 91], ["Ravi", 70, 75, 81]])', 'Averages([])'], '''
def Averages(L):
    d = {}
    for rec in L:
        marks = rec[1:]
        d[rec[0]] = round(sum(marks) / len(marks), 1)
    return d
''')

S = []


def s(i, title, topic, level, task, solution, check=None):
    S.append(dict(id='sql-' + i, title=title, topic=topic, level=level, task=task, solution=solution, check=check))


s('all', 'All students', 'SELECT', 'Easy', 'Display all details of all students.', 'SELECT * FROM STUDENT;')
s('cols', 'Two columns', 'SELECT', 'Easy', 'Display the name and city of every student.', 'SELECT Name, City FROM STUDENT;')
s('where', 'Students of Kolkata', 'WHERE', 'Easy', 'Display the names of the students who live in Kolkata.', "SELECT Name FROM STUDENT WHERE City = 'Kolkata';")
s('and', 'Two conditions', 'WHERE', 'Easy', 'Display the name and marks of the Science students with marks above 70.', "SELECT Name, Marks FROM STUDENT WHERE Stream = 'Science' AND Marks > 70;")
s('distinct', 'Different cities', 'DISTINCT', 'Easy', 'Display the names of the cities of the students, each city only once.', 'SELECT DISTINCT City FROM STUDENT;')
s('between', 'Marks in a range', 'BETWEEN', 'Easy', 'Display the name and marks of the students with marks from 60 to 80, both included.', 'SELECT Name, Marks FROM STUDENT WHERE Marks BETWEEN 60 AND 80;')
s('in', 'Two cities', 'IN', 'Easy', 'Display the names of the students of Howrah and Durgapur.', "SELECT Name FROM STUDENT WHERE City IN ('Howrah', 'Durgapur');")
s('like1', 'Names beginning with A', 'LIKE', 'Easy', 'Display the names of the students that begin with A.', "SELECT Name FROM STUDENT WHERE Name LIKE 'A%';")
s('like2', 'Third letter', 'LIKE', 'Medium', 'Display the names of the students whose third letter is <code>e</code>.', "SELECT Name FROM STUDENT WHERE Name LIKE '__e%';")
s('null', 'Marks not entered', 'NULL', 'Easy', 'Display the roll number and name of the students whose marks have not been entered.', 'SELECT RollNo, Name FROM STUDENT WHERE Marks IS NULL;')
s('notnull', 'Employees with commission', 'NULL', 'Easy', 'Display the names of the employees who receive a commission (<code>Comm</code>).', 'SELECT EName FROM EMPLOYEE WHERE Comm IS NOT NULL;')
s('order', 'Rank list', 'ORDER BY', 'Easy', 'Display the name and marks of the students who have marks, from the highest marks to the lowest.', 'SELECT Name, Marks FROM STUDENT WHERE Marks IS NOT NULL ORDER BY Marks DESC;')
s('order2', 'Sort on two columns', 'ORDER BY', 'Medium', 'Display the class and name of all students in ascending order of class. Within a class, arrange the names in descending order.', 'SELECT Class, Name FROM STUDENT ORDER BY Class, Name DESC;')
s('alias', 'Yearly salary', 'Column alias', 'Medium', 'Display the employee name and the salary for 12 months. Name the second column <code>Yearly</code>.', 'SELECT EName, Salary * 12 AS Yearly FROM EMPLOYEE;')
s('count', 'Count the students', 'Aggregate functions', 'Easy', 'Display the number of students of class 12A.', "SELECT COUNT(*) FROM STUDENT WHERE Class = '12A';")
s('countcol', 'COUNT and NULL', 'Aggregate functions', 'Medium', 'Display, in one row, the number of students and the number of students whose marks have been entered.', 'SELECT COUNT(*), COUNT(Marks) FROM STUDENT;')
s('agg', 'Highest, lowest and average', 'Aggregate functions', 'Easy', 'Display the highest, the lowest and the average salary of the employees, in this order.', 'SELECT MAX(Salary), MIN(Salary), AVG(Salary) FROM EMPLOYEE;')
s('group', 'Students in each stream', 'GROUP BY', 'Medium', 'Display each stream and the number of students in it.', 'SELECT Stream, COUNT(*) FROM STUDENT GROUP BY Stream;')
s('groupmax', 'Best marks in each class', 'GROUP BY', 'Medium', 'Display each class and the highest marks in it.', 'SELECT Class, MAX(Marks) FROM STUDENT GROUP BY Class;')
s('having', 'Departments with more than one employee', 'HAVING', 'Medium', 'Display the department number and total salary of the departments that have more than one employee.', 'SELECT DeptNo, SUM(Salary) FROM EMPLOYEE GROUP BY DeptNo HAVING COUNT(*) > 1;')
s('join', 'Employee and department', 'Join', 'Medium', 'Display the name of each employee with the name of the department.', 'SELECT EName, DName FROM EMPLOYEE, DEPT WHERE EMPLOYEE.DeptNo = DEPT.DeptNo;')
s('natural', 'Natural join', 'Join', 'Medium', 'Display the item name and supplier name for every item. Use a natural join.', 'SELECT IName, SName FROM ITEM NATURAL JOIN SUPPLIER;')
s('joinwhere', 'Join with a condition', 'Join', 'Hard', 'Display the item name, price and supplier name for the items supplied from Mumbai.', "SELECT IName, Price, SName FROM ITEM, SUPPLIER WHERE ITEM.SCode = SUPPLIER.SCode AND City = 'Mumbai';")
s('cartesian', 'Cartesian product', 'Join', 'Easy', 'Display the Cartesian product of TEACHER and BATCH.', 'SELECT * FROM TEACHER, BATCH;')
s('insert', 'Add a student', 'INSERT', 'Easy', 'Add a student to the table STUDENT: roll number 9, name Tara, class 12A, stream Science, marks 71, city Pune.', "INSERT INTO STUDENT VALUES (9, 'Tara', '12A', 'Science', 71, 'Pune');", 'SELECT * FROM STUDENT;')
s('update', 'Grace marks', 'UPDATE', 'Medium', 'Increase the marks by 5 for the students of class 12C.', "UPDATE STUDENT SET Marks = Marks + 5 WHERE Class = '12C';", 'SELECT * FROM STUDENT;')
s('delete', 'Remove items', 'DELETE', 'Easy', 'Delete the items whose price is below 10.', 'DELETE FROM ITEM WHERE Price < 10;', 'SELECT * FROM ITEM;')
s('add', 'Add a column', 'ALTER TABLE', 'Medium', 'Add a column <code>Phone</code> of type <code>CHAR(10)</code> to the table SUPPLIER.', 'ALTER TABLE SUPPLIER ADD Phone CHAR(10);', 'DESCRIBE SUPPLIER;')
s('drop', 'Remove a column', 'ALTER TABLE', 'Medium', 'Remove the column <code>Comm</code> from the table EMPLOYEE.', 'ALTER TABLE EMPLOYEE DROP COLUMN Comm;', 'DESCRIBE EMPLOYEE;')
s('create', 'Create a table', 'CREATE TABLE', 'Medium', 'Create a table CLUB with the columns CID (integer, primary key), CName (<code>VARCHAR</code>, up to 20 characters, cannot be empty) and Fee (integer).', 'CREATE TABLE CLUB (CID INT PRIMARY KEY, CName VARCHAR(20) NOT NULL, Fee INT);', 'DESCRIBE CLUB;')


# ---- Many more values for every Python challenge. The builder runs the solution on them; the page shows only the first
# one that is wrong. So a program that is right only for the values on the page is not accepted. ----
import random as _r


def more():
    r = _r.Random(83); W = ['India', 'india', 'Indian', 'in', 'tea', 'sea', 'Tea', 'India', 'and', 'a', '7', 'A', 'river']; N = 30; out = {}
    ints = lambda n, a=-9, b=30: [r.randint(a, b) for _ in range(n)]; some = lambda f, n=N: [f() for _ in range(n)]
    text = lambda chars, n: ''.join(r.choice(chars) for _ in range(n)); names = ['Asha', 'Ravi', 'Meera', 'Dev', 'Tara', 'Om', 'Isha']
    call = lambda f, *a: f + '(' + ', '.join(map(repr, a)) + ')'
    out['even'] = [call('Parity', n) for n in range(-6, 25)]
    out['simple'] = some(lambda: call('Interest', r.randint(1, 5000), r.randint(1, 9), *([r.randint(1, 15)] if r.random() < .6 else [])))
    out['minmax'] = some(lambda: call('Ends', ints(r.randint(1, 7), -20, 20)))
    out['digits'] = some(lambda: call('DigitSum', r.randint(1, 10 ** r.randint(1, 7))))
    out['vowels'] = some(lambda: call('CountVowels', text('aeiouAEIOUbcdxyzBCDXYZ 0123', r.randint(0, 12))))
    def word():
        h = text('abcdeABCDE', r.randint(1, 4)); w = h + r.choice(['', r.choice('abcde')]) + h[::-1].swapcase()
        if r.random() < .5 and len(w) > 3: k = r.randint(1, len(w) // 2 - 1) if len(w) // 2 > 1 else 1; w = w[:k] + r.choice('xyz') + w[k + 1:]
        return w
    out['palin'] = [call('IsPalindrome', w) for w in ['Abca', 'abda', 'ab', 'Noon', 'level', 'abcxa']] + some(lambda: call('IsPalindrome', word()))
    out['short'] = some(lambda: call('LongWords', [text('abcdefgh', r.randint(1, 8)) for _ in range(r.randint(0, 5))]))
    out['squares'] = some(lambda: call('OddSquares', ints(r.randint(0, 7))))
    out['prime'] = [call('IsPrime', n) for n in list(range(1, 60)) + [91, 97, 121, 143, 169, 211, 221, 289, 323]]
    out['change'] = some(lambda: call('Encode', text('abcXYZ019 .-*!', r.randint(1, 12))))
    out['second'] = [call('SecondLargest', L) for L in ([9, 4, 2], [2, 4, 9], [9, 9, 1], [1, 9, 9], [0, -1])] + some(lambda: call('SecondLargest', ints(r.randint(1, 5)) + [40, r.choice([-30, 41])]))
    out['swap'] = some(lambda: call('SwapPairs', ints(r.randint(1, 8))))
    out['shift'] = some(lambda: call('ZerosLast', [r.choice([0, 0, -3, 5, 8, -1, 2]) for _ in range(r.randint(0, 8))]))
    out['pairs'] = some(lambda: call('CountRising', tuple((r.randint(-3, 4), r.randint(-3, 4)) for _ in range(r.randint(0, 6)))))
    out['freq'] = some(lambda: call('Frequency', text('aAbBn oN1', r.randint(1, 9))))
    out['topper'] = [call('Toppers', d) for d in ({'Ravi': 78, 'Asha': 91}, {'Asha': 91, 'Ravi': 78})] + some(lambda: call('Toppers', {n: r.choice([35, 60, 78, 91, 91]) for n in r.sample(names, r.randint(1, 6))}))
    out['safe'] = some(lambda: call('Divide', r.randint(-9, 20), r.choice([0, 1, 2, 3, 4, -2, 8])))
    out['number'] = some(lambda: call('AddValid', [r.choice(['12', '-3', 'abc', '4.5', '', '7', '100', 'x1', '0', '5 6']) for _ in range(r.randint(0, 6))]))
    doc = lambda f, n: '\n'.join(f() for _ in range(n)) + r.choice(['\n', ''])
    line = lambda: ' '.join(r.choice(W) for _ in range(r.randint(1, 6)))
    out['lines'] = some(lambda: {'call': 'CountLines("TEST.TXT")', 'files': {'TEST.TXT': doc(lambda: r.choice(['', line()]), r.randint(1, 6)) + 'end' + r.choice(['', '\n'])}}, 15)
    out['word'] = some(lambda: {'call': call('CountWord', 'TEST.TXT', r.choice(['India', 'tea', 'a', 'in'])), 'files': {'TEST.TXT': doc(line, r.randint(1, 5))}}, 15)
    first = ['An apple', '7 days', 'a dog', 'All', 'Books And A', 'the A', 'and so on', 'Asha', '', 'bat']
    out['begin'] = some(lambda: {'call': 'ShowA()', 'files': {'STORY.TXT': doc(lambda: r.choice(first), r.randint(1, 6)) + '\nAt the end' + r.choice(['', '\n'])}}, 15)
    out['year'] = some(lambda: {'call': 'ShowNumbers()', 'files': {'NEWS.TXT': doc(lambda: ' '.join(r.choice(['2027', 'B12', '7', 'goal', '14', 'x9', '0', 'India']) for _ in range(5)), r.randint(1, 4))}}, 15)
    recs = lambda: [[k, r.choice(names), r.randint(30, 99)] for k in r.sample(range(1, 30), r.randint(1, 6))]
    def find(): d = recs(); return {'call': call('FindName', r.choice([x[0] for x in d] + [77])), 'files': {'STUDENT.DAT': d}}
    out['bsearch'] = some(find, 15)
    out['bupdate'] = some(lambda: {'call': '(AddGrace(%d, %d), records("STUDENT.DAT"))' % (r.randint(35, 95), r.randint(1, 9)), 'files': {'STUDENT.DAT': recs()}}, 15)
    csvs = lambda head, rows: head + '\r\n' + ''.join(','.join(map(str, x)) + '\r\n' for x in rows)
    out['csvsum'] = some(lambda: {'call': call('DeptTotal', r.choice(['Sales', 'HR', 'IT'])), 'files': {'EMP.CSV': csvs('EmpID,Name,Dept,Salary', [['E%d' % k, r.choice(names), r.choice(['Sales', 'HR', 'IT', 'Sales2']), r.randint(20, 90) * 500] for k in range(r.randint(0, 6))])}}, 15)
    out['csvadd'] = some(lambda: {'call': '(%s, rows("STUDENT.CSV"))' % call('AddStudent', r.randint(20, 40), r.choice(names), r.randint(30, 99)), 'files': {'STUDENT.CSV': csvs('RollNo,Name,Marks', recs())}}, 15)
    out['push'] = some(lambda: call('PushLow', {n: r.choice([0, 5, 19, 20, 21, 45]) for n in r.sample(['Pen', 'Glue', 'Chalk', 'Ink', 'Clip', 'Tape'], r.randint(0, 6))}))
    out['pop'] = some(lambda: call('PopAll', ints(r.randint(0, 6))))
    out['bracket'] = some(lambda: {'call': call('ReverseWords', line()), 'mode': 'words'})
    out['mean'] = some(lambda: call('Averages', [[n] + ints(r.randint(1, 5), 30, 99) for n in r.sample(names, r.randint(0, 5))]))
    return out


for _c in P: _c['more'] = more()[_c['id'][3:]]
