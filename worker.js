/**
 * ==============================================================================
 * Web Worker for Multithreaded Task Manager
 * ==============================================================================
 * This script runs in a separate background thread isolated from the main 
 * browser UI thread. In an Operating System, this simulates a worker thread
 * executing CPU-intensive computations without blocking user interactions.
 * ==============================================================================
 */

// Listen for incoming messages dispatched from the main UI thread
self.onmessage = function (e) {
  const { taskId, taskType, config } = e.data;
  const startTime = performance.now();

  try {
    switch (taskType) {
      case 'prime':
        executePrimeTask(taskId, config || { limit: 250000 }, startTime);
        break;

      case 'sorting':
        executeSortingTask(taskId, config || { size: 150000 }, startTime);
        break;

      case 'pi':
        executePiTask(taskId, config || { iterations: 35000000 }, startTime);
        break;

      default:
        throw new Error(`Unknown task type: "${taskType}"`);
    }
  } catch (error) {
    self.postMessage({
      taskId,
      type: 'error',
      message: error.message
    });
  }
};

/**
 * TASK 1: Prime Number Generation & Sieve
 * Finds prime numbers up to the specified limit using trial division.
 * Dispatches progress periodically back to the main thread.
 */
function executePrimeTask(taskId, config, startTime) {
  const limit = config.limit || 250000;
  let primesFound = 0;
  let lastReportedPercent = -1;
  const progressInterval = Math.max(1000, Math.floor(limit / 100)); // ~1% chunks

  for (let num = 2; num <= limit; num++) {
    let isPrime = true;
    const sqrt = Math.sqrt(num);
    for (let factor = 2; factor <= sqrt; factor++) {
      if (num % factor === 0) {
        isPrime = false;
        break;
      }
    }

    if (isPrime) {
      primesFound++;
    }

    // Send real progress updates at controlled step intervals
    if (num % progressInterval === 0 || num === limit) {
      const percent = Math.min(100, Math.round((num / limit) * 100));
      if (percent !== lastReportedPercent) {
        lastReportedPercent = percent;
        self.postMessage({
          taskId,
          type: 'progress',
          percent: percent,
          detail: `Testing: ${num.toLocaleString()} / ${limit.toLocaleString()} (Found ${primesFound.toLocaleString()} primes)`
        });
      }
    }
  }

  const durationMs = Math.round(performance.now() - startTime);

  // Send completion message
  self.postMessage({
    taskId,
    type: 'complete',
    percent: 100,
    durationMs: durationMs,
    resultSummary: `Found ${primesFound.toLocaleString()} prime numbers up to ${limit.toLocaleString()}`,
    metrics: {
      itemsProcessed: limit,
      primesCount: primesFound
    }
  });
}

/**
 * TASK 2: Large Dataset Generation and Quicksort
 * Creates an array of random numbers and sorts them.
 * Sends real progress through data generation, sorting, and verification phases.
 */
function executeSortingTask(taskId, config, startTime) {
  const size = config.size || 150000;
  const arr = new Float64Array(size);
  const chunkSize = Math.max(1000, Math.floor(size / 50));

  // Phase 1: Dataset Generation (0% -> 30%)
  for (let i = 0; i < size; i++) {
    arr[i] = Math.random() * 1000000;
    if (i % chunkSize === 0 || i === size - 1) {
      const genPercent = Math.round((i / size) * 30);
      self.postMessage({
        taskId,
        type: 'progress',
        percent: genPercent,
        detail: `Generating random array: ${i.toLocaleString()} / ${size.toLocaleString()} items`
      });
    }
  }

  self.postMessage({
    taskId,
    type: 'progress',
    percent: 35,
    detail: `Array generated (${size.toLocaleString()} items). Initiating iterative Quicksort...`
  });

  // Phase 2: In-place Quicksort with manual stack to report real partition progress (35% -> 90%)
  quickSortIterativeWithProgress(arr, taskId, 35, 90);

  // Phase 3: Verification Pass (90% -> 100%)
  let isSorted = true;
  for (let i = 1; i < size; i++) {
    if (arr[i - 1] > arr[i]) {
      isSorted = false;
      break;
    }
    if (i % (chunkSize * 2) === 0) {
      const verifyPercent = 90 + Math.round((i / size) * 10);
      self.postMessage({
        taskId,
        type: 'progress',
        percent: Math.min(99, verifyPercent),
        detail: `Validating sort order: ${i.toLocaleString()} / ${size.toLocaleString()}`
      });
    }
  }

  const durationMs = Math.round(performance.now() - startTime);

  self.postMessage({
    taskId,
    type: 'complete',
    percent: 100,
    durationMs: durationMs,
    resultSummary: `Successfully sorted ${size.toLocaleString()} elements (Order Validated: ${isSorted ? 'PASSED' : 'FAILED'})`,
    metrics: {
      arraySize: size,
      verified: isSorted
    }
  });
}

/**
 * Iterative Quicksort implementation allowing granular progress monitoring
 */
function quickSortIterativeWithProgress(arr, taskId, startPercent, endPercent) {
  const stack = [];
  stack.push(0);
  stack.push(arr.length - 1);

  const totalPartitionsEstimated = arr.length;
  let partitionsProcessed = 0;
  let lastReported = startPercent;
  const reportStep = Math.max(1000, Math.floor(arr.length / 40));

  while (stack.length > 0) {
    const high = stack.pop();
    const low = stack.pop();

    if (low < high) {
      const pIndex = partition(arr, low, high);
      partitionsProcessed += (high - low);

      // Track progress proportional to partitions resolved
      if (partitionsProcessed % reportStep < 50) {
        const rawProgress = Math.min(1, partitionsProcessed / (totalPartitionsEstimated * 2));
        const currentPercent = Math.round(startPercent + rawProgress * (endPercent - startPercent));
        if (currentPercent > lastReported && currentPercent <= endPercent) {
          lastReported = currentPercent;
          self.postMessage({
            taskId,
            type: 'progress',
            percent: currentPercent,
            detail: `Partitioning & sorting pivots (Depth: ${stack.length / 2})...`
          });
        }
      }

      // Push subarrays to stack
      if (pIndex - 1 > low) {
        stack.push(low);
        stack.push(pIndex - 1);
      }
      if (pIndex + 1 < high) {
        stack.push(pIndex + 1);
        stack.push(high);
      }
    }
  }
}

function partition(arr, low, high) {
  const pivot = arr[high];
  let i = low - 1;
  for (let j = low; j < high; j++) {
    if (arr[j] <= pivot) {
      i++;
      const temp = arr[i];
      arr[i] = arr[j];
      arr[j] = temp;
    }
  }
  const temp = arr[i + 1];
  arr[i + 1] = arr[high];
  arr[high] = temp;
  return i + 1;
}

/**
 * TASK 3: Mathematical Approximation of Pi via Leibniz Series
 * Computes Pi through intensive series summation:
 * π = 4 * (1 - 1/3 + 1/5 - 1/7 + 1/9 - 1/11 + ...)
 */
function executePiTask(taskId, config, startTime) {
  const totalIterations = config.iterations || 35000000;
  let piOver4 = 0.0;
  let sign = 1.0;
  const reportStep = Math.max(100000, Math.floor(totalIterations / 50)); // 50 updates

  for (let i = 0; i < totalIterations; i++) {
    piOver4 += sign / (2.0 * i + 1.0);
    sign = -sign;

    if (i % reportStep === 0 || i === totalIterations - 1) {
      const percent = Math.min(100, Math.round(((i + 1) / totalIterations) * 100));
      const currentPi = piOver4 * 4;
      self.postMessage({
        taskId,
        type: 'progress',
        percent: percent,
        detail: `Iteration ${(i + 1).toLocaleString()} / ${totalIterations.toLocaleString()} (π ≈ ${currentPi.toFixed(7)})`
      });
    }
  }

  const finalPi = piOver4 * 4;
  const durationMs = Math.round(performance.now() - startTime);
  const error = Math.abs(finalPi - Math.PI);

  self.postMessage({
    taskId,
    type: 'complete',
    percent: 100,
    durationMs: durationMs,
    resultSummary: `π Calculated: ${finalPi.toFixed(8)} (Error: ${error.toExponential(4)}, Iterations: ${totalIterations.toLocaleString()})`,
    metrics: {
      calculatedPi: finalPi,
      referencePi: Math.PI,
      absoluteError: error,
      totalIterations
    }
  });
}
