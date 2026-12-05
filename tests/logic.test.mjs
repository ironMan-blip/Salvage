import assert from 'node:assert/strict';
import { parseSms, ladderStep, pricePerUnit, bestMatch } from '../docs/logic.js';

assert.deepEqual(parseSms('TOMATO 300KG B'), { ok: true, food: 'tomato', qty: 300, grade: 'B', hours: 72 });
assert.deepEqual(parseSms('yogurt 40 cup a 2d'), { ok: true, food: 'yogurt', qty: 40, grade: 'A', hours: 48 });
assert.deepEqual(parseSms('টমেটো ৩০০কেজি C'), { ok: true, food: 'tomato', qty: 300, grade: 'C', hours: 72 });
assert.equal(parseSms('PIZZA 3KG').error, 'food');
assert.equal(parseSms('TOMATO').error, 'qty');
assert.equal(parseSms('TOMATO 0KG').error, 'qty');
assert.equal(parseSms('').ok, false);

assert.equal(ladderStep(72).id, 'full');
assert.equal(ladderStep(30).id, 'markdown');
assert.equal(ladderStep(12).id, 'processor');
assert.equal(ladderStep(5).id, 'restaurant');
assert.equal(ladderStep(2).id, 'foodbank');
assert.equal(ladderStep(0).id, 'compost');   // past use-by: never sold
assert.equal(ladderStep(-3).id, 'compost');

assert.equal(pricePerUnit('tomato', 'A', 72), 40);
assert.equal(pricePerUnit('yogurt', 'A', 40), 42); // 30% off 60
assert.equal(pricePerUnit('tomato', 'B', 2), 0);   // food bank is free

const buyers = [
  { id: 1, type: 'processor', km: 12 }, { id: 2, type: 'processor', km: 4 },
  { id: 3, type: 'restaurant', km: 1 }, { id: 4, type: 'foodbank', km: 3 },
];
assert.equal(bestMatch(buyers, 20).id, 2);
assert.equal(bestMatch(buyers, 6).id, 3);
assert.equal(bestMatch(buyers, 1).id, 4);
assert.equal(bestMatch(buyers, 0), null);
console.log('logic ok');
