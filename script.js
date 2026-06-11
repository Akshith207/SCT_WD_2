/**
 * Calculator
 * Vanilla JS — handles input, evaluation, keyboard, history, theme toggle, and errors.
 */
(() => {
  'use strict';

  // ---------- DOM ----------
  const display = document.getElementById('display');
  const historyEl = document.getElementById('history');
  const buttons = document.querySelectorAll('.btn');
  const themeToggle = document.getElementById('themeToggle');

  // ---------- State ----------
  let expression = '';         // current expression as a JS-evaluable string
  let justEvaluated = false; // true right after pressing =
  const history = [];        // last few calculations
  const MAX_HISTORY = 5;

  const OPERATORS = ['+', '-', '*', '/'];

  // ---------- Theme ----------
  function initTheme() {
    const saved = localStorage.getItem('calc-theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    setTheme(theme);
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('calc-theme', theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    setTheme(next);
  }

  themeToggle.addEventListener('click', toggleTheme);

  // ---------- Display helpers ----------
  function render() {
    display.classList.remove('error');
    display.textContent = formatForDisplay(expression || '0');
    // Auto-scroll to the right for long expressions
    display.scrollLeft = display.scrollWidth;
  }

  function formatForDisplay(str) {
    return str.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−');
  }

  function showError() {
    display.classList.add('error');
    display.textContent = 'Error';
    expression = '';
    justEvaluated = true;
  }

  function renderHistory() {
    historyEl.innerHTML = history
      .slice(-MAX_HISTORY)
      .map(h => `<div>${formatForDisplay(h.expr)} = <strong>${h.result}</strong></div>`)
      .join('');
    historyEl.scrollTop = historyEl.scrollHeight;
  }

  // ---------- Input handlers ----------
  function inputValue(val) {
    const isOperator = OPERATORS.includes(val);
    const lastChar = expression.slice(-1);

    // Starting fresh after evaluation
    if (justEvaluated) {
      if (isOperator || val === '%') {
        // chain from previous result (already in expression)
      } else {
        expression = '';
      }
      justEvaluated = false;
    }

    if (isOperator) {
      if (expression === '' && val !== '-') return; // can't start with +,*,/
      if (OPERATORS.includes(lastChar)) {
        // replace trailing operator (prevent multiple operators)
        expression = expression.slice(0, -1) + val;
      } else {
        expression += val;
      }
    } else if (val === '.') {
      // only one decimal per current number segment
      const segments = expression.split(/[+\-*/%]/);
      const current = segments[segments.length - 1];
      if (current.includes('.')) return;
      if (current === '') expression += '0';
      expression += '.';
    } else if (val === '%') {
      if (expression === '' || OPERATORS.includes(lastChar) || lastChar === '%') return;
      expression += '%';
    } else {
      // digit
      expression += val;
    }

    render();
  }

  function backspace() {
    if (justEvaluated) {
      expression = '';
      justEvaluated = false;
    } else {
      expression = expression.slice(0, -1);
    }
    render();
  }

  function clearAll() {
    expression = '';
    justEvaluated = false;
    render();
  }

  // ---------- Evaluation ----------
  function evaluate() {
    if (!expression) return;

    // Don't evaluate if expression ends with an operator
    if (OPERATORS.includes(expression.slice(-1))) return;

    try {
      // Convert percentages: replace "N%" with "(N/100)"
      const safe = expression.replace(/(\d+\.?\d*)%/g, '($1/100)');

      // Whitelist characters to keep eval-safe
      if (!/^[\d+\-*/().\s]+$/.test(safe)) throw new Error('Invalid');

      // eslint-disable-next-line no-new-func
      const result = Function('"use strict"; return (' + safe + ')')();

      if (typeof result !== 'number' || !isFinite(result)) {
        // Covers division by zero (Infinity) and NaN
        showError();
        return;
      }

      const rounded = Math.round((result + Number.EPSILON) * 1e10) / 1e10;
      const resultStr = String(rounded);

      history.push({ expr: expression, result: resultStr });
      if (history.length > MAX_HISTORY) history.shift();
      renderHistory();

      expression = resultStr;
      justEvaluated = true;
      render();
    } catch {
      showError();
    }
  }

  // ---------- Wiring buttons ----------
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      flash(btn);
      const action = btn.dataset.action;
      const value = btn.dataset.value;
      if (action === 'clear') clearAll();
      else if (action === 'back') backspace();
      else if (action === 'equals') evaluate();
      else if (value !== undefined) inputValue(value);
    });
  });

  function flash(btn) {
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 100);
  }

  // ---------- Keyboard support ----------
  document.addEventListener('keydown', (e) => {
    const k = e.key;
    if (/^[0-9]$/.test(k)) { pressByValue(k); }
    else if (k === '.') { pressByValue('.'); }
    else if (['+', '-', '*', '/'].includes(k)) { pressByValue(k); }
    else if (k === '%') { pressByValue('%'); }
    else if (k === 'Enter' || k === '=') { e.preventDefault(); pressByAction('equals'); }
    else if (k === 'Backspace') { pressByAction('back'); }
    else if (k === 'Escape') { pressByAction('clear'); }
  });

  function pressByValue(v) {
    const btn = document.querySelector(`.btn[data-value="${cssEscape(v)}"]`);
    if (btn) btn.click();
  }
  function pressByAction(a) {
    const btn = document.querySelector(`.btn[data-action="${a}"]`);
    if (btn) btn.click();
  }
  function cssEscape(v) { return v.replace(/(["\\])/g, '\\$1'); }

  // ---------- Init ----------
  initTheme();
  render();
})();
