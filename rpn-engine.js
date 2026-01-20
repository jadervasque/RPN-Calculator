export class RpnEngine {
  constructor(initialStack = []) {
    this.stack = Array.isArray(initialStack) ? [...initialStack] : [];
  }

  push(value) {
    this.stack.push(value);
  }

  clear() {
    this.stack = [];
  }

  ensure(count) {
    return this.stack.length >= count;
  }

  pop() {
    return this.stack.pop();
  }

  peek() {
    return this.stack.at(-1);
  }

  swap() {
    if (!this.ensure(2)) return false;
    const b = this.pop();
    const a = this.pop();
    this.stack.push(b, a);
    return true;
  }

  dup() {
    if (!this.ensure(1)) return false;
    this.stack.push(this.peek());
    return true;
  }

  drop() {
    if (!this.ensure(1)) return false;
    this.pop();
    return true;
  }

  rotateUp() {
    if (!this.ensure(2)) return false;
    const top = this.pop();
    this.stack.unshift(top);
    return true;
  }

  rotateDown() {
    if (!this.ensure(2)) return false;
    const bottom = this.stack.shift();
    this.push(bottom);
    return true;
  }

  binary(operation) {
    if (!this.ensure(2)) return null;
    const b = this.pop();
    const a = this.pop();
    const result = operation(a, b);
    this.push(result);
    return { a, b, result };
  }

  unary(operation) {
    if (!this.ensure(1)) return null;
    const value = this.pop();
    const result = operation(value);
    this.push(result);
    return { value, result };
  }
}
