/**
 * ==============================================================================
 * Multithreaded Task Manager - Main Controller
 * ==============================================================================
 * Manages the main UI thread, coordinates Web Worker instances, visualizes 
 * concurrent progress, calculates speedup metrics, and logs OS events.
 * ==============================================================================
 */

// Global App Configuration & State
const CONFIGS = {
  quick: {
    t1: { limit: 120000, desc: 'Target: 120,000 integers' },
    t2: { size: 70000, desc: 'Target: 70,000 items' },
    t3: { iterations: 18000000, desc: 'Target: 18,000,000 cycles' }
  },
  standard: {
    t1: { limit: 250000, desc: 'Target: 250,000 integers' },
    t2: { size: 150000, desc: 'Target: 150,000 items' },
    t3: { iterations: 35000000, desc: 'Target: 35,000,000 cycles' }
  },
  heavy: {
    t1: { limit: 500000, desc: 'Target: 500,000 integers' },
    t2: { size: 300000, desc: 'Target: 300,000 items' },
    t3: { iterations: 75000000, desc: 'Target: 75,000,000 cycles' }
  }
};

let currentWorkload = 'standard';
let wallClockStartTime = null;
let wallClockInterval = null;
let totalConcurrentDurationMs = 0;

// Individual Task State Tracker
const tasks = {
  1: {
    id: 1,
    name: 'Prime Sieve (T1)',
    type: 'prime',
    worker: null,
    status: 'waiting', // waiting, running, completed, error, stopped
    percent: 0,
    startTime: null,
    durationMs: 0,
    timerInterval: null
  },
  2: {
    id: 2,
    name: 'Quicksort (T2)',
    type: 'sorting',
    worker: null,
    status: 'waiting',
    percent: 0,
    startTime: null,
    durationMs: 0,
    timerInterval: null
  },
  3: {
    id: 3,
    name: 'Pi Series (T3)',
    type: 'pi',
    worker: null,
    status: 'waiting',
    percent: 0,
    startTime: null,
    durationMs: 0,
    timerInterval: null
  }
};

// DOM Elements
const startAllBtn = document.getElementById('start-all-btn');
const stopAllBtn = document.getElementById('stop-all-btn');
const resetAllBtn = document.getElementById('reset-all-btn');
const workloadSelect = document.getElementById('workload-select');
const terminalLog = document.getElementById('terminal-log');
const clearLogBtn = document.getElementById('clear-log-btn');
const themeToggleBtn = document.getElementById('theme-toggle');
const clickTestBtn = document.getElementById('click-test-btn');
const clickCountSpan = document.getElementById('click-count');
const hardwareCoresBadge = document.getElementById('hardware-cores-badge');

// Metrics DOM
const metricConcurrentTime = document.getElementById('metric-concurrent-time');
const metricSequentialTime = document.getElementById('metric-sequential-time');
const metricSpeedup = document.getElementById('metric-speedup');
const metricSpeedupSub = document.getElementById('metric-speedup-sub');
const metricEfficiency = document.getElementById('metric-efficiency');

// Initialize Application on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  initSystem();
  setupEventListeners();
  setupTabs();
  setupAccordions();
  setupMainThreadMonitor();
});

/**
 * Initializes system specs, detects CPU cores, and verifies Web Worker support
 */
function initSystem() {
  // Detect available logical CPU cores via Navigator API
  const cores = navigator.hardwareConcurrency || 'Multi-core';
  hardwareCoresBadge.innerHTML = `<i class="fa-solid fa-server"></i> CPU Cores: <strong>${cores} Logical Cores</strong>`;

  // Verify Web Worker support
  if (!window.Worker) {
    logToTerminal('CRITICAL: Web Workers API is NOT supported in this browser.', 'error');
    alert('Your browser does not support HTML5 Web Workers.');
    startAllBtn.disabled = true;
    return;
  }

  logToTerminal(`Operating System Environment: ${cores} CPU cores detected. Ready for multithreaded dispatch.`, 'system');
}

/**
 * Attaches UI Event Handlers
 */
function setupEventListeners() {
  // Start All Tasks Concurrently
  startAllBtn.addEventListener('click', () => {
    startAllTasks();
  });

  // Stop / Terminate All Threads
  stopAllBtn.addEventListener('click', () => {
    stopAllTasks();
  });

  // Reset System
  resetAllBtn.addEventListener('click', () => {
    resetAllTasks();
  });

  // Workload Preset Selector
  workloadSelect.addEventListener('change', (e) => {
    currentWorkload = e.target.value;
    updateWorkloadDescriptions();
    logToTerminal(`Computational workload adjusted to: "${currentWorkload.toUpperCase()}"`, 'system');
  });

  // Single Task Run Buttons
  document.getElementById('btn-single-task1').addEventListener('click', () => runSingleTask(1));
  document.getElementById('btn-single-task2').addEventListener('click', () => runSingleTask(2));
  document.getElementById('btn-single-task3').addEventListener('click', () => runSingleTask(3));

  // Clear Terminal Log
  clearLogBtn.addEventListener('click', () => {
    terminalLog.innerHTML = '';
    logToTerminal('Console log cleared by user.', 'system');
  });

  // Theme Toggle (Dark / Light)
  themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('light-theme');
    const isLight = document.body.classList.contains('light-theme');
    themeToggleBtn.innerHTML = isLight ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
  });

  // Responsiveness Clicker Test
  let clickCounter = 0;
  clickTestBtn.addEventListener('click', () => {
    clickCounter++;
    clickCountSpan.textContent = clickCounter;
  });
}

/**
 * Updates task card meta target labels based on selected workload preset
 */
function updateWorkloadDescriptions() {
  const cfg = CONFIGS[currentWorkload];
  document.getElementById('target-task1').textContent = cfg.t1.desc;
  document.getElementById('target-task2').textContent = cfg.t2.desc;
  document.getElementById('target-task3').textContent = cfg.t3.desc;
}

/**
 * Starts all 3 tasks concurrently in separate Web Worker threads
 */
function startAllTasks() {
  resetMetrics();
  startAllBtn.disabled = true;
  stopAllBtn.disabled = false;
  workloadSelect.disabled = true;

  logToTerminal('----------------------------------------------------', 'system');
  logToTerminal('DISPATCH: Spawning 3 concurrent threads simultaneously...', 'system');

  wallClockStartTime = performance.now();
  wallClockInterval = setInterval(() => {
    const elapsed = (performance.now() - wallClockStartTime) / 1000;
    metricConcurrentTime.textContent = `${elapsed.toFixed(3)} s`;
  }, 35);

  // Launch all three tasks at the exact same instant
  runTask(1);
  runTask(2);
  runTask(3);
}

/**
 * Launches an individual task in a dedicated worker thread
 */
function runSingleTask(id) {
  if (tasks[id].status === 'running') return;
  stopAllBtn.disabled = false;
  runTask(id);
}

/**
 * Core thread runner: creates worker instance, wires message handling, and starts timer
 */
function runTask(id) {
  const task = tasks[id];
  terminateTaskWorker(id);

  task.status = 'running';
  task.percent = 0;
  task.durationMs = 0;
  task.startTime = performance.now();

  // Update UI Elements to Running State
  setTaskStatusUI(id, 'running');
  updateProgressBar(id, 0);
  setLaneActivity(id, true);
  disableSingleBtn(id, true);

  // Live timer for individual task card
  task.timerInterval = setInterval(() => {
    const elapsed = (performance.now() - task.startTime) / 1000;
    document.getElementById(`time-task${id}`).textContent = `${elapsed.toFixed(3)} s`;
  }, 40);

  // Log dispatch event
  logToTerminal(`[Thread #${id}] Dispatched to OS Thread Pool. Type: ${task.type.toUpperCase()}`, `thread${id}`);

  try {
    // Create new background Web Worker instance
    task.worker = createWorkerInstance();

    // Setup Worker Message Listener
    task.worker.onmessage = function (e) {
      handleWorkerMessage(id, e.data);
    };

    // Setup Worker Error Handler
    task.worker.onerror = function (error) {
      handleWorkerError(id, error);
    };

    // Prepare task payload based on current workload
    const workloadConfig = CONFIGS[currentWorkload][`t${id}`];

    // Post start message to background thread
    task.worker.postMessage({
      taskId: id,
      taskType: task.type,
      config: workloadConfig
    });

  } catch (err) {
    handleWorkerError(id, err);
  }
}

/**
 * Handles incoming messages from background worker thread
 */
function handleWorkerMessage(id, data) {
  const task = tasks[id];
  if (!task || task.status !== 'running') return;

  if (data.type === 'progress') {
    task.percent = data.percent;
    updateProgressBar(id, data.percent);
    document.getElementById(`detail-task${id}`).textContent = data.detail || `Processing: ${data.percent}%`;
    updateRunnerPosition(id, data.percent);
  } 
  else if (data.type === 'complete') {
    completeTask(id, data);
  } 
  else if (data.type === 'error') {
    handleWorkerError(id, new Error(data.message));
  }
}

/**
 * Marks task as completed, stops timer, and checks if all threads have finished
 */
function completeTask(id, data) {
  const task = tasks[id];
  task.status = 'completed';
  task.durationMs = data.durationMs;
  clearInterval(task.timerInterval);

  // Finalize UI
  setTaskStatusUI(id, 'completed');
  updateProgressBar(id, 100);
  updateRunnerPosition(id, 100);
  setLaneActivity(id, false);
  disableSingleBtn(id, false);

  const durationSec = (data.durationMs / 1000).toFixed(3);
  document.getElementById(`time-task${id}`).textContent = `${durationSec} s`;
  document.getElementById(`detail-task${id}`).textContent = data.resultSummary || 'Execution completed successfully.';

  logToTerminal(`[Thread #${id}] COMPLETED in ${durationSec}s! ${data.resultSummary}`, `thread${id}`);

  // Terminate worker thread to free OS memory
  terminateTaskWorker(id);

  // Check if all active tasks are complete
  checkAllTasksCompletion();
}

/**
 * Handles worker execution error
 */
function handleWorkerError(id, error) {
  const task = tasks[id];
  task.status = 'error';
  clearInterval(task.timerInterval);
  setTaskStatusUI(id, 'error');
  setLaneActivity(id, false);
  disableSingleBtn(id, false);

  const errorMsg = error.message || 'Worker thread failed.';
  document.getElementById(`detail-task${id}`).textContent = `Error: ${errorMsg}`;
  logToTerminal(`[Thread #${id}] ERROR: ${errorMsg}`, 'error');
  terminateTaskWorker(id);
  checkAllTasksCompletion();
}

/**
 * Evaluates completion of all tasks and calculates Multithreading Speedup factor
 */
function checkAllTasksCompletion() {
  const activeTasks = Object.values(tasks).filter(t => t.status === 'running');

  if (activeTasks.length === 0) {
    // All threads have completed
    if (wallClockInterval) {
      clearInterval(wallClockInterval);
      wallClockInterval = null;
      totalConcurrentDurationMs = performance.now() - wallClockStartTime;
    }

    startAllBtn.disabled = false;
    stopAllBtn.disabled = true;
    workloadSelect.disabled = false;

    // Calculate Sequential vs Multithreaded Analytics
    const t1 = tasks[1].durationMs;
    const t2 = tasks[2].durationMs;
    const t3 = tasks[3].durationMs;

    if (t1 > 0 && t2 > 0 && t3 > 0) {
      const concurrentSec = totalConcurrentDurationMs / 1000;
      const sequentialSec = (t1 + t2 + t3) / 1000;
      const speedup = (sequentialSec / concurrentSec);
      const efficiency = (speedup / 3) * 100;

      metricConcurrentTime.textContent = `${concurrentSec.toFixed(3)} s`;
      metricSequentialTime.textContent = `${sequentialSec.toFixed(3)} s`;
      metricSpeedup.textContent = `${speedup.toFixed(2)}x Faster`;
      metricSpeedupSub.textContent = `Concurrency Gain: ${(sequentialSec - concurrentSec).toFixed(3)}s saved`;
      metricEfficiency.textContent = `${efficiency.toFixed(1)}%`;

      logToTerminal('====================================================', 'success');
      logToTerminal(`BENCHMARK REPORT: All 3 Threads Finished!`, 'success');
      logToTerminal(`- Concurrent Wall-Clock Time: ${concurrentSec.toFixed(3)}s`, 'success');
      logToTerminal(`- Sequential Equivalent Time: ${sequentialSec.toFixed(3)}s (T1+T2+T3)`, 'success');
      logToTerminal(`- Multithreading Speedup: ${speedup.toFixed(2)}x faster parallel execution!`, 'success');
      logToTerminal('====================================================', 'success');
    }
  }
}

/**
 * Stops/Terminates all running tasks immediately
 */
function stopAllTasks() {
  clearInterval(wallClockInterval);
  wallClockInterval = null;

  Object.values(tasks).forEach(task => {
    if (task.status === 'running') {
      terminateTaskWorker(task.id);
      task.status = 'stopped';
      clearInterval(task.timerInterval);
      setTaskStatusUI(task.id, 'waiting');
      setLaneActivity(task.id, false);
      disableSingleBtn(task.id, false);
      document.getElementById(`detail-task${task.id}`).textContent = 'Thread execution terminated by user.';
      logToTerminal(`[Thread #${task.id}] Terminated via worker.terminate()`, 'system');
    }
  });

  startAllBtn.disabled = false;
  stopAllBtn.disabled = true;
  workloadSelect.disabled = false;
  logToTerminal('All active worker threads halted.', 'system');
}

/**
 * Resets entire task manager state
 */
function resetAllTasks() {
  stopAllTasks();

  Object.values(tasks).forEach(task => {
    task.status = 'waiting';
    task.percent = 0;
    task.durationMs = 0;
    clearInterval(task.timerInterval);

    setTaskStatusUI(task.id, 'waiting');
    updateProgressBar(task.id, 0);
    updateRunnerPosition(task.id, 0);
    document.getElementById(`time-task${task.id}`).textContent = '0.000 s';
    document.getElementById(`detail-task${task.id}`).textContent = 'Ready to execute in background thread...';
  });

  resetMetrics();
  logToTerminal('System state reset. Ready for new simulation run.', 'system');
}

function resetMetrics() {
  metricConcurrentTime.textContent = '0.000 s';
  metricSequentialTime.textContent = '0.000 s';
  metricSpeedup.textContent = '--';
  metricSpeedupSub.textContent = 'Run all 3 tasks to compute gain';
  metricEfficiency.textContent = '--';
}

/**
 * Gracefully terminates a task's worker instance
 */
function terminateTaskWorker(id) {
  if (tasks[id].worker) {
    tasks[id].worker.terminate();
    tasks[id].worker = null;
  }
}

/**
 * Creates Web Worker instance.
 * Includes inline Blob fallback if opened on file:// protocol without Live Server.
 */
function createWorkerInstance() {
  try {
    return new Worker('worker.js');
  } catch (err) {
    // If browser blocks worker.js due to file:// CORS restriction, use inline Blob fallback
    console.warn('Standard Worker failed (possibly file:// protocol), using Blob fallback worker.', err);
    return createInlineBlobWorker();
  }
}

/**
 * Fallback Blob Worker to guarantee 100% operation even when double-clicked on file://
 */
function createInlineBlobWorker() {
  const workerCode = `
    self.onmessage = function(e) {
      const { taskId, taskType, config } = e.data;
      const startTime = performance.now();
      try {
        if (taskType === 'prime') {
          const limit = config.limit || 250000;
          let primes = 0;
          const step = Math.max(1000, Math.floor(limit / 100));
          for (let i = 2; i <= limit; i++) {
            let isP = true;
            const sqrt = Math.sqrt(i);
            for (let f = 2; f <= sqrt; f++) {
              if (i % f === 0) { isP = false; break; }
            }
            if (isP) primes++;
            if (i % step === 0 || i === limit) {
              self.postMessage({ taskId, type: 'progress', percent: Math.round((i/limit)*100), detail: 'Testing: ' + i.toLocaleString() + ' (Primes: ' + primes.toLocaleString() + ')' });
            }
          }
          self.postMessage({ taskId, type: 'complete', percent: 100, durationMs: Math.round(performance.now() - startTime), resultSummary: 'Found ' + primes.toLocaleString() + ' primes up to ' + limit.toLocaleString() });
        } else if (taskType === 'sorting') {
          const size = config.size || 150000;
          const arr = new Float64Array(size);
          for (let i = 0; i < size; i++) arr[i] = Math.random();
          self.postMessage({ taskId, type: 'progress', percent: 30, detail: 'Array generated (' + size.toLocaleString() + ' items). Sorting...' });
          arr.sort();
          self.postMessage({ taskId, type: 'complete', percent: 100, durationMs: Math.round(performance.now() - startTime), resultSummary: 'Sorted ' + size.toLocaleString() + ' elements successfully.' });
        } else if (taskType === 'pi') {
          const iter = config.iterations || 35000000;
          let pi4 = 0, sign = 1;
          const step = Math.max(100000, Math.floor(iter / 50));
          for (let i = 0; i < iter; i++) {
            pi4 += sign / (2 * i + 1);
            sign = -sign;
            if (i % step === 0 || i === iter - 1) {
              self.postMessage({ taskId, type: 'progress', percent: Math.round(((i+1)/iter)*100), detail: 'Iteration ' + (i+1).toLocaleString() + ' (π ≈ ' + (pi4*4).toFixed(6) + ')' });
            }
          }
          self.postMessage({ taskId, type: 'complete', percent: 100, durationMs: Math.round(performance.now() - startTime), resultSummary: 'π Calculated: ' + (pi4*4).toFixed(8) });
        }
      } catch(err) {
        self.postMessage({ taskId, type: 'error', message: err.message });
      }
    };
  `;
  const blob = new Blob([workerCode], { type: 'application/javascript' });
  return new Worker(URL.createObjectURL(blob));
}

// UI State Helpers
function setTaskStatusUI(id, status) {
  const pill = document.getElementById(`status-task${id}`);
  const bar = document.getElementById(`bar-task${id}`);

  pill.className = `status-pill status-${status}`;
  
  if (status === 'waiting') {
    pill.innerHTML = '<span class="dot"></span> Waiting';
    bar.classList.remove('running-striped');
  } else if (status === 'running') {
    pill.innerHTML = '<span class="dot"></span> Running';
    bar.classList.add('running-striped');
  } else if (status === 'completed') {
    pill.innerHTML = '<span class="dot"></span> Completed';
    bar.classList.remove('running-striped');
  } else if (status === 'error') {
    pill.innerHTML = '<span class="dot"></span> Error';
    bar.classList.remove('running-striped');
  }
}

function updateProgressBar(id, percent) {
  const p = Math.min(100, Math.max(0, percent));
  document.getElementById(`percent-task${id}`).textContent = `${p}%`;
  document.getElementById(`bar-task${id}`).style.width = `${p}%`;
}

function updateRunnerPosition(id, percent) {
  const runner = document.getElementById(`runner-${id}`);
  if (runner) {
    const trackWidth = runner.parentElement.clientWidth - 40;
    const offset = Math.max(0, Math.min(trackWidth, (percent / 100) * trackWidth));
    runner.style.left = `${offset}px`;
  }
}

function setLaneActivity(id, isActive) {
  const badge = document.getElementById(`lane-activity-${id}`);
  if (badge) {
    badge.textContent = isActive ? 'PROCESSING' : 'IDLE';
    if (isActive) {
      badge.classList.add('active');
    } else {
      badge.classList.remove('active');
    }
  }
}

function disableSingleBtn(id, disabled) {
  const btn = document.getElementById(`btn-single-task${id}`);
  if (btn) btn.disabled = disabled;
}

/**
 * Appends a formatted log entry into the terminal console
 */
function logToTerminal(message, type = 'system') {
  const time = new Date().toTimeString().split(' ')[0];
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}-entry`;
  entry.innerHTML = `<span class="log-time">[${time}]</span> <span class="log-text">${escapeHtml(message)}</span>`;
  
  terminalLog.appendChild(entry);
  terminalLog.scrollTop = terminalLog.scrollHeight;
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Tab Switching for Operating System Viva Guide
 */
function setupTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  const panes = document.querySelectorAll('.tab-pane');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-tab');

      tabBtns.forEach(b => b.classList.remove('active'));
      panes.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const targetPane = document.getElementById(targetId);
      if (targetPane) targetPane.classList.add('active');
    });
  });
}

/**
 * Collapsible Accordions for Viva Q&A
 */
function setupAccordions() {
  const headers = document.querySelectorAll('.accordion-header');

  headers.forEach(header => {
    header.addEventListener('click', () => {
      const item = header.parentElement;
      const isOpen = item.classList.contains('open');

      // Close other open accordions
      document.querySelectorAll('.accordion-item').forEach(i => i.classList.remove('open'));

      if (!isOpen) {
        item.classList.add('open');
      }
    });
  });
}

/**
 * Monitors Main UI Thread Smoothness (proof of zero blocking)
 */
function setupMainThreadMonitor() {
  const statusEl = document.getElementById('main-thread-status');
  let lastTime = performance.now();
  let frameCount = 0;

  function checkFPS(now) {
    frameCount++;
    if (now - lastTime >= 1000) {
      const fps = Math.round((frameCount * 1000) / (now - lastTime));
      if (fps >= 50) {
        statusEl.innerHTML = `<strong style="color: #34d399;">${fps} FPS (Butter Smooth)</strong>`;
      } else {
        statusEl.innerHTML = `<strong style="color: #f59e0b;">${fps} FPS</strong>`;
      }
      frameCount = 0;
      lastTime = now;
    }
    requestAnimationFrame(checkFPS);
  }

  requestAnimationFrame(checkFPS);
}
