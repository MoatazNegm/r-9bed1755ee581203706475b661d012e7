import test from 'node:test';
import assert from 'node:assert/strict';
import { owedStage, paidPartIds } from '../lib/emptied.js';

test('a part that is not emptied reads its stage', () => {
    assert.equal(owedStage({ id: 'a', stage: 'ORDERED', quantity: 3 }, 'ORDERED', [], new Set()), 'ORDERED');
});
test('an emptied part that was bought stays a debt', () => {
    assert.equal(owedStage({ id: 'a', stage: 'EMPTY', beforeEmpty: 'ORDERED', billNo: 'B-1' }, 'EMPTY', [], new Set()), 'EMPTY');
});
test('unknown payments', () => {
    assert.equal(paidPartIds(undefined), null);
});
