// The stage a part reads when its debt is counted. See TASK.md and CONTRACT.md.

// To write: the ids of the parts that hold money, as text. null when the payments are not known.
export const paidPartIds = (payments) => (Array.isArray(payments) ? new Set() : null);

// To write: an emptied part that was never bought reads the stage it had before.
export const owedStage = (part, stage, kept, paid) => stage;
