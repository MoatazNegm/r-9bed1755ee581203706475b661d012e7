# Task: an emptied part that was never bought is not a debt

A record holds parts that are bought from outside. Money is owed for a part only once it was **bought**. Other records may take units of a
part, also before it is bought. When they take all its units, the part's stage becomes `'EMPTY'`, and the stage it had before is stored in
`beforeEmpty`. Today every `'EMPTY'` part is counted as a debt, also one that was never bought. Write the reading that puts this right.
`CONTRACT.md` explains the fields and has samples. Change only `lib/emptied.js`.

## 1. `paidPartIds(payments)`
- `payments` is not an array: return `null` (the payments are not known).
- Otherwise a `Set` of part ids **as text**: every part whose shares add up to more than 0.004, or to less than -0.004.
- The shares of one part are added over all payments (`'7'` and `7` are the same part). Skip a payment or a share that is no plain object,
  `shares` that is no array, and a share whose `partId` is missing, `null` or `''`.

## 2. `owedStage(part, stage, kept, paid)`
Returns the stage to count with: either `stage` itself, or the part's `beforeEmpty` exactly as stored. It returns `beforeEmpty` only when **all** of these hold:
- `stage` is exactly `'EMPTY'`, `part` is a plain object, and `paid` was given (it is not `null` or missing);
- `beforeEmpty` is text and, in capital letters, one of `VOID`, `NEW`, `ASKED`, `QUOTED`, `CHOSEN` (the stages before a purchase);
- there is **no sign of a purchase**. Each of these is a sign:
  - `billNo` has any text besides blanks (a number counts as text, also 0);
  - `keptAtClose` is set (truthy);
  - `arrivedQty` is above 0;
  - `releasedQty` is more than 0.0004 above the units the kept records account for. That is the sum of `quantity` (each from 0 up) over the rows of
    `kept` whose `fromPart` is this part's id, compared as text. A part without an id has no such rows;
  - `paid` holds the part's id, as text.

In every other case return `stage`. Nothing is guessed: when the data does not clearly say "never bought", the debt stays.
Units that were used (`usedQty` above 0) or that other records took (`lentQty` above 0) are **not** a sign: units can be used and taken before a purchase.

## Odd data
Stored values can be any JSON value. A quantity or an amount counts when it is a finite number or text that is one (`'2'`); everything else
counts as 0. `kept` may be missing or no array (then there are no rows); rows that are no plain object are skipped. Nothing throws for JSON data.

## Rules
- Change no argument. Stored data is customer data: nothing is deleted or rewritten, here or by a caller because of your code.
- No dependencies, no other exports needed. Keep it short and plain.
- Add your own tests under `test/`: each rule above, each sign alone, and the samples of the contract. `npm test` must pass.

## Done when
`npm test` passes and both functions do what is written here. We run more tests of our own.
