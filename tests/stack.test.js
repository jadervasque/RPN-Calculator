const assert = require('assert');

(async () => {
  const { RpnEngine } = await import('../rpn-engine.js');

  const engine = new RpnEngine();
  engine.push(10);
  engine.push(5);
  const addResult = engine.binary((a, b) => a + b);
  assert.strictEqual(addResult.result, 15, 'Soma básica deve funcionar');

  engine.push(9);
  const sqrtResult = engine.unary((value) => Math.sqrt(value));
  assert.strictEqual(sqrtResult.result, 3, 'Raiz quadrada deve funcionar');

  engine.push(2);
  engine.push(8);
  const powResult = engine.binary((a, b) => Math.pow(a, b));
  assert.strictEqual(powResult.result, 256, 'Potenciação deve funcionar');

  console.log('✅ Testes básicos do motor RPN passaram.');
})().catch((error) => {
  console.error('❌ Falha nos testes do motor RPN.', error);
  process.exit(1);
});
