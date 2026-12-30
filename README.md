# 🧵 Multithreaded Task Manager

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-2ea44f?style=flat-square)](https://vedantborade.github.io/multithreaded-task-manager/) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)

> **Operating Systems Course Project:** Demonstrating Multithreading, Concurrency, and Parallelism in Modern Computing using JavaScript Web Workers.

---

## 📌 Project Overview

**Multithreaded Task Manager** is a clean, interactive, and responsive web application designed to demonstrate the core Operating System concept of **Multithreading**.

In traditional single-threaded architectures (like standard browser JavaScript), running heavy mathematical computations blocks the CPU and freezes the user interface. This project demonstrates how modern Operating Systems schedule and execute multiple independent threads across CPU cores simultaneously.

By utilizing the HTML5 **Web Workers API**, three CPU-intensive computational tasks execute concurrently on separate background OS threads while keeping the main user interface butter-smooth at 60 FPS.

---

## 🚀 Key Features

1. **Dashboard & OS Core Detection:**
   - Automatically detects available logical CPU cores using `navigator.hardwareConcurrency`.
   - Clear high-contrast dashboard with dark/light mode toggle.
2. **Three Concurrent Background Tasks:**
   - **Thread 1 (Prime Sieve Engine):** Calculates prime numbers up to 250,000 using trial division factorization.
   - **Thread 2 (Large Dataset Quicksort):** Generates and sorts 150,000 floating-point numbers with partition tracking.
   - **Thread 3 (Pi Numerical Leibniz Series):** Approximates $\pi$ to high precision through 35,000,000 iterations.
3. **True Concurrency (Zero Fake Intervals):**
   - No `setInterval` simulation; genuine CPU math executed in real background threads.
4. **Real-Time Visualizer & Progress Bars:**
   - Dynamic animated progress bars with live % and detail streaming.
   - Interactive multi-lane thread pipeline visualizer with animated runners.
5. **Non-Blocking Main Thread Responsiveness Test:**
   - Live 60 FPS spinning gear and rapid click counter proving the UI never freezes during heavy parallel workloads.
6. **Concurrency Analytics & Speedup Calculator:**
   - Calculates **Total Wall-Clock Parallel Time** vs. **Theoretical Sequential Time** ($T_1 + T_2 + T_3$).
   - Computes real **Multithreading Speedup Factor** (~2.5x to 3x faster) and concurrency efficiency.
7. **Terminal-Style Event Stream:**
   - Real-time logging of thread dispatch, progress milestones, and completion.
8. **Operating System Viva Defense Guide:**
   - Interactive study tabs: Process vs. Thread table, Concurrency vs. Parallelism, System Architecture, and Top 6 Viva Exam Q&A.

---

## 🛠️ Tech Stack & Requirements

- **HTML5:** Semantic structure, accessible cards, and visualizer tracks.
- **CSS3:** Custom responsive layout, CSS variables, glowing badges, and micro-animations.
- **JavaScript (ES6+):** Object-oriented state management and DOM updates.
- **Web Workers API:** Native browser API providing real OS-level background threads.
- **Backend / Database / API Keys:** **None required!** 100% client-side and offline-ready.

---

## 📁 File Structure

```text
multithreaded-task-manager/
├── index.html        # Main dashboard UI, visualizer, metrics & viva guide
├── style.css         # Styling, dark/light theme, and animations
├── main.js           # UI controller, thread dispatcher, speedup calculations
├── worker.js         # Dedicated background worker executing the 3 CPU tasks
└── README.md         # Documentation, run instructions & viva cheat sheet
```

---

## 💻 Step-by-Step Instructions to Run the Project

Because Web Workers use modern browser security standards, they should be served over HTTP (via a local development server) rather than opening `file:///` directly.

### Option 1: Run with VS Code & Live Server (Recommended)

1. Open **Visual Studio Code**.
2. Go to the Extensions tab (`Ctrl + Shift + X` on Windows).
3. Search for **Live Server** (by Ritwick Dey) and click **Install**.
4. Open the `multithreaded-task-manager` folder in VS Code (`File > Open Folder...`).
5. Right-click `index.html` in the file explorer and click **"Open with Live Server"** (or press `Alt + L, Alt + O`).
6. Your default web browser will open at `http://127.0.0.1:5500/index.html`.

### Option 2: Run with Any Quick Local Server

If you have Python or Node.js installed:

- **Using Python 3:**
  ```bash
  cd multithreaded-task-manager
  python -m http.server 8000
  ```
  Open `http://localhost:8000` in your browser.

- **Using Node.js (`npx serve`):**
  ```bash
  cd multithreaded-task-manager
  npx -y serve .
  ```

*(Note: The project also includes an inline Blob Worker fallback so it will still function even if accidentally double-clicked from Windows File Explorer).*

---

## 🎓 1-Minute Viva Cheat Sheet for Engineering Students

### 1. What is a Thread vs. a Process?
* **Process:** An executing instance of a program with its own isolated memory address space. Heavier to create and context-switch.
* **Thread:** A lightweight unit of execution within a process. Multiple threads share the process's memory (heap and code), but each thread has its own Program Counter, registers, and stack.

### 2. What is the difference between Concurrency and Parallelism?
* **Concurrency:** Dealing with multiple tasks at once. Even on a single-core CPU, the OS rapidly time-slices between threads to give the appearance of simultaneous progress.
* **Parallelism:** Physically executing multiple tasks at the exact same instant in time across multiple physical CPU cores.

### 3. How does this project prove multithreading?
1. **Parallel Execution Time:** Total concurrent time is approximately $\max(T_1, T_2, T_3)$ rather than $(T_1 + T_2 + T_3)$. This yields a speedup of ~2.5x to 3x.
2. **Main Thread Fluidity:** While all 3 background worker threads are consuming heavy CPU cycles, the interactive click counter and 60 FPS animation spinner continue running with zero stutter or lag.

### 4. What API makes this possible in JavaScript?
The HTML5 **Web Workers API**. It allows JavaScript to execute computational code in a separate background thread off the main browser execution loop.

---

## 👨‍💻 Academic viva evaluation tip
When presenting to your professor:
1. Click **"Start All Tasks (Multithreaded)"**.
2. Immediately click the **"Click Me!"** button rapidly and point to the spinning wheel: *"Notice how the main UI thread stays at 60 FPS without freezing while all three CPU-intensive threads run simultaneously."*
3. When tasks finish, highlight the **Multithreading Speedup** card: *"Here, sequential execution would take ~9 seconds, but running concurrently took only ~3.2 seconds, achieving a 2.8x speedup."*
4. Open the **Viva Exam Q&A** tab in the bottom section if the examiner asks for theoretical definitions.
