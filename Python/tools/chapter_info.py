"""One-line descriptions and search words for each chapter.
The search box on the home page uses WORDS: add a word here when students look for a topic and cannot find it."""
ABOUT = {
 'computer-system': 'Hardware, software, memory and the operating system',
 'number-system-encoding-schemes-and-boolean-logic': 'Binary, octal, hexadecimal, ASCII, Unicode and logic gates',
 'introduction-to-problem-solving': 'Algorithms, flowcharts and pseudocode',
 'getting-started-with-python': 'Tokens, variables, data types, operators, input and output',
 'flow-of-control': 'if, for, while, break and continue',
 'strings': 'Indexing, slicing and string methods',
 'lists': 'Indexing, slicing, list methods and nested lists',
 'tuples': 'Creating, slicing and unpacking tuples',
 'dictionaries': 'Keys, values and dictionary methods',
 'introduction-to-python-modules': 'import, math, random and statistics',
 'societal-impact': 'Cyber safety, copyright, IT laws and e-waste',
 'functions': 'Parameters, return, default values and scope',
 'exceptions': 'try, except, finally and common errors',
 'text-files': 'open, read, write, with and file modes',
 'binary-files': 'pickle: dump, load, search and update records',
 'csv': 'csv reader and writer',
 'stack': 'Push, pop, overflow and underflow',
 'networks': 'Topologies, devices, protocols and case studies',
 'sql': 'Keys, SELECT, GROUP BY, joins and other commands',
 'python-mysql': 'connect, cursor, execute, fetch and commit',
 'board-pattern': 'Questions in the order of the CBSE sample paper'}
WORDS = {
 'computer-system': 'hardware software cpu alu memory ram rom cache register operating system compiler interpreter assembler device driver unit bit byte',
 'number-system-encoding-schemes-and-boolean-logic': 'binary octal hexadecimal decimal conversion ascii unicode isci utf boolean logic gate truth table and or not nand nor xor de morgan',
 'introduction-to-problem-solving': 'algorithm flowchart pseudocode decomposition problem solving steps',
 'getting-started-with-python': 'basics token keyword identifier literal variable data type operator expression input print comment type conversion precedence',
 'flow-of-control': 'loop loops for while if else elif condition conditional statement break continue range nested pattern iteration selection',
 'strings': 'string method str slicing index upper lower split join find replace strip isalpha isdigit palindrome vowel',
 'lists': 'list method append extend insert remove pop sort slicing nested linear search set',
 'tuples': 'tuple method packing unpacking immutable',
 'dictionaries': 'dictionary method dict key value items get update',
 'introduction-to-python-modules': 'module modules library import math random statistics randint mean median mode',
 'societal-impact': 'cyber crime phishing plagiarism copyright licence open source ewaste e-waste digital footprint privacy it act society hacking',
 'functions': 'function def return output parameter argument default positional keyword scope global local variable recursion call',
 'exceptions': 'exception error handling try except finally else raise zerodivisionerror valueerror nameerror typeerror indexerror keyerror',
 'text-files': 'file files text handling open close read readline readlines write writelines append with mode seek tell flush absolute relative path',
 'binary-files': 'binary file files handling pickle dump load dat eoferror update search record',
 'csv': 'csv comma separated reader writer writerow writerows excel file files handling',
 'stack': 'stack push pop peek lifo overflow underflow top data structure',
 'networks': 'network networking computer topology star bus tree ring switch hub router gateway modem repeater protocol tcp ip address http ftp smtp pop3 voip lan wan man pan bandwidth wifi internet web html xml url domain packet circuit switching',
 'sql': 'sql database dbms table primary key foreign candidate alternate select where group by having order by join natural equi cartesian aggregate count sum avg max min distinct like between null create insert update delete alter drop ddl dml query relation tuple degree cardinality',
 'python-mysql': 'mysql connector connection connect cursor execute fetchone fetchall fetchmany commit rowcount interface connectivity database',
 'board-pattern': 'sample paper board exam pattern sqp model paper previous year question paper'}
TOOL_WORDS = {'mock-test.html': 'mock paper papers test exam sample practice', 'my-revision.html': 'my revision wrong mistake mistakes progress backup', 'python-lab.html': 'python lab run code compiler editor online challenge',
 'sql-lab.html': 'sql lab run query mysql online challenge', 'quick-reference.html': 'quick reference summary cheat sheet formula revision short', 'practical.html': 'practical viva project report file lab', 'syllabus.html': 'syllabus checklist topics marks weightage'}
UNITS = {12: [('Unit 1: Programming', 40, ['functions', 'exceptions', 'text-files', 'binary-files', 'csv', 'stack']), ('Unit 2: Computer Networks', 10, ['networks']), ('Unit 3: Database', 20, ['sql', 'python-mysql']), ('Exam practice', 0, ['board-pattern'])],
 11: [('Unit 1: Computer Systems', 10, ['computer-system', 'number-system-encoding-schemes-and-boolean-logic']), ('Unit 2: Programming', 45, ['introduction-to-problem-solving', 'getting-started-with-python', 'flow-of-control', 'strings', 'lists', 'tuples', 'dictionaries', 'introduction-to-python-modules']), ('Unit 3: Society, Law and Ethics', 15, ['societal-impact']), ('Exam practice', 0, ['board-pattern'])]}
def unit_of(key, cls):
    return next((n, m) for n, m, keys in UNITS[cls] if key in keys)
