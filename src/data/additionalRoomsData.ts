import type { TrainingRoom } from './roomsData';

export const ADDITIONAL_TRAINING_ROOMS: TrainingRoom[] = [
  // =========================================================================
  // LINUX — Room 5: Processes
  // =========================================================================
  {
    id: 'room-lin-processes',
    slug: 'linux-processes',
    code: 'LNX-R05',
    pathId: 'linux',
    pathLabel: 'Linux Fundamentals',
    title: 'Processes',
    difficulty: 'Easy',
    estimatedMinutes: 20,
    completionBonusXp: 120,
    description:
      'Inspect running Linux processes using simulated tools, read process IDs (PIDs), distinguish user services from system daemons, and spot suspicious background jobs safely.',
    objectives: [
      'Explain what a Linux process and PID represent.',
      'Read simulated ps aux output to identify user, PID, CPU, and command.',
      'Spot unexpected background scripts running under restricted accounts.',
    ],
    tags: ['linux', 'processes', 'ps', 'pid'],
    tasks: [
      {
        id: 'task-lin-proc-1',
        title: 'Understanding Running Programs',
        summary: 'Every running application or background service on Linux is a process with a unique Process ID (PID).',
        theory: [
          'When you run a command in Linux, the kernel allocates memory and assigns it a unique integer called a PID (Process ID). The very first system process started at boot typically gets PID 1 (often systemd).',
          'Defenders inspect active processes regularly to spot unexpected programs, runaway CPU usage, or unauthorized listeners running under service accounts.',
        ],
        codeExample: {
          label: 'Sample ps aux Snapshot (simulated)',
          content: `USER       PID   %CPU  COMMAND
root         1    0.1  /sbin/init
www-data   412    0.4  nginx: worker process
analyst    884    0.0  sim-shell --safe
svc_demo   991    4.2  /tmp/.hidden_beacon.sh`,
        },
        keyTakeaway: 'Combining user, PID, and full command path helps defenders quickly separate normal services from suspicious scripts.',
        questions: [
          {
            id: 'q1',
            kind: 'choice',
            prompt: 'Which PID is typically assigned to the very first init/systemd process started at boot?',
            placeholder: 'Select PID',
            choices: ['0', '1', '100', '999'],
            acceptedAnswers: ['1'],
            hint: 'It is the lowest positive integer assigned when the system boots.',
            explanation: 'PID 1 is the ancestor process (such as systemd) that launches and supervises user-space services.',
            xp: 40,
          },
          {
            id: 'q2',
            kind: 'match',
            prompt: 'Match each Linux process term with its correct meaning.',
            placeholder: 'Match pairs',
            acceptedAnswers: ['all-matched'],
            matchPairs: [
              { left: 'PID', right: 'Unique numeric identifier for a running process' },
              { left: 'Daemon', right: 'Long-running background service such as sshd or nginx' },
              { left: 'ps aux', right: 'Command showing running processes for all users' },
            ],
            hint: 'PID = number ID, Daemon = background service, ps aux = process listing command.',
            explanation: 'Knowing these three terms makes reading live process snapshots fast and intuitive.',
            xp: 60,
          },
        ],
        xp: 50,
      },
      {
        id: 'task-lin-proc-2',
        title: 'Inspect Processes in the Simulated Shell',
        summary: 'Run ps aux in our safe browser terminal to inspect active lab services and catch the demo alert marker.',
        theory: [
          'Notice how legitimate software usually runs from standard locations like /usr/sbin or /usr/bin. A script running from /tmp under a generic service account deserves immediate attention.',
          'Use the safe simulated terminal below to run ps aux and inspect the suspicious process entry.',
        ],
        keyTakeaway: 'Always check both the executable path and the owning account when investigating unfamiliar processes.',
        labType: 'linux-terminal',
        labConfig: {
          missionHint: 'ps aux',
          scenarioTitle: 'Inspect simulated processes and check which script runs out of /tmp.',
        },
        questions: [
          {
            id: 'q1',
            kind: 'command',
            prompt: 'What command lists detailed running processes across all users in BSD format?',
            codeSnippet: 'analyst@arena-lab:~$ __________',
            placeholder: 'e.g. ps aux',
            acceptedAnswers: ['ps aux', 'ps -ef'],
            hint: 'Starts with "ps" followed by "aux".',
            explanation: 'ps aux displays processes for all users (a), with user-oriented columns (u), including those without a controlling terminal (x).',
            xp: 45,
          },
          {
            id: 'q2',
            kind: 'flag',
            prompt: 'Submit the flag printed beside the suspicious process inside the simulated ps aux output.',
            placeholder: 'CYBERARENA{...}',
            acceptedAnswers: ['CYBERARENA{spot_rogue_pid}'],
            hint: 'Run "ps aux" in the simulated terminal above and look at the last row.',
            explanation: 'Spotting unexpected executables running from writable folders like /tmp is a core blue-team triage skill.',
            xp: 75,
          },
        ],
        xp: 60,
      },
    ],
  },

  // =========================================================================
  // PYTHON — Room 3: Variables and Data Types
  // =========================================================================
  {
    id: 'room-py-vars',
    slug: 'variables-and-data-types',
    code: 'PYT-R03',
    pathId: 'python',
    pathLabel: 'Python for Cybersecurity',
    title: 'Variables and Data Types',
    difficulty: 'Beginner',
    estimatedMinutes: 18,
    completionBonusXp: 100,
    description:
      'Store IP addresses, port numbers, alert flags, and blocked host lists cleanly using Python variables, strings, integers, booleans, lists, and dictionaries.',
    objectives: [
      'Recognize core Python types: str, int, bool, list, and dict.',
      'Read security metadata stored inside Python dictionaries and lists.',
      'Predict the output of simple type and assignment expressions.',
    ],
    tags: ['python', 'variables', 'types', 'basics'],
    tasks: [
      {
        id: 'task-py-vars-1',
        title: 'Storing Security Data in Variables',
        summary: 'Variables give readable names to values like IP addresses, ports, and alert statuses.',
        theory: [
          'In Python, you create a variable simply by assigning a value with `=`. Python automatically infers its data type: text inside quotes becomes a string (`str`), whole numbers become integers (`int`), and `True`/`False` values become booleans (`bool`).',
          'For grouping values together, defenders rely on lists (`[...]`) for ordered collections like blocked IPs, and dictionaries (`{key: value}`) for structured records like JSON alerts.',
        ],
        codeExample: {
          label: 'alert_record.py',
          content: `source_ip = "198.51.100.42"    # str
port = 443                     # int
is_encrypted = True            # bool
allowed_ports = [22, 80, 443]  # list
event = {"user": "admin", "status": "FAIL"}  # dict`,
        },
        keyTakeaway: 'Choosing clear variable names and matching data types makes defensive automation scripts reliable and easy to audit.',
        questions: [
          {
            id: 'q1',
            kind: 'match',
            prompt: 'Match each Python value with its correct data type.',
            placeholder: 'Match pairs',
            acceptedAnswers: ['all-matched'],
            matchPairs: [
              { left: '"10.24.1.10"', right: 'String (str)' },
              { left: '443', right: 'Integer (int)' },
              { left: 'True', right: 'Boolean (bool)' },
              { left: '[22, 80, 443]', right: 'List (list)' },
            ],
            hint: 'Quotes = string, whole number = integer, True/False = boolean, square brackets = list.',
            explanation: 'Knowing Python types prevents common runtime bugs when parsing numbers versus text from log files.',
            xp: 60,
          },
          {
            id: 'q2',
            kind: 'code',
            prompt: 'Read the snippet below. What does print(event["status"]) output?',
            codeSnippet: `event = {"user": "analyst", "port": 22, "status": "BLOCKED"}\nprint(event["status"])`,
            placeholder: 'Exact output text',
            acceptedAnswers: ['BLOCKED', 'blocked'],
            hint: 'Look up the value paired with the key "status" in the event dictionary.',
            explanation: 'Dictionary lookups use square brackets and the exact key name to retrieve structured values.',
            xp: 50,
          },
        ],
        xp: 50,
      },
      {
        id: 'task-py-vars-2',
        title: 'Strings, Lengths, and Indexing',
        summary: 'Lists use zero-based indexing, meaning the first item sits at index 0.',
        theory: [
          'When iterating through firewall rules or allow-lists, remember that `allowed_ports[0]` returns the first item, not the second.',
          'The built-in `len()` function returns how many items are in a list or how many characters are in a string—great for quick sanity checks on password length or log counts.',
        ],
        keyTakeaway: 'Use len() to validate lengths and zero-based indexing ([0]) to access the first element of a list.',
        questions: [
          {
            id: 'q1',
            kind: 'code',
            prompt: 'What number will this Python code print?',
            codeSnippet: `blocked_ips = ["10.0.0.5", "10.0.0.9", "10.0.0.12"]\nprint(len(blocked_ips))`,
            placeholder: 'Enter integer',
            acceptedAnswers: ['3'],
            hint: 'Count the number of IP strings inside the list.',
            explanation: 'len(blocked_ips) returns 3 because there are three elements inside the list.',
            xp: 45,
          },
          {
            id: 'q2',
            kind: 'text',
            prompt: 'To access the very first element of a Python list named ports, you write ports[___].',
            placeholder: 'Enter index number',
            acceptedAnswers: ['0'],
            hint: 'Python lists start counting from zero.',
            explanation: 'Zero-based indexing means ports[0] retrieves the first item in the list.',
            xp: 40,
          },
        ],
        xp: 45,
      },
    ],
  },

  // =========================================================================
  // PYTHON — Room 4: Loops
  // =========================================================================
  {
    id: 'room-py-loops',
    slug: 'python-loops',
    code: 'PYT-R04',
    pathId: 'python',
    pathLabel: 'Python for Cybersecurity',
    title: 'Loops',
    difficulty: 'Easy',
    estimatedMinutes: 20,
    completionBonusXp: 110,
    description:
      'Automate repetitive security checks using Python for-loops and while-loops to scan event lists, count alerts, and flag risky ports in seconds.',
    objectives: [
      'Iterate over lists using for-loops.',
      'Combine loops with if-statements to filter security events.',
      'Trace loop iterations to predict final variable values.',
    ],
    tags: ['python', 'loops', 'automation', 'for'],
    tasks: [
      {
        id: 'task-py-loops-1',
        title: 'Scanning Events with for-Loops',
        summary: 'Instead of checking 10,000 log lines by hand, a for-loop inspects every single line automatically.',
        theory: [
          'A `for` loop repeats an indented block of code once for each item in a sequence such as a list or file lines.',
          'Pairing a `for` loop with an `if` condition lets you build instant log filters, password checkers, and port auditors.',
        ],
        codeExample: {
          label: 'port_audit.py',
          content: `open_ports = [22, 23, 80, 443]
risky = []
for port in open_ports:
    if port == 23:
        risky.append(port)
print(risky)  # [23]`,
        },
        keyTakeaway: 'Indentation defines what belongs inside a Python loop—every indented line runs once per item.',
        questions: [
          {
            id: 'q1',
            kind: 'code',
            prompt: 'What integer will this loop print?',
            codeSnippet: `events = ["OK", "FAIL", "OK", "FAIL", "FAIL"]\ncount = 0\nfor e in events:\n    if e == "FAIL":\n        count += 1\nprint(count)`,
            placeholder: 'Enter integer',
            acceptedAnswers: ['3'],
            hint: 'Count how many times "FAIL" appears in the events list.',
            explanation: 'The loop increments count each time e equals "FAIL", printing 3.',
            xp: 50,
          },
          {
            id: 'q2',
            kind: 'choice',
            prompt: 'Which Python keyword immediately stops a loop early once a match is found?',
            placeholder: 'Select keyword',
            choices: ['skip', 'stop', 'break', 'exitloop'],
            acceptedAnswers: ['break'],
            hint: 'It is a 5-letter word meaning to interrupt the loop.',
            explanation: 'break exits the nearest loop immediately, saving time once your script finds what it needs.',
            xp: 45,
          },
        ],
        xp: 50,
      },
      {
        id: 'task-py-loops-2',
        title: 'Decoding a Loop Output Marker',
        summary: 'Trace a range-based loop to reveal a hidden training flag.',
        theory: [
          'Python’s `range(n)` generates numbers from `0` up to `n - 1`. It is useful for retrying connections a fixed number of times or bounding a loop safely.',
          'Always include a clear exit condition in `while` loops so automation scripts never hang in an infinite loop.',
        ],
        keyTakeaway: 'range(4) yields 0, 1, 2, 3 — four total iterations.',
        questions: [
          {
            id: 'q1',
            kind: 'text',
            prompt: 'How many total times does `for i in range(5):` execute its loop body?',
            placeholder: 'Enter number',
            acceptedAnswers: ['5'],
            hint: 'range(5) generates 0, 1, 2, 3, 4.',
            explanation: 'Even though range starts at 0, it stops before 5, giving exactly 5 iterations.',
            xp: 40,
          },
          {
            id: 'q2',
            kind: 'flag',
            prompt: 'Trace this snippet and submit the resulting flag: `"".join([w for w in ["CYBERARENA{", "loop_", "master}"]])`',
            placeholder: 'CYBERARENA{...}',
            acceptedAnswers: ['CYBERARENA{loop_master}'],
            hint: 'Join the three strings together in order with no spaces.',
            explanation: 'List comprehensions offer a concise Pythonic loop syntax for transforming lists quickly.',
            xp: 65,
          },
        ],
        xp: 50,
      },
    ],
  },

  // =========================================================================
  // PYTHON — Room 5: Functions
  // =========================================================================
  {
    id: 'room-py-funcs',
    slug: 'python-functions',
    code: 'PYT-R05',
    pathId: 'python',
    pathLabel: 'Python for Cybersecurity',
    title: 'Functions',
    difficulty: 'Easy',
    estimatedMinutes: 20,
    completionBonusXp: 115,
    description:
      'Package reusable security logic into clean Python functions with parameters, default arguments, and clear return values.',
    objectives: [
      'Define and call functions using def and return.',
      'Explain why reusable functions reduce bugs in security scripts.',
      'Predict the return value of defensive helper functions.',
    ],
    tags: ['python', 'functions', 'def', 'clean-code'],
    tasks: [
      {
        id: 'task-py-funcs-1',
        title: 'Building Reusable Helpers',
        summary: 'Functions let you write a security check once and reuse it cleanly across dozens of scripts.',
        theory: [
          'In Python, you define a function with `def function_name(parameters):`. Parameters act as placeholders for inputs passed in when you call the function.',
          'Use `return` to send a result back to the caller (for example, `True` if a password meets length rules). Using `return` instead of only `print()` lets other parts of your program act on the result.',
        ],
        codeExample: {
          label: 'password_helper.py',
          content: `def is_strong_length(password, min_len=12):
    return len(password) >= min_len

print(is_strong_length("CyberArena!99"))  # True
print(is_strong_length("abc123"))         # False`,
        },
        keyTakeaway: 'Small, single-purpose functions make security scripts much easier to test and verify.',
        questions: [
          {
            id: 'q1',
            kind: 'text',
            prompt: 'Which Python keyword is used to define a new function?',
            placeholder: '3-letter keyword',
            acceptedAnswers: ['def'],
            hint: 'Short for "define".',
            explanation: 'Every named function definition in Python starts with the def keyword.',
            xp: 35,
          },
          {
            id: 'q2',
            kind: 'code',
            prompt: 'What boolean value does `is_risky_port(443)` return?',
            codeSnippet: `def is_risky_port(port):\n    return port in [21, 23, 3389]\n\nresult = is_risky_port(443)\nprint(result)`,
            placeholder: 'True or False',
            acceptedAnswers: ['false'],
            hint: 'Check if 443 is inside the list [21, 23, 3389].',
            explanation: '443 (HTTPS) is not in the risky list [21, 23, 3389], so the function returns False.',
            xp: 55,
          },
        ],
        xp: 50,
      },
      {
        id: 'task-py-funcs-2',
        title: 'Return Values vs Printing',
        summary: 'Predict outputs carefully when functions transform input strings.',
        theory: [
          'A function that prints text to the terminal but has no `return` statement implicitly returns `None`. Always explicitly `return` calculated values you want to store or compare.',
          'Keeping security validation logic in pure helper functions makes unit testing effortless.',
        ],
        keyTakeaway: 'Functions without a return statement return None in Python.',
        questions: [
          {
            id: 'q1',
            kind: 'choice',
            prompt: 'What does a Python function return if it has no return statement?',
            placeholder: 'Select value',
            choices: ['0', 'False', 'None', '""'],
            acceptedAnswers: ['None'],
            hint: 'Python has a special keyword representing the absence of a value.',
            explanation: 'In Python, reaching the end of a function without returning implicitly yields None.',
            xp: 45,
          },
          {
            id: 'q2',
            kind: 'flag',
            prompt: 'Call format_flag("func_pro") and submit the returned value: `return "CYBERARENA{" + name + "}"`',
            placeholder: 'CYBERARENA{...}',
            acceptedAnswers: ['CYBERARENA{func_pro}'],
            hint: 'Concatenate "CYBERARENA{", "func_pro", and "}".',
            explanation: 'String parameters combined with return values are great for formatting consistent security reports.',
            xp: 60,
          },
        ],
        xp: 50,
      },
    ],
  },

  // =========================================================================
  // WEB SECURITY — Room 4: Authentication
  // =========================================================================
  {
    id: 'room-web-auth',
    slug: 'web-authentication',
    code: 'WEB-R04',
    pathId: 'web-security',
    pathLabel: 'Web Security Fundamentals',
    title: 'Authentication',
    difficulty: 'Easy',
    estimatedMinutes: 22,
    completionBonusXp: 120,
    description:
      'Learn how modern web apps verify user identities safely using password hashing, unique salts, multi-factor authentication (MFA), and hardened session cookies.',
    objectives: [
      'Distinguish password hashing from encryption and plaintext storage.',
      'Explain why unique salts defeat precomputed rainbow tables.',
      'Identify core session protections like HttpOnly, Secure, and SameSite.',
    ],
    tags: ['web', 'authentication', 'hashing', 'mfa'],
    tasks: [
      {
        id: 'task-web-auth-1',
        title: 'Passwords, Hashing, and Salts',
        summary: 'Web applications should never store readable passwords—only salted cryptographic hashes.',
        theory: [
          'Hashing is a one-way mathematical transformation. Unlike encryption, a hash cannot be reversed back to the original password. Slow adaptive algorithms like Argon2, bcrypt, or PBKDF2 make guessing leaked hashes dramatically harder.',
          'A salt is a random value generated per user and mixed with the password before hashing so that two users with the exact same password still produce totally different hashes.',
        ],
        codeExample: {
          label: 'Safe Password Storage Pattern',
          content: `# BAD:  user_password = "Password123!"   (plaintext)
# GOOD: stored_hash = Argon2id(password + unique_random_salt)`,
        },
        keyTakeaway: 'Always hash passwords with a slow adaptive algorithm plus a unique per-user salt.',
        questions: [
          {
            id: 'q1',
            kind: 'match',
            prompt: 'Match each authentication defense with its primary purpose.',
            placeholder: 'Match pairs',
            acceptedAnswers: ['all-matched'],
            matchPairs: [
              { left: 'Salt', right: 'Makes identical passwords produce unique hashes' },
              { left: 'MFA', right: 'Requires a second factor beyond just a password' },
              { left: 'Rate Limiting', right: 'Slows down automated brute-force login attempts' },
            ],
            hint: 'Salt = unique hashes, MFA = second factor, Rate Limiting = stops brute force.',
            explanation: 'Strong authentication combines safe storage, layered proof of identity, and brute-force throttling.',
            xp: 65,
          },
          {
            id: 'q2',
            kind: 'choice',
            prompt: 'Why should developers use slow hashing (like bcrypt or Argon2) instead of fast hashes (like MD5) for passwords?',
            placeholder: 'Select reason',
            choices: [
              'Slow hashes use less disk space',
              'Slow hashes drastically raise the cost of brute-force guessing',
              'Fast hashes cannot run on Linux servers',
              'MD5 encrypts passwords reversibly',
            ],
            acceptedAnswers: ['Slow hashes drastically raise the cost of brute-force guessing'],
            hint: 'Think about what happens if an attacker tries billions of guesses per second.',
            explanation: 'Adaptive slow hashes throttle attackers who steal a password database and attempt offline cracking.',
            xp: 50,
          },
        ],
        xp: 55,
      },
      {
        id: 'task-web-auth-2',
        title: 'Hardening Session Cookies',
        summary: 'Practice locking down a simulated session cookie inside the web sandbox.',
        theory: [
          'Once a user signs in, the server issues a random session token stored in a cookie. Without protective flags, a single script bug or unsecured Wi-Fi network can expose that session.',
          'Toggle Secure, HttpOnly, and SameSite=Lax in the sandbox below to see how a hardened Set-Cookie header looks.',
        ],
        keyTakeaway: 'Secure + HttpOnly + SameSite=Lax is the essential baseline for every session cookie.',
        labType: 'web-sandbox',
        labConfig: {
          focusTab: 'headers',
          scenarioTitle: 'Enable all three protective cookie attributes on notes.cyberlab.local',
        },
        questions: [
          {
            id: 'q1',
            kind: 'text',
            prompt: 'Which cookie attribute prevents JavaScript (document.cookie) from reading a session cookie?',
            placeholder: 'e.g. HttpOnly',
            acceptedAnswers: ['httponly'],
            hint: 'It starts with "Http".',
            explanation: 'HttpOnly restricts cookies strictly to HTTP requests, blocking client-side script access.',
            xp: 45,
          },
          {
            id: 'q2',
            kind: 'flag',
            prompt: 'Submit this auth mastery confirmation flag: CYBERARENA{salted_and_hashed}',
            placeholder: 'CYBERARENA{...}',
            acceptedAnswers: ['CYBERARENA{salted_and_hashed}'],
            hint: 'Copy the exact CYBERARENA{salted_and_hashed} marker from the prompt.',
            explanation: 'You verified both password storage best practices and cookie session hardening.',
            xp: 55,
          },
        ],
        xp: 50,
      },
    ],
  },

  // =========================================================================
  // WEB SECURITY — Room 5: Input Validation
  // =========================================================================
  {
    id: 'room-web-input',
    slug: 'input-validation',
    code: 'WEB-R05',
    pathId: 'web-security',
    pathLabel: 'Web Security Fundamentals',
    title: 'Input Validation',
    difficulty: 'Easy',
    estimatedMinutes: 22,
    completionBonusXp: 125,
    description:
      'Treat every byte coming from the browser as untrusted. Practice allow-listing, server-side validation, safe HTML output encoding, and injection defenses.',
    objectives: [
      'Understand why validation must happen on the server, not only in HTML/JS.',
      'Compare allow-listing against block-listing approaches.',
      'Spot unsafe HTML rendering and SQL string concatenation patterns.',
    ],
    tags: ['web', 'validation', 'xss', 'defense'],
    tasks: [
      {
        id: 'task-web-input-1',
        title: 'Never Trust Client-Side Only Checks',
        summary: 'Browser checks improve UX, but real security validation always runs on the server.',
        theory: [
          'Anyone can bypass an HTML `maxlength` or JavaScript form check using browser DevTools or a direct HTTP request. That is why every API endpoint must validate input types, lengths, and allowed formats on the server.',
          'Allow-listing (defining exactly what IS valid, like digits 0–9 or a known enum) is far safer than block-listing (trying to guess every possible bad character).',
        ],
        codeExample: {
          label: 'Allow-list vs Block-list (Python example)',
          content: `# STRONG (allow-list): accept only known safe roles
ALLOWED_ROLES = {"student", "mentor"}
if role not in ALLOWED_ROLES:
    raise ValueError("Invalid role")`,
        },
        keyTakeaway: 'Validate on the server using strict allow-lists for type, length, format, and range.',
        questions: [
          {
            id: 'q1',
            kind: 'choice',
            prompt: 'Which validation strategy is generally considered more secure?',
            placeholder: 'Select strategy',
            choices: [
              'Allow-listing (accept only known valid patterns)',
              'Block-listing (try to ban every bad word)',
              'Client-side HTML attributes only',
              'Ignoring empty fields silently',
            ],
            acceptedAnswers: ['Allow-listing (accept only known valid patterns)'],
            hint: 'It is easier to define what is valid than to predict every possible attack trick.',
            explanation: 'Allow-listing rejects unexpected input by default, drastically reducing bypass opportunities.',
            xp: 50,
          },
          {
            id: 'q2',
            kind: 'code',
            prompt: 'Is this snippet SAFE or VULNERABLE to injection?',
            codeSnippet: `cursor.execute("SELECT * FROM notes WHERE title = '" + user_title + "'")`,
            placeholder: 'SAFE or VULNERABLE',
            acceptedAnswers: ['vulnerable'],
            hint: 'Look at how user_title is concatenated directly into the SQL command string.',
            explanation: 'Joining raw user input into SQL strings creates SQL injection risk. Use parameterized queries instead.',
            xp: 55,
          },
        ],
        xp: 50,
      },
      {
        id: 'task-web-input-2',
        title: 'Output Encoding & Safe Frameworks',
        summary: 'Prevent Cross-Site Scripting (XSS) by encoding untrusted text before rendering it as HTML.',
        theory: [
          'Modern UI frameworks like React automatically escape text inside JSX `{userText}` so characters like `<` and `>` display harmlessly as text instead of executing as scripts.',
          'Adding a Content-Security-Policy (CSP) header provides a second defensive layer restricting which scripts the browser may execute.',
        ],
        keyTakeaway: 'Pair strict server-side input validation with context-aware output encoding and CSP headers.',
        labType: 'web-sandbox',
        labConfig: {
          focusTab: 'defenses',
          scenarioTitle: 'Inspect parameterized query binding and Content-Security-Policy toggles.',
        },
        questions: [
          {
            id: 'q1',
            kind: 'text',
            prompt: 'Which defense converts characters like < and > into safe text so browsers do not execute them as HTML?',
            placeholder: 'e.g. output encoding',
            acceptedAnswers: ['output encoding', 'escaping', 'html escaping', 'html encoding'],
            hint: 'Often called HTML escaping or output ________.',
            explanation: 'Output encoding ensures untrusted user strings render strictly as display text rather than executable markup.',
            xp: 50,
          },
          {
            id: 'q2',
            kind: 'flag',
            prompt: 'Submit the defensive completion flag: CYBERARENA{validate_every_input}',
            placeholder: 'CYBERARENA{...}',
            acceptedAnswers: ['CYBERARENA{validate_every_input}'],
            hint: 'Enter CYBERARENA{validate_every_input}.',
            explanation: 'Server-side validation, parameterized queries, and output encoding stop the majority of web injection bugs.',
            xp: 60,
          },
        ],
        xp: 55,
      },
    ],
  },
];
