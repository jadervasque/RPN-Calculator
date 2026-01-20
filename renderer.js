import { RpnEngine } from './rpn-engine.js';

const app = document.getElementById('app');
const inputDisplay = document.getElementById('input-display');
const stackList = document.getElementById('stack-list');
const historyList = document.getElementById('history-list');
const statusBadge = document.getElementById('status');
const keypad = document.getElementById('keypad');
const clearStackBtn = document.getElementById('clear-stack');
const clearHistoryBtn = document.getElementById('clear-history');
const toggleKeypadBtn = document.getElementById('toggle-keypad');
const toggleOnTopBtn = document.getElementById('toggle-on-top');
const showAboutBtn = document.getElementById('show-about');
const aboutModal = document.getElementById('about-modal');
const closeAboutBtn = document.getElementById('close-about');
const modalBackdrop = aboutModal?.querySelector('.modal-backdrop');
const displayCard = document.querySelector('.display');

const STORAGE_KEY = 'rpn-calculator-state-v1';
const FIRST_RUN_KEY = 'rpn-calculator-first-run';

let engine = new RpnEngine();
let history = [];
let input = '';
let keypadVisible = true;
let fModeActive = false;
let errorTimeout;
let stackLift = true; // Controla se a próxima entrada empilha ou substitui X
let alwaysOnTop = false;

// Modal Sobre
const showAbout = () => {
  aboutModal?.classList.remove('hidden');
};

const hideAbout = () => {
  aboutModal?.classList.add('hidden');
};

showAboutBtn?.addEventListener('click', showAbout);
closeAboutBtn?.addEventListener('click', hideAbout);
modalBackdrop?.addEventListener('click', hideAbout);

// Mostrar modal na primeira execução
const checkFirstRun = () => {
  const hasRun = localStorage.getItem(FIRST_RUN_KEY);
  if (!hasRun) {
    showAbout();
    localStorage.setItem(FIRST_RUN_KEY, 'true');
  }
};

const triggerErrorEffect = () => {
  if (!displayCard) return;
  displayCard.classList.add('error');
  if (errorTimeout) clearTimeout(errorTimeout);
  errorTimeout = setTimeout(() => {
    displayCard.classList.remove('error');
  }, 380);
};

const setStatus = (message, tone = 'info') => {
  statusBadge.textContent = message;
  statusBadge.style.color = tone === 'warn' ? '#f5b657' : 'rgba(242, 245, 249, 0.7)';
  if (tone === 'warn') {
    triggerErrorEffect();
  }
};

const formatNumber = (value) => {
  if (Number.isNaN(value)) return 'Erro';
  if (!Number.isFinite(value)) return '∞';
  const text = value.toString();
  return text.replace('.', ',');
};

const parseInput = (value) => Number(value.replace(',', '.'));

const isNumericInput = (value) => /^-?\d+(?:[.,]\d+)?$/.test(value.trim());

const tokenizeExpression = (expression) => {
  const tokens = [];
  const sanitized = expression.replace(/\s+/g, '');
  let index = 0;
  let lastTokenType = 'operator';

  while (index < sanitized.length) {
    const char = sanitized[index];
    const next = sanitized[index + 1];

    if (/[0-9.,]/.test(char) || ((char === '-' || char === '+') && lastTokenType === 'operator' && /[0-9.,]/.test(next))) {
      let number = char;
      index += 1;
      while (index < sanitized.length && /[0-9.,]/.test(sanitized[index])) {
        number += sanitized[index];
        index += 1;
      }
      tokens.push({ type: 'number', value: parseInput(number) });
      lastTokenType = 'number';
      continue;
    }

    if ('+-*/^%'.includes(char)) {
      tokens.push({ type: 'operator', value: char });
      lastTokenType = 'operator';
      index += 1;
      continue;
    }

    if (char === '(' || char === ')') {
      tokens.push({ type: 'paren', value: char });
      lastTokenType = char === '(' ? 'operator' : 'number';
      index += 1;
      continue;
    }

    return null;
  }

  return tokens;
};

const evaluateExpression = (expression) => {
  const tokens = tokenizeExpression(expression);
  if (!tokens) return NaN;

  const output = [];
  const operators = [];
  const precedence = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3, '%': 4 };
  const rightAssoc = { '^': true };

  for (const token of tokens) {
    if (token.type === 'number') {
      output.push(token);
      continue;
    }

    if (token.type === 'operator') {
      while (operators.length) {
        const top = operators[operators.length - 1];
        if (top.type !== 'operator') break;
        const higher = precedence[top.value] > precedence[token.value];
        const same = precedence[top.value] === precedence[token.value];
        if (higher || (same && !rightAssoc[token.value])) {
          output.push(operators.pop());
        } else {
          break;
        }
      }
      operators.push(token);
      continue;
    }

    if (token.value === '(') {
      operators.push(token);
      continue;
    }

    if (token.value === ')') {
      while (operators.length && operators[operators.length - 1].value !== '(') {
        output.push(operators.pop());
      }
      if (!operators.length) return NaN;
      operators.pop();
    }
  }

  while (operators.length) {
    const op = operators.pop();
    if (op.type === 'paren') return NaN;
    output.push(op);
  }

  const stack = [];
  for (const token of output) {
    if (token.type === 'number') {
      stack.push(token.value);
      continue;
    }
    if (token.value === '%') {
      if (stack.length < 1) return NaN;
      stack.push(stack.pop() / 100);
      continue;
    }
    if (stack.length < 2) return NaN;
    const b = stack.pop();
    const a = stack.pop();
    switch (token.value) {
      case '+':
        stack.push(a + b);
        break;
      case '-':
        stack.push(a - b);
        break;
      case '*':
        stack.push(a * b);
        break;
      case '/':
        stack.push(a / b);
        break;
      case '^':
        stack.push(Math.pow(a, b));
        break;
      default:
        return NaN;
    }
  }

  return stack.length === 1 ? stack[0] : NaN;
};

const persistState = () => {
  const payload = { stack: engine.stack, history, input, keypadVisible };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
};

const restoreState = () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
  engine = new RpnEngine(Array.isArray(data.stack) ? data.stack : []);
    history = Array.isArray(data.history) ? data.history : [];
    input = typeof data.input === 'string' ? data.input : '';
    keypadVisible = typeof data.keypadVisible === 'boolean' ? data.keypadVisible : true;
  } catch (error) {
    console.warn('Falha ao restaurar estado', error);
  }
};

const updateDisplay = () => {
  const displayValue = input.length ? input : formatNumber(engine.peek() ?? 0);
  inputDisplay.textContent = displayValue;

  // RPN: pilha cresce de baixo para cima (X no topo, T na base)
  stackList.innerHTML = '';
  const labels = ['T', 'Z', 'Y', 'X'];
  const stackLen = engine.stack.length;
  
  // Mostrar no mínimo 4 posições, com os valores alinhados corretamente
  const displayCount = Math.max(4, stackLen);
  for (let i = 0; i < displayCount; i++) {
    const li = document.createElement('li');
    const stackIndex = stackLen - displayCount + i;
    const value = stackIndex >= 0 ? engine.stack[stackIndex] : 0;
    
    // Label: para os últimos 4 itens usa T/Z/Y/X, senão usa número
    let label;
    const posFromTop = displayCount - 1 - i;
    if (posFromTop < 4) {
      label = labels[3 - posFromTop];
    } else {
      label = `${posFromTop + 1}`;
    }
    
    li.innerHTML = `<strong>${label}</strong> • ${formatNumber(value)}`;
    stackList.appendChild(li);
  }

  historyList.innerHTML = '';
  history.forEach((entry) => {
    const li = document.createElement('li');
    li.innerHTML = `${entry.expression} = <strong>${formatNumber(entry.result)}</strong>`;
    historyList.appendChild(li);
  });

  persistState();
};

// RPN: entrada de dígito - se stackLift ativo, empilha primeiro
const enterNumber = (value) => {
  if (stackLift && engine.stack.length > 0) {
    engine.push(engine.peek()); // Duplica X antes de substituir
  }
  if (engine.stack.length === 0) {
    engine.push(value);
  } else {
    engine.stack[engine.stack.length - 1] = value;
  }
  stackLift = false;
  input = '';
};

const commitInput = () => {
  if (!input.length) return false;
  const value = isNumericInput(input) ? parseInput(input) : evaluateExpression(input);
  if (Number.isNaN(value)) {
    setStatus('Entrada inválida', 'warn');
    return false;
  }
  enterNumber(value);
  setStatus('Entrada aplicada');
  return true;
};

const ensureStack = (count) => {
  if (input.length) {
    commitInput();
  }
  if (!engine.ensure(count)) {
    setStatus('Itens insuficientes na pilha', 'warn');
    return false;
  }
  return true;
};

const addHistory = (expression, result) => {
  history.push({ expression, result, at: Date.now() });
  if (history.length > 50) {
    history.shift();
  }
};

const binaryOp = (symbol, operation) => {
  // Commit input primeiro se houver
  if (input.length) {
    if (!commitInput()) return;
  }
  if (!engine.ensure(2)) {
    setStatus('Itens insuficientes na pilha', 'warn');
    return;
  }
  const payload = engine.binary(operation);
  if (!payload) return;
  const { a, b, result } = payload;
  if (Number.isNaN(result) || !Number.isFinite(result)) {
    setStatus('Erro de cálculo', 'warn');
  }
  addHistory(`${formatNumber(a)} ${symbol} ${formatNumber(b)}`, result);
  setStatus('Operação aplicada');
  stackLift = true; // Após operação, próxima entrada empilha
  updateDisplay();
};

const unaryOp = (symbol, operation) => {
  // Commit input primeiro se houver
  if (input.length) {
    if (!commitInput()) return;
  }
  if (!engine.ensure(1)) {
    setStatus('Itens insuficientes na pilha', 'warn');
    return;
  }
  const payload = engine.unary(operation);
  if (!payload) return;
  const { value, result } = payload;
  if (Number.isNaN(result) || !Number.isFinite(result)) {
    setStatus('Erro de cálculo', 'warn');
  }
  addHistory(`${symbol}(${formatNumber(value)})`, result);
  setStatus('Operação aplicada');
  stackLift = true; // Após operação, próxima entrada empilha
  updateDisplay();
};

const toggleSign = () => {
  if (input.length) {
    input = input.startsWith('-') ? input.slice(1) : `-${input}`;
    updateDisplay();
    return;
  }
  if (!engine.ensure(1)) return;
  engine.stack[engine.stack.length - 1] *= -1;
  setStatus('Sinal invertido');
  // Não altera stackLift
  updateDisplay();
};

// RPN: ao digitar, se stackLift está ativo e já tem entrada, empilha primeiro
const appendDigit = (digit) => {
  if (input.length === 0 && stackLift && engine.stack.length > 0) {
    engine.push(engine.peek()); // Lift: duplica X
    stackLift = false;
  }
  if (input === '0' && digit !== ',') {
    input = digit;
  } else {
    input += digit;
  }
  updateDisplay();
};

const appendOperator = (operator) => {
  if (!input.length) return;
  const trimmed = input.trim();
  if (!trimmed.length) return;
  const last = trimmed.slice(-1);
  if ('+-*/^%'.includes(last)) {
    input = `${trimmed.slice(0, -1)}${operator}`;
  } else {
    input += operator;
  }
  updateDisplay();
};

const appendExpressionChar = (char) => {
  input += char;
  updateDisplay();
};

const appendDecimal = () => {
  if (input.length === 0 && stackLift && engine.stack.length > 0) {
    engine.push(engine.peek()); // Lift: duplica X
    stackLift = false;
  }
  if (!input.length) {
    input = '0,';
  } else if (!input.includes(',')) {
    input += ',';
  }
  updateDisplay();
};

// Backspace/DEL apaga último dígito ou limpa X se não há entrada
const backspace = () => {
  if (input.length) {
    input = input.slice(0, -1);
  }
  updateDisplay();
};

const clearAll = () => {
  engine.clear();
  history = [];
  input = '';
  stackLift = true;
  setStatus('Pilha e histórico limpos');
  updateDisplay();
};

// CLx - limpa X (entrada ou topo da pilha)
const clearEntry = () => {
  if (input.length) {
    input = '';
    setStatus('Entrada limpa');
  } else if (engine.stack.length > 0) {
    engine.stack[engine.stack.length - 1] = 0;
    setStatus('X limpo');
  }
  stackLift = false; // CLx desativa stack lift
  updateDisplay();
};

const clearStack = () => {
  engine.clear();
  setStatus('Pilha limpa');
  updateDisplay();
};

const clearHistory = () => {
  history = [];
  setStatus('Histórico limpo');
  updateDisplay();
};

const swap = () => {
  if (input.length) commitInput();
  if (!engine.ensure(2)) {
    setStatus('Itens insuficientes na pilha', 'warn');
    return;
  }
  engine.swap();
  setStatus('X↔Y');
  // Swap não altera stackLift
  updateDisplay();
};

const dup = () => {
  if (input.length) commitInput();
  if (!engine.ensure(1)) {
    setStatus('Itens insuficientes na pilha', 'warn');
    return;
  }
  engine.dup();
  setStatus('Item duplicado');
  stackLift = true;
  updateDisplay();
};

const drop = () => {
  if (input.length) {
    input = '';
    setStatus('Entrada limpa');
    updateDisplay();
    return;
  }
  if (!engine.ensure(1)) {
    setStatus('Pilha vazia', 'warn');
    return;
  }
  engine.drop();
  setStatus('Item removido');
  stackLift = true;
  updateDisplay();
};

const rotateUp = () => {
  if (input.length) commitInput();
  if (!engine.ensure(2)) {
    setStatus('Itens insuficientes na pilha', 'warn');
    return;
  }
  engine.rotateUp();
  setStatus('R↑');
  updateDisplay();
};

const rotateDown = () => {
  if (input.length) commitInput();
  if (!engine.ensure(2)) {
    setStatus('Itens insuficientes na pilha', 'warn');
    return;
  }
  engine.rotateDown();
  setStatus('R↓');
  updateDisplay();
};

const setKeypadVisible = (visible) => {
  keypadVisible = visible;
  app.classList.toggle('keypad-hidden', !visible);
  updateDisplay();
};

const handleAction = (action) => {
  switch (action) {
    case 'enter':
      // ENTER sempre empilha X (duplica)
      if (input.length) {
        commitInput(); // Coloca entrada em X
      }
      if (engine.ensure(1)) {
        engine.dup(); // Duplica X
        setStatus('ENTER');
      }
      stackLift = false; // Próxima entrada substitui X
      updateDisplay();
      break;
    case 'add':
      binaryOp('+', (a, b) => a + b);
      break;
    case 'subtract':
      binaryOp('-', (a, b) => a - b);
      break;
    case 'multiply':
      binaryOp('×', (a, b) => a * b);
      break;
    case 'divide':
      binaryOp('÷', (a, b) => a / b);
      break;
    case 'pow':
      binaryOp('^', (a, b) => Math.pow(a, b));
      break;
    case 'sqrt':
      unaryOp('√', (value) => Math.sqrt(value));
      break;
    case 'percent':
      unaryOp('%', (value) => value / 100);
      break;
    case 'toggle-sign':
      toggleSign();
      break;
    case 'decimal':
      appendDecimal();
      break;
    case 'swap':
      swap();
      break;
    case 'dup':
      dup();
      break;
    case 'drop':
      drop();
      break;
    case 'rotate-up':
      rotateUp();
      break;
    case 'rotate-down':
      rotateDown();
      break;
    case 'clear-all':
      clearAll();
      break;
    default:
      break;
  }
};

keypad.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;
  if (target.dataset.value) {
    appendDigit(target.dataset.value);
    return;
  }
  if (target.dataset.action) {
    handleAction(target.dataset.action);
  }
});

clearStackBtn.addEventListener('click', clearStack);
clearHistoryBtn.addEventListener('click', clearHistory);
toggleKeypadBtn.addEventListener('click', () => setKeypadVisible(!keypadVisible));

// Always on top toggle
const updateOnTopButton = (isOnTop) => {
  alwaysOnTop = isOnTop;
  toggleOnTopBtn.classList.toggle('active', isOnTop);
  toggleOnTopBtn.title = isOnTop ? 'Desativar sempre no topo' : 'Sempre no topo';
};

toggleOnTopBtn.addEventListener('click', async () => {
  if (window.electronAPI) {
    const newState = await window.electronAPI.toggleAlwaysOnTop();
    updateOnTopButton(newState);
    setStatus(newState ? 'Sempre no topo' : 'Normal');
  }
});

// Receber estado inicial do main process
if (window.electronAPI) {
  window.electronAPI.getAlwaysOnTop().then(updateOnTopButton);
  window.electronAPI.onAlwaysOnTopChanged(updateOnTopButton);
}

window.addEventListener('keydown', (event) => {
  // Ctrl+T para always on top
  if (event.ctrlKey && event.key.toLowerCase() === 't') {
    event.preventDefault();
    if (window.electronAPI) {
      window.electronAPI.toggleAlwaysOnTop().then(updateOnTopButton);
    }
    return;
  }

  if (fModeActive && event.key === 'Backspace') {
    event.preventDefault();
    clearAll();
    fModeActive = false;
    return;
  }

  if (event.key >= '0' && event.key <= '9') {
    appendDigit(event.key);
    fModeActive = false;
    return;
  }

  if (event.key === ',' || event.key === '.') {
    appendDecimal();
    fModeActive = false;
    return;
  }

  if (event.key === '(' || event.key === ')') {
    appendExpressionChar(event.key);
    fModeActive = false;
    return;
  }

  switch (event.key) {
    case 'Enter':
      handleAction('enter');
      fModeActive = false;
      break;
    case '+':
      handleAction('add');
      fModeActive = false;
      break;
    case '-':
      if (input.length === 0 && !engine.ensure(2)) {
        // Começa número negativo se pilha insuficiente
        if (stackLift && engine.stack.length > 0) {
          engine.push(engine.peek());
          stackLift = false;
        }
        input = '-';
        updateDisplay();
      } else {
        handleAction('subtract');
      }
      fModeActive = false;
      break;
    case '*':
      handleAction('multiply');
      fModeActive = false;
      break;
    case '/':
      handleAction('divide');
      fModeActive = false;
      break;
    case '^':
      handleAction('pow');
      fModeActive = false;
      break;
    case '%':
      handleAction('percent');
      fModeActive = false;
      break;
    case 'w':
    case 'W':
      handleAction('swap');
      fModeActive = false;
      break;
    case 'r':
    case 'R':
      handleAction('sqrt');
      fModeActive = false;
      break;
    case 'c':
    case 'C':
      handleAction('toggle-sign');
      fModeActive = false;
      break;
    case 'Backspace':
    case 'Delete':
      backspace();
      fModeActive = false;
      break;
    case 'Escape':
      event.preventDefault();
      clearEntry();
      fModeActive = false;
      break;
    case 'ArrowUp':
      rotateUp();
      fModeActive = false;
      break;
    case 'ArrowDown':
      rotateDown();
      fModeActive = false;
      break;
    case 'f':
    case 'F':
      fModeActive = true;
      setStatus('Função secundária');
      break;
    case "'":
      // Toggle always on top
      if (window.electronAPI) {
        window.electronAPI.toggleAlwaysOnTop().then(updateOnTopButton);
      }
      fModeActive = false;
      break;
    default:
      fModeActive = false;
      break;
  }
});

restoreState();
setKeypadVisible(keypadVisible);
updateDisplay();
checkFirstRun();
