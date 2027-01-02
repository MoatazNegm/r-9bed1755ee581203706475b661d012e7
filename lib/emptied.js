// The stage a part reads when its debt is counted. See TASK.md and CONTRACT.md.

const BEFORE_PURCHASE = new Set(['VOID', 'NEW', 'ASKED', 'QUOTED', 'CHOSEN']);
const NOISE = 1e-9; // binary rounding of decimal sums

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// A stored value as a number; anything that is not a finite one counts as 0.
const num = (v) => {
    const n = typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? Number(v) : 0;
    return Number.isFinite(n) ? n : 0;
};

// A stored value as text; null when there is none, or it cannot be read as text.
const text = (v) => {
    if (v === undefined || v === null) return null;
    try {
        return String(v);
    } catch {
        return null;
    }
};

// The ids of the parts that hold money, as text. null when the payments are not known.
export const paidPartIds = (payments) => {
    if (!Array.isArray(payments)) return null;
    const sums = new Map();
    for (const payment of payments) {
        if (!isObject(payment) || !Array.isArray(payment.shares)) continue;
        for (const share of payment.shares) {
            if (!isObject(share)) continue;
            const id = text(share.partId);
            if (id === null || id === '') continue;
            sums.set(id, (sums.get(id) ?? 0) + num(share.amount));
        }
    }
    return new Set([...sums.keys()].filter((id) => Math.abs(sums.get(id)) > 0.004 + NOISE));
};

// Released units that the kept records do not account for are a sign of a purchase.
const releasedBeyondKept = (released, id, kept) => {
    let left = released;
    if (id !== null && id !== '' && Array.isArray(kept)) {
        for (const row of kept) {
            if (isObject(row) && text(row.fromPart) === id) left -= Math.max(0, num(row.quantity));
        }
    }
    return left > 0.0004 + NOISE;
};

const hasBill = (billNo) => billNo !== undefined && billNo !== null && text(billNo)?.trim() !== '';

// An emptied part that was never bought reads the stage it had before.
export const owedStage = (part, stage, kept, paid) => {
    if (stage !== 'EMPTY' || !isObject(part) || paid === undefined || paid === null) return stage;
    const before = part.beforeEmpty;
    if (typeof before !== 'string' || !BEFORE_PURCHASE.has(before.toUpperCase())) return stage;
    const id = text(part.id);
    const bought = hasBill(part.billNo)
        || Boolean(part.keptAtClose)
        || num(part.arrivedQty) > 0
        || releasedBeyondKept(num(part.releasedQty), id, kept)
        || (id !== null && paid.has(id));
    return bought ? stage : before;
};
