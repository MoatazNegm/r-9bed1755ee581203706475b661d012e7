# Contract: lib/emptied.js

```
paidPartIds(payments: any) -> Set<string> | null
owedStage(part: any, stage: any, kept: any, paid: Set<string> | null | undefined) -> any   // `stage`, or part.beforeEmpty
```

## Who calls them
Every list of debts asks `owedStage` for each part, often thousands of times, with one `paidPartIds` result for the whole list. A caller that
has no payments at hand passes no `paid` and must get `stage` back. A part that reads `VOID`, `NEW`, `ASKED`, `QUOTED` or `CHOSEN` is not counted;
any other stage is counted with all its units, those taken by other records included.
`stage` comes from the caller and is mostly `part.stage`; for some old data the caller has corrected it. So ask `stage`, never `part.stage`.

## Fields of a part (all may be missing)
| field | meaning |
|---|---|
| `id` | text or number |
| `stage`, `beforeEmpty` | the stage now, and the one before the part was emptied. Old data has no `beforeEmpty` |
| `billNo` | the number of the purchase |
| `quantity`, `lentQty`, `usedQty` | units held, taken by other records, used |
| `arrivedQty` | units that arrived on the present purchase |
| `releasedQty` | units that arrived earlier and were given free, in total over all purchases |
| `keptAtClose` | `true` on a part that stays owed after its record was closed |

`kept`: records of earlier purchases that stay owed by themselves: `[{ fromPart, quantity }]`. They are counted elsewhere, so the units they hold must not make the part itself a debt.
`payments`: `[{ shares: [{ partId, amount }] }]`. An `amount` below 0 is money that came back.

## Samples
`E` stands for `{ id: 'a', stage: 'EMPTY', beforeEmpty: 'CHOSEN', quantity: 0, lentQty: 3 }`, `none` for `new Set()`.

| call | result |
|---|---|
| `owedStage(E, 'EMPTY', [], none)` | `'CHOSEN'` |
| `owedStage({ ...E, usedQty: 1 }, 'EMPTY', [], none)` | `'CHOSEN'` |
| `owedStage({ ...E, beforeEmpty: 'ORDERED' }, 'EMPTY', [], none)` | `'EMPTY'` |
| `owedStage({ ...E, beforeEmpty: undefined }, 'EMPTY', [], none)` | `'EMPTY'` |
| `owedStage({ ...E, billNo: 'B-1' }, 'EMPTY', [], none)` | `'EMPTY'` |
| `owedStage({ ...E, arrivedQty: 1 }, 'EMPTY', [], none)` | `'EMPTY'` |
| `owedStage({ ...E, releasedQty: 1 }, 'EMPTY', [], none)` | `'EMPTY'` |
| `owedStage({ ...E, releasedQty: 1 }, 'EMPTY', [{ fromPart: 'a', quantity: 1 }], none)` | `'CHOSEN'` |
| `owedStage(E, 'EMPTY', [], new Set(['a']))` | `'EMPTY'` |
| `owedStage(E, 'EMPTY', [])` | `'EMPTY'` |
| `owedStage(E, 'CHOSEN', [], none)` | `'CHOSEN'` |
| `owedStage(E, 'ORDERED', [], none)` | `'ORDERED'` |
| `paidPartIds([{ shares: [{ partId: 7, amount: 50 }] }, { shares: [{ partId: '7', amount: -50 }, { partId: 'b', amount: '20' }] }])` | `Set { 'b' }` |
| `paidPartIds(undefined)` | `null` |
