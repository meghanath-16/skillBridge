import { spawn } from 'node:child_process';

const EXECUTION_TIMEOUT_MS = 2500;
const MAX_OUTPUT_BYTES = 65536;

/**
 * Isolated subprocess worker script.
 * Executed inside a child Node process with `--permission` (no fs/child_process/worker access)
 * and a stripped environment (`env: {}`), plus a null-prototype VM context.
 */
const WORKER_SCRIPT = `
const vm = require('node:vm');
let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  raw += chunk;
  if (raw.length > 200000) process.exit(2);
});
process.stdin.on('end', () => {
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch (err) {
    process.stdout.write(JSON.stringify({ fatalError: 'Malformed runner payload' }));
    return;
  }

  const { code, entryName, tests } = payload;
  const results = [];
  const startAll = performance.now();

  for (const t of tests) {
    const start = performance.now();
    try {
      const sandbox = Object.create(null);
      sandbox.__args = JSON.parse(JSON.stringify(t.args));
      sandbox.__result = undefined;
      sandbox.__hasError = false;
      sandbox.__errMsg = '';

      const ctx = vm.createContext(sandbox, {
        codeGeneration: { strings: false, wasm: false },
      });

      const harness = \`
        "use strict";
        \${code}
        if (typeof \${entryName} !== 'function') {
          throw new Error('Expected function "\${entryName}" to be defined.');
        }
        try {
          __result = \${entryName}(...__args);
        } catch (err) {
          __hasError = true;
          __errMsg = err && err.message ? String(err.message) : String(err);
        }
      \`;

      const script = new vm.Script(harness, { filename: 'submission.js' });
      script.runInContext(ctx, { timeout: 600 });

      // Handle returned Promises cleanly if async test
      const durationMs = Number((performance.now() - start).toFixed(2));
      const finalize = (val, didThrow, errText) => {
        if (t.expectError) {
          const passed = Boolean(didThrow);
          results.push({
            name: t.name,
            input: t.displayInput ?? t.args,
            expected: t.expectedDescription || 'Throws an Error',
            actual: didThrow ? \`Error: \${errText}\` : val,
            passed,
            isEdgeCase: Boolean(t.isEdgeCase),
            durationMs,
            error: passed ? '' : 'Expected function to throw an Error on invalid input.',
          });
          return;
        }
        if (didThrow) {
          results.push({
            name: t.name,
            input: t.displayInput ?? t.args,
            expected: t.expected,
            actual: null,
            passed: false,
            isEdgeCase: Boolean(t.isEdgeCase),
            durationMs,
            error: errText,
          });
          return;
        }
        const deepEq = JSON.stringify(val) === JSON.stringify(t.expected);
        results.push({
          name: t.name,
          input: t.displayInput ?? t.args,
          expected: t.expected,
          actual: val === undefined ? null : val,
          passed: deepEq,
          isEdgeCase: Boolean(t.isEdgeCase),
          durationMs,
          error: deepEq ? '' : 'Output did not match expected result.',
        });
      };

      if (sandbox.__result && typeof sandbox.__result.then === 'function') {
        sandbox.__result
          .then((resolved) => finalize(resolved, false, ''))
          .catch((e) => finalize(null, true, e && e.message ? e.message : String(e)))
          .finally(() => {
            if (results.length === tests.length) {
              process.stdout.write(JSON.stringify({
                results,
                totalRuntimeMs: Number((performance.now() - startAll).toFixed(2)),
              }));
            }
          });
      } else {
        finalize(sandbox.__result, sandbox.__hasError, sandbox.__errMsg);
      }
    } catch (err) {
      results.push({
        name: t.name,
        input: t.displayInput ?? t.args,
        expected: t.expectError ? 'Throws an Error' : t.expected,
        actual: null,
        passed: false,
        isEdgeCase: Boolean(t.isEdgeCase),
        durationMs: Number((performance.now() - start).toFixed(2)),
        error: err && err.message ? String(err.message) : 'Execution error',
      });
    }
  }

  if (results.length === tests.length) {
    process.stdout.write(JSON.stringify({
      results,
      totalRuntimeMs: Number((performance.now() - startAll).toFixed(2)),
    }));
  }
});
`;

/**
 * Execute untrusted JS submission inside an isolated Node child process.
 */
export function runCodeInIsolatedSandbox({ code, entryName, tests }) {
  return new Promise((resolve) => {
    const safeCode = typeof code === 'string' ? code.slice(0, 25000) : '';
    const args = ['--permission', '-e', WORKER_SCRIPT];

    const child = spawn(process.execPath, args, {
      env: {},
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGKILL');
      resolve({
        fatalError: 'Execution timed out (exceeded 2.5s limit — check for infinite loops).',
        results: tests.map((t) => ({
          name: t.name,
          input: t.displayInput ?? t.args,
          expected: t.expectError ? 'Throws an Error' : t.expected,
          actual: null,
          passed: false,
          isEdgeCase: Boolean(t.isEdgeCase),
          durationMs: EXECUTION_TIMEOUT_MS,
          error: 'Timed out',
        })),
        totalRuntimeMs: EXECUTION_TIMEOUT_MS,
        sandboxMode: 'isolated-subprocess-permission',
      });
    }, EXECUTION_TIMEOUT_MS);

    child.stdout.on('data', (chunk) => {
      if (stdout.length < MAX_OUTPUT_BYTES) {
        stdout += chunk.toString('utf8');
      }
    });

    child.stderr.on('data', (chunk) => {
      if (stderr.length < MAX_OUTPUT_BYTES) {
        stderr += chunk.toString('utf8');
      }
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        fatalError: `Sandbox failed to start: ${err.message}`,
        results: [],
        totalRuntimeMs: 0,
        sandboxMode: 'isolated-subprocess-permission',
      });
    });

    child.on('close', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        const parsed = JSON.parse(stdout);
        resolve({
          ...parsed,
          sandboxMode: 'isolated-subprocess-permission',
        });
      } catch {
        resolve({
          fatalError: stderr.trim().slice(0, 300) || 'No valid output returned from sandbox.',
          results: tests.map((t) => ({
            name: t.name,
            input: t.displayInput ?? t.args,
            expected: t.expectError ? 'Throws an Error' : t.expected,
            actual: null,
            passed: false,
            isEdgeCase: Boolean(t.isEdgeCase),
            durationMs: 0,
            error: stderr.trim().slice(0, 200) || 'Syntax or runtime error',
          })),
          totalRuntimeMs: 0,
          sandboxMode: 'isolated-subprocess-permission',
        });
      }
    });

    child.stdin.write(JSON.stringify({ code: safeCode, entryName, tests }));
    child.stdin.end();
  });
}

/**
 * Static code complexity, error-handling, quality, and independence analyzer.
 */
function detectNestedLoopLinear(src) {
  // Linear-time nested loop heuristic avoiding backtracking regexes
  const loopRe = /\b(?:for|while)\s*\(/g;
  const positions = [];
  let match;
  while ((match = loopRe.exec(src)) !== null) {
    positions.push(match.index);
  }
  for (let i = 0; i + 1 < positions.length; i += 1) {
    const gap = src.slice(positions[i], positions[i + 1]);
    if (gap.length <= 280 && gap.includes('{') && !gap.includes('\n}\n')) {
      return true;
    }
  }
  const outerIdx = ['.map(', '.forEach(', '.filter(']
    .map((tok) => src.indexOf(tok))
    .filter((i) => i !== -1);
  for (const idx of outerIdx) {
    const win = src.slice(idx + 1, idx + 180);
    if (
      win.includes('.find(') ||
      win.includes('.includes(') ||
      win.includes('.some(') ||
      win.includes('.filter(') ||
      win.includes('.indexOf(')
    ) {
      return true;
    }
  }
  return false;
}

function detectRecursionLinear(src) {
  // Linear-time check for function calling its own declared name
  const declRe = /\bfunction\s+(\w+)\s*\(/g;
  let match;
  while ((match = declRe.exec(src)) !== null) {
    const fnName = match[1];
    const afterHeader = src.indexOf(')', match.index);
    if (afterHeader !== -1 && src.slice(afterHeader).includes(`${fnName}(`)) {
      return true;
    }
  }
  return false;
}

export function analyzeCodeMetrics(code = '', testResults = [], totalRuntimeMs = 0) {
  const src = String(code);
  const lines = src.split('\n').filter((l) => l.trim() && !l.trim().startsWith('//'));
  const loopMatches = src.match(/\b(for|while)\s*\(/g) || [];
  const hasNestedLoop = detectNestedLoopLinear(src);
  const hasHashStructure = /\b(new\s+Map|new\s+Set|\{\s*\})\b/.test(src);
  const hasRecursion = detectRecursionLinear(src);
  const hasSort = /\.sort\s*\(/.test(src);

  let estimatedTime = 'O(n)';
  let notes = 'Single linear pass structure detected.';
  if (hasNestedLoop) {
    estimatedTime = 'O(n^2)';
    notes = 'Nested iteration detected; consider a hash Map/Set if input grows large.';
  } else if (hasSort) {
    estimatedTime = 'O(n log n)';
    notes = 'Dominated by sorting step.';
  } else if (hasRecursion && /memo|cache|Map/i.test(src)) {
    estimatedTime = 'O(n) amortized';
    notes = 'Recursive approach with memoization detected.';
  } else if (hasRecursion) {
    estimatedTime = 'O(2^n) / recursive depth';
    notes = 'Unmemoized recursion may grow steeply on large inputs.';
  } else if (loopMatches.length === 0 && !/\.map|\.reduce|\.filter/.test(src)) {
    estimatedTime = 'O(1)';
    notes = 'Constant-time direct logic.';
  } else if (hasHashStructure) {
    estimatedTime = 'O(n)';
    notes = 'Uses hash-based lookup for efficient linear-time execution.';
  }

  const estimatedSpace =
    hasHashStructure ||
    src.includes('.map(') ||
    src.includes('.filter(') ||
    (src.includes('[') && src.includes(']'))
      ? 'O(n)'
      : 'O(1)';

  // Code quality heuristics (0..100)
  let quality = 55;
  if (lines.length >= 6 && lines.length <= 75) quality += 15;
  if (/\b(const|let)\b/.test(src) && !/\bvar\b/.test(src)) quality += 10;
  if (/if\s*\(/.test(src)) quality += 10;
  if (/\/\//.test(src) || /\/\*/.test(src)) quality += 5;
  if (hasNestedLoop) quality -= 10;
  if (src.includes('console.log(')) quality -= 5;
  quality = Math.max(20, Math.min(100, quality));

  // Error handling heuristics
  const hasGuards = /throw\s+new\s+\w*Error|if\s*\(!|typeof\s+\w+\s*!==|Array\.isArray/.test(src);
  const edgeTests = testResults.filter((t) => t.isEdgeCase);
  const edgePassed = edgeTests.filter((t) => t.passed).length;
  const edgeRatio = edgeTests.length > 0 ? edgePassed / edgeTests.length : 1;
  const errorHandling = Math.round((hasGuards ? 45 : 15) + edgeRatio * 55);

  // Independence check: guard against hardcoded return literals with zero logic
  const passedCount = testResults.filter((t) => t.passed).length;
  const passRatio = testResults.length > 0 ? passedCount / testResults.length : 0;
  const looksStubbed =
    lines.length <= 3 && passRatio < 1;
  const hardcodeReturn = /return\s+(\[|\{|'|"|\d)/.test(src) && loopMatches.length === 0 && !/\.map|\.filter|\.reduce|if\s*\(/.test(src);
  let independentImplementation = Math.round(passRatio * 75 + (hasGuards ? 15 : 0) + (lines.length >= 5 ? 10 : 0));
  if (looksStubbed) independentImplementation = Math.min(independentImplementation, 25);
  if (hardcodeReturn && passRatio < 0.9) independentImplementation = Math.min(independentImplementation, 30);

  return {
    complexityReport: {
      estimatedTime,
      estimatedSpace,
      runtimeMs: Number(totalRuntimeMs.toFixed(2)),
      notes,
    },
    codeQuality: quality,
    errorHandling: Math.min(100, errorHandling),
    independentImplementation: Math.min(100, Math.max(0, independentImplementation)),
  };
}
