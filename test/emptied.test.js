import test from 'node:test';
import assert from 'node:assert/strict';
import { owedStage, paidPartIds } from '../lib/emptied.js';

const E = Object.freeze({ id: 'a', stage: 'EMPTY', beforeEmpty: 'CHOSEN', quantity: 0, lentQty: 3 });
const none = new Set();
const read = (more, kept = [], paid = none) => owedStage({ ...E, ...more }, 'EMPTY', kept, paid);
const shares = (...list) => [{ shares: list }];

test('payments that are not a list are not known', () => {
    for (const odd of [undefined, null, {}, 'x', 5]) assert.equal(paidPartIds(odd), null);
    assert.deepEqual(paidPartIds([]), new Set());
});

test('shares are added per part over all payments, ids as text', () => {
    const payments = [
        { shares: [{ partId: 7, amount: 50 }] },
        { shares: [{ partId: '7', amount: -50 }, { partId: 'b', amount: '20' }] },
    ];
    assert.deepEqual(paidPartIds(payments), new Set(['b']));
});

test('a part holds money above 0.004 or below -0.004', () => {
    const got = paidPartIds(shares(
        { partId: 'at', amount: 0.004 },
        { partId: 'low', amount: -0.004 },
        { partId: 'noise', amount: 100.004 },
        { partId: 'noise', amount: -100 },
        { partId: 'up', amount: 0.005 },
        { partId: 'down', amount: '-0.005' },
        { partId: 0, amount: 1 },
    ));
    assert.deepEqual(got, new Set(['up', 'down', '0']));
});

test('odd payments, shares and amounts are skipped or count as 0', () => {
    assert.deepEqual(paidPartIds([null, 1, 'x', [], {}, { shares: 'x' }, { shares: {} }]), new Set());
    assert.deepEqual(paidPartIds(shares(
        null, 'x', [], {},
        { amount: 5 }, { partId: null, amount: 5 }, { partId: '', amount: 5 },
        { partId: { toString: 1 }, amount: 5 },
        { partId: 'c', amount: 'ten' }, { partId: 'd', amount: true }, { partId: 'e', amount: [5] },
    )), new Set());
});

test('an emptied part with no sign of a purchase reads the stage before, as stored', () => {
    for (const before of ['VOID', 'NEW', 'ASKED', 'QUOTED', 'CHOSEN', 'chosen', 'Asked']) {
        assert.equal(read({ beforeEmpty: before }), before);
    }
    assert.equal(read({ usedQty: 1 }), 'CHOSEN');
});

test('another stage before, or none, keeps the debt', () => {
    for (const before of ['ORDERED', undefined, null, '', ' NEW', 5, ['NEW']]) {
        assert.equal(read({ beforeEmpty: before }), 'EMPTY');
    }
});

test('only the stage EMPTY of a plain object with given payments changes', () => {
    for (const stage of ['CHOSEN', 'ORDERED', 'empty', undefined, null]) {
        assert.equal(owedStage(E, stage, [], none), stage);
    }
    assert.equal(owedStage({ ...E, stage: 'ORDERED' }, 'EMPTY', [], none), 'CHOSEN');
    for (const part of [null, undefined, 'x', 5, []]) assert.equal(owedStage(part, 'EMPTY', [], none), 'EMPTY');
    assert.equal(owedStage(E, 'EMPTY', []), 'EMPTY');
    assert.equal(owedStage(E, 'EMPTY', [], null), 'EMPTY');
});

test('sign: a bill number', () => {
    for (const billNo of ['B-1', ' x ', 0, 12]) assert.equal(read({ billNo }), 'EMPTY');
    for (const billNo of ['', '   ', null, undefined]) assert.equal(read({ billNo }), 'CHOSEN');
});

test('sign: kept at close', () => {
    assert.equal(read({ keptAtClose: true }), 'EMPTY');
    assert.equal(read({ keptAtClose: false }), 'CHOSEN');
});

test('sign: arrived units', () => {
    for (const arrivedQty of [1, '2', 0.0001]) assert.equal(read({ arrivedQty }), 'EMPTY');
    for (const arrivedQty of [0, -1, 'x', true, null]) assert.equal(read({ arrivedQty }), 'CHOSEN');
});

test('sign: released units beyond the kept records', () => {
    assert.equal(read({ releasedQty: 1 }), 'EMPTY');
    assert.equal(read({ releasedQty: '1' }), 'EMPTY');
    assert.equal(read({ releasedQty: 0.0004 }), 'CHOSEN');
    assert.equal(read({ releasedQty: 0.0005 }), 'EMPTY');
    assert.equal(read({ releasedQty: 1 }, [{ fromPart: 'a', quantity: 1 }]), 'CHOSEN');
    assert.equal(read({ releasedQty: 3 }, [{ fromPart: 'a', quantity: 1 }, { fromPart: 'a', quantity: '2' }]), 'CHOSEN');
    assert.equal(read({ releasedQty: 2 }, [{ fromPart: 'a', quantity: 1 }]), 'EMPTY');
    assert.equal(read({ releasedQty: 1 }, [{ fromPart: 'b', quantity: 1 }]), 'EMPTY');
    assert.equal(read({ releasedQty: 1 }, [{ fromPart: 'a', quantity: 1 }, { fromPart: 'a', quantity: -5 }]), 'CHOSEN');
    assert.equal(read({ id: 7, releasedQty: 1 }, [{ fromPart: '7', quantity: 1 }]), 'CHOSEN');
});

test('a part without an id has no kept rows, and odd rows are skipped', () => {
    const rows = [{ quantity: 1 }, { fromPart: null, quantity: 1 }, { fromPart: undefined, quantity: 1 }];
    assert.equal(read({ id: undefined, releasedQty: 1 }, rows), 'EMPTY');
    assert.equal(read({ id: null, releasedQty: 1 }, rows), 'EMPTY');
    assert.equal(read({ releasedQty: 1 }, [null, 1, 'x', [], { fromPart: { toString: 1 }, quantity: 1 }]), 'EMPTY');
    for (const kept of [undefined, null, {}, 'x']) {
        assert.equal(owedStage({ ...E, releasedQty: 1 }, 'EMPTY', kept, none), 'EMPTY');
        assert.equal(owedStage(E, 'EMPTY', kept, none), 'CHOSEN');
    }
});

test('sign: the part holds money', () => {
    assert.equal(read({}, [], new Set(['a'])), 'EMPTY');
    assert.equal(read({ id: 7 }, [], new Set(['7'])), 'EMPTY');
    assert.equal(read({}, [], new Set(['b'])), 'CHOSEN');
});

test('the samples of the contract', () => {
    assert.equal(owedStage(E, 'EMPTY', [], none), 'CHOSEN');
    assert.equal(read({ usedQty: 1 }), 'CHOSEN');
    assert.equal(read({ beforeEmpty: 'ORDERED' }), 'EMPTY');
    assert.equal(read({ beforeEmpty: undefined }), 'EMPTY');
    assert.equal(read({ billNo: 'B-1' }), 'EMPTY');
    assert.equal(read({ arrivedQty: 1 }), 'EMPTY');
    assert.equal(read({ releasedQty: 1 }), 'EMPTY');
    assert.equal(read({ releasedQty: 1 }, [{ fromPart: 'a', quantity: 1 }]), 'CHOSEN');
    assert.equal(read({}, [], new Set(['a'])), 'EMPTY');
    assert.equal(owedStage(E, 'EMPTY', []), 'EMPTY');
    assert.equal(owedStage(E, 'CHOSEN', [], none), 'CHOSEN');
    assert.equal(owedStage(E, 'ORDERED', [], none), 'ORDERED');
    assert.equal(paidPartIds(undefined), null);
});
