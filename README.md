# 🌐 Browser History and Tab Cycle Engine

### A Smart Browser Navigation & Multi-Tab Management Engine

**Recreating the core navigation behaviour of a modern web browser using Data Structures, Algorithms, and automated state validation.**

![Project Type](https://img.shields.io/badge/Project-Hackathon-blue)
![Domain](https://img.shields.io/badge/Domain-Software%20Engineering-purple)
![Focus](https://img.shields.io/badge/Focus-DSA-orange)
![Status](https://img.shields.io/badge/Status-In%20Development-yellow)

---

## 📌 1. Project Overview

The **Browser History and Tab Cycle Engine** is a software application that simulates the fundamental navigation and tab management behaviour of modern web browsers.

Every time a user visits a website, navigates backward, moves forward, or opens a new tab, the browser must maintain an accurate record of navigation history.

This project recreates that functionality through an efficient navigation engine that:

- Allows users to visit new pages.
- Supports Back and Forward navigation.
- Manages multiple independent browser tabs.
- Allows users to switch between open tabs.
- Maintains the exact chronological order of actions.
- Automatically validates browsing history and tab consistency after every operation.
- Correctly removes forward history when a user visits a new page after navigating backward.

The main objective is to develop a reliable, structured, and testable browser navigation system using fundamental data structures and algorithmic techniques.

---

## 🎯 2. Problem Statement

Modern web browsers allow users to navigate through websites and maintain multiple tabs simultaneously.

However, managing navigation history becomes challenging when users perform different operations in sequence.

Consider the following example:

1. A user visits Google.
2. The user visits YouTube.
3. The user visits GitHub.
4. The user clicks the Back button.
5. The user returns to YouTube.
6. The user visits Wikipedia.

At this point, GitHub must be removed from the forward history because the user has started a new navigation path.

The system must also maintain separate browsing histories for multiple tabs and ensure that switching between tabs never corrupts their individual states.

**The challenge is to recreate this behaviour accurately while maintaining a chronological action log and performing automatic consistency checks after every operation.**

---

## 💡 3. Proposed Solution

We propose a browser navigation engine that uses structured history management and independent tab states.

Each tab maintains its own browsing history and current navigation position.

A central tab manager keeps track of all open tabs and identifies the currently active tab.

Whenever an operation is performed, the engine:

1. Executes the requested operation.
2. Updates the relevant tab state.
3. Records the operation in the action log.
4. Runs automated consistency checks.
5. Confirms whether the updated state is valid.

This approach ensures predictable navigation behaviour and makes the system easier to debug and extend.

---

## ⭐ 4. Key Features

### 4.1 Visit a New Page

Users can enter a website URL or page name and navigate to it.

The page is added to the browsing history of the currently active tab.

### 4.2 Backward Navigation

The Back operation moves the user to the previously visited page.

The browsing history remains preserved, and only the current navigation position changes.

### 4.3 Forward Navigation

The Forward operation moves the user to the next available page in the browsing history.

Forward navigation is possible only when forward history exists.

### 4.4 Forward History Overwriting

This is one of the most important features of the project.

When a user navigates backward and then visits a new page, all previously stored forward history is removed.

**Example:**

Before:

```text
Google → YouTube → GitHub
                 ↑
             Current
```

User visits Wikipedia.

After:

```text
Google → YouTube → Wikipedia
```

GitHub is removed from the forward history.

### 4.5 Multiple Tab Management

Users can open multiple tabs, each maintaining an independent browsing history.

Example:

```text
Tab 1:
Google → YouTube → GitHub

Tab 2:
Wikipedia → Python Docs

Tab 3:
Stack Overflow → LeetCode
```

Each tab maintains its own current page and navigation position.

### 4.6 Tab Switching

Users can switch between available tabs.

Switching tabs restores the selected tab's previous browsing state without affecting other tabs.

### 4.7 Action History Tracking

The system maintains a chronological record of all navigation and tab-management operations.

Example:

```text
1. OPEN_TAB: Tab 1
2. VISIT: Google
3. VISIT: YouTube
4. VISIT: GitHub
5. BACK: GitHub → YouTube
6. VISIT: Wikipedia
7. OPEN_TAB: Tab 2
8. VISIT: Python Documentation
9. SWITCH_TAB: Tab 1
```

This action log helps verify the execution sequence and debug unexpected behaviour.

### 4.8 Automated Consistency Validation

After every operation, the engine checks whether the application state remains valid.

Validation includes:

- Every open tab has a valid history structure.
- Every tab has a valid current navigation index.
- The active tab refers to an existing tab.
- Back navigation never moves before the first history entry.
- Forward navigation never exceeds the last history entry.
- Visiting a new page correctly removes forward history.
- Tab histories remain independent.
- The action log preserves chronological order.
- No invalid or corrupted navigation state is introduced.

---

## 🏗️ 5. System Architecture

The project follows a modular architecture with separate responsibilities for navigation, tab management, action tracking, and state validation.

```text
                  USER
                    |
                    v
             USER INTERFACE
                    |
                    v
           NAVIGATION ENGINE
                    |
          +---------+---------+
          |                   |
          v                   v
     TAB MANAGER         HISTORY MANAGER
          |                   |
          v                   v
     TAB COLLECTION       PAGE HISTORY
          |                   |
          +---------+---------+
                    |
                    v
               ACTION LOGGER
                    |
                    v
           CONSISTENCY CHECKER
                    |
                    v
              UPDATED STATE
```

### Main Components

| Component | Responsibility |
|---|---|
| User Interface | Accepts navigation commands |
| Navigation Engine | Controls navigation operations |
| Tab Manager | Creates and switches tabs |
| History Manager | Maintains individual browsing histories |
| Action Logger | Records operation sequences |
| Consistency Checker | Validates application state |

---

## 🧠 6. Data Structures and Algorithms

The project demonstrates the practical application of fundamental data structures.

### 6.1 Dynamic Array / List

Each tab stores its browsing history in a dynamic array.

Example:

```python
history = [
    "Google",
    "YouTube",
    "GitHub"
]
```

A current index identifies the page currently displayed.

### 6.2 Stack Concept

The Back and Forward operations follow the general Last-In, First-Out concept associated with stacks.

A two-stack implementation is possible, but this project can use a history array and current index to handle navigation and forward-history replacement more directly.

### 6.3 Hash Map / Dictionary

A dictionary stores tab information using unique tab identifiers.

Example:

```python
tabs = {
    "tab_1": {
        "history": ["Google", "YouTube"],
        "current_index": 1
    },
    "tab_2": {
        "history": ["Wikipedia"],
        "current_index": 0
    }
}
```

This allows efficient tab lookup.

### 6.4 Action Log

A list records operations in the order in which they are executed.

Example:

```python
action_log = [
    "OPEN_TAB",
    "VISIT",
    "BACK",
    "VISIT",
    "SWITCH_TAB"
]
```

---

## ⚙️ 7. Core Algorithms

### Algorithm 1: Visit a New Page

**Purpose:** Add a new page to the active tab's history.

Steps:

1. Identify the active tab.
2. Retrieve its browsing history.
3. Remove all forward history after the current index.
4. Append the new page.
5. Update the current index.
6. Record the operation.
7. Run consistency validation.

Pseudocode:

```python
def visit(url):
    tab = tabs[active_tab]

    tab["history"] = tab["history"][:tab["current_index"] + 1]

    tab["history"].append(url)

    tab["current_index"] = len(tab["history"]) - 1

    log_action("VISIT", url)

    validate_state()
```

### Algorithm 2: Back Navigation

**Purpose:** Move to the previous page.

```python
def back():
    tab = tabs[active_tab]

    if tab["current_index"] > 0:
        tab["current_index"] -= 1

    log_action("BACK")

    validate_state()
```

### Algorithm 3: Forward Navigation

**Purpose:** Move to the next available page.

```python
def forward():
    tab = tabs[active_tab]

    if tab["current_index"] < len(tab["history"]) - 1:
        tab["current_index"] += 1

    log_action("FORWARD")

    validate_state()
```

### Algorithm 4: Open a New Tab

**Purpose:** Create an independent browsing session.

```python
def open_tab(tab_id):
    tabs[tab_id] = {
        "history": [],
        "current_index": -1
    }

    set_active_tab(tab_id)

    log_action("OPEN_TAB", tab_id)

    validate_state()
```

### Algorithm 5: Switch Tabs

**Purpose:** Change the currently active tab.

```python
def switch_tab(tab_id):
    if tab_id not in tabs:
        raise ValueError("Invalid tab ID")

    set_active_tab(tab_id)

    log_action("SWITCH_TAB", tab_id)

    validate_state()
```

*Note: These are illustrative core algorithms. A production implementation should also handle duplicate tab IDs, invalid URLs, rejected operations, and atomic state updates.*

---

## 📊 8. Time and Space Complexity

Assuming each tab uses a dynamic array for navigation history:

| Operation | Time Complexity |
|---|---|
| Visit a new page | O(n) worst case |
| Back navigation | O(1) |
| Forward navigation | O(1) |
| Get current page | O(1) |
| Open a tab | O(1) amortized |
| Switch tabs | O(1) average |
| Validate all tabs | O(T + H) |

Where:

- `n` = number of pages in the active tab's history.
- `T` = number of open tabs.
- `H` = total number of history entries across all tabs.

**Space Complexity:** O(T + H + A), where A is the number of recorded actions.

The action log grows as operations are performed.

---

## 🔍 9. Automated Consistency Checks

One of the most important requirements is that the engine validates itself after every operation.

The consistency checker should verify:

| Validation | Expected Condition |
|---|---|
| Tab collection | All tab identifiers are unique |
| Active tab | Active tab exists |
| History | Each history entry is valid |
| Current index | Index is within valid bounds |
| Empty history | Current index equals -1 |
| Back operation | Index cannot become negative |
| Forward operation | Index cannot exceed last entry |
| New navigation | Forward history is removed |
| Tab isolation | Operations affect only the active tab |
| Action logging | Operations remain chronologically ordered |

Example:

```python
def validate_state():

    assert active_tab in tabs

    for tab_id, tab in tabs.items():

        history = tab["history"]
        index = tab["current_index"]

        if len(history) == 0:
            assert index == -1
        else:
            assert 0 <= index < len(history)

    return True
```

The validation function should run after successful operations and rejected operations.

A failed validation should produce a clear error report rather than silently allowing corrupted state.

---

## 🧪 10. Testing and Edge Cases

The application should be tested with normal, boundary, and invalid operations.

| Test Scenario | Expected Behaviour |
|---|---|
| Visit first page | Page added to history |
| Visit multiple pages | Correct order maintained |
| Click Back | Previous page selected |
| Click Forward | Next page selected |
| Back on first page | No movement |
| Forward on last page | No movement |
| Visit after Back | Forward history removed |
| Open another tab | New independent history |
| Switch between tabs | Correct state restored |
| Visit in another tab | Other tab remains unchanged |
| Switch to invalid tab | Operation rejected safely |
| Validate empty tab | Index remains -1 |
| Perform repeated Back operations | No invalid index |
| Perform repeated Forward operations | No invalid index |

### Example Test Sequence

```text
OPEN_TAB
VISIT Google
VISIT YouTube
VISIT GitHub
BACK
BACK
VISIT Wikipedia
FORWARD
OPEN_TAB
VISIT Python Docs
SWITCH_TAB tab_1
BACK
```

Expected result:

```text
Tab 1:
Google → YouTube → Wikipedia

Current Page: YouTube

Tab 2:
Python Docs

Current Page: Python Docs
```

The consistency checker should report a valid state after every operation.

---

## 🌍 11. Real-World Applications

The underlying concepts used in this project are useful beyond web browsers.

### Web Browsers

Managing navigation history and independent tabs.

### Code Editors and IDEs

Switching between open files and navigating through previously visited locations.

### Document Management Systems

Maintaining document navigation and version history.

### Undo and Redo Systems

Tracking operations and restoring earlier application states.

### Multi-Session Applications

Maintaining independent states for multiple active sessions.

### Workflow Management Systems

Navigating between previously visited workflow stages.

---

## 🚀 12. Future Enhancements

The following features can be added to extend the engine:

- Close and restore tabs.
- Reopen recently closed tabs.
- Bookmark management.
- Searchable browsing history.
- Persistent browsing sessions.
- Navigation history visualization.
- Keyboard shortcuts.
- Browser-style graphical interface.
- Automated random-operation testing.
- Performance benchmarking.
- Undo and redo support.
- Export and import browsing sessions.

These enhancements are optional and can be implemented after the core requirements are complete.

---

## 📚 13. Learning Outcomes

By developing this project, participants gain practical experience with:

- Data Structures and Algorithms.
- Dynamic arrays and stack concepts.
- Hash maps and dictionaries.
- State management.
- Algorithmic problem-solving.
- Edge-case handling.
- Software testing.
- Automated validation.
- Modular architecture.
- Time and space complexity analysis.

---

## 🛠️ 14. Technology Stack

The exact stack depends on the implementation.

| Layer | Suggested Technology |
|---|---|
| Programming Language | Python |
| Core Logic | Python Data Structures |
| Frontend | HTML, CSS, JavaScript or React |
| State Management | JavaScript State / Application Logic |
| Testing | Pytest or unittest |
| Version Control | Git and GitHub |

The navigation engine can also be implemented entirely in Python as a command-line application before adding a graphical interface.

---

## 💻 15. Getting Started

### Prerequisites

- Python 3.10 or above.
- Git.
- Visual Studio Code or another code editor.

### Installation

**Step 1: Clone the repository**

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

**Step 2: Navigate to the project directory**

```bash
cd browser-history-tab-cycle-engine
```

**Step 3: Create a virtual environment**

```bash
python -m venv venv
```

**Step 4: Activate the environment**

Windows:

```bash
venv\Scripts\activate
```

macOS / Linux:

```bash
source venv/bin/activate
```

**Step 5: Run the application**

```bash
python main.py
```

*The commands above assume that the project has a Python implementation and an entry-point file named `main.py`.*

---

## 📁 16. Suggested Project Structure

```text
browser-history-tab-cycle-engine/
│
├── src/
│   ├── main.py
│   ├── browser_engine.py
│   ├── history_manager.py
│   ├── tab_manager.py
│   ├── action_logger.py
│   └── consistency_checker.py
│
├── tests/
│   ├── test_navigation.py
│   ├── test_tabs.py
│   ├── test_history.py
│   └── test_consistency.py
│
├── docs/
│   └── architecture.md
│
├── README.md
├── requirements.txt
└── .gitignore
```

---

## 🏆 17. Project Highlights

- Independent browsing history for multiple tabs.
- Accurate Back and Forward navigation.
- Correct forward-history replacement.
- Chronological action tracking.
- Automatic consistency checks after every operation.
- Efficient tab lookup and navigation state management.
- Edge-case handling and automated testing.

---

## 🎯 18. Conclusion

The **Browser History and Tab Cycle Engine** demonstrates how fundamental data structures and algorithms can be applied to solve practical software engineering problems.

By combining independent tab management, structured navigation history, branching history logic, chronological action tracking, and automated consistency validation, the project recreates the essential behaviour of browser navigation.

The focus is not simply on implementing Back and Forward buttons, but on ensuring that every operation maintains a correct, predictable, and consistent application state.

**Our goal is to build a reliable navigation engine that demonstrates the power of data structures, algorithms, and systematic software validation.**

---

**Project Name:** Browser History and Tab Cycle Engine

**Project Domain:** Software Engineering / Data Structures and Algorithms

**Core Concepts:** Navigation History, Tab Management, State Management, Action Logging, Automated Validation

**Project Type:** Hackathon Implementation
