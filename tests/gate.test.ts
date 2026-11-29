import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFrameGate } from '../src/gpu/dust/gate';

test('frame gate holds new work back until the GPU has finished earlier frames', async () => {
  const finish: (() => void)[] = [];
  const gate = createFrameGate(2, () => new Promise<void>((resolve) => finish.push(resolve)));
  assert.equal(gate.open(), true);
  gate.submitted();
  assert.equal(gate.open(), true);
  gate.submitted();
  assert.equal(gate.open(), false, 'two frames are still in flight');
  finish[0]!();
  await new Promise((r) => setImmediate(r));
  assert.equal(gate.open(), true);
});

test('frame gate does not stay shut if the completion signal fails', async () => {
  const gate = createFrameGate(1, () => Promise.reject(new Error('device lost')));
  gate.submitted();
  await new Promise((r) => setImmediate(r));
  assert.equal(gate.open(), true);
});
