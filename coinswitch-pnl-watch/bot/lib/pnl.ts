export const SNAPSHOT_KEY = "coinswitch:pnl:snapshot";
export const ALERT_KEY = "coinswitch:pnl:breakeven-alert";

/** Treat tiny residual as 0% so float rounding does not miss breakeven. */
export const BREAKEVEN_EPS = 0.0001;

export type PnlSnapshot = {
  investedInr: number | null;
  currentValueInr: number | null;
  lossPct: number;
  recordedAt: string;
  note: string | null;
};

export type PnlAlert = {
  alertedAt: string;
  recordedAt: string;
  lossPct: number;
};

export type PnlStatus = {
  hasSnapshot: boolean;
  investedInr: number | null;
  currentValueInr: number | null;
  lossPct: number | null;
  recordedAt: string | null;
  note: string | null;
  atOrAboveBreakeven: boolean;
  alreadyAlerted: boolean;
  shouldNotify: boolean;
};

export function computeLossPct(input: {
  investedInr?: number;
  currentValueInr?: number;
  lossPct?: number;
}): { ok: true; lossPct: number } | { ok: false; error: string } {
  if (input.lossPct !== undefined) {
    return { ok: true, lossPct: input.lossPct };
  }
  const invested = input.investedInr;
  const current = input.currentValueInr;
  if (invested === undefined || current === undefined) {
    return {
      ok: false,
      error:
        "Provide lossPct, or both investedInr and currentValueInr.",
    };
  }
  if (invested <= 0) {
    return {
      ok: false,
      error: "investedInr must be greater than 0 to compute loss percent.",
    };
  }
  return { ok: true, lossPct: ((invested - current) / invested) * 100 };
}

export function atOrAboveBreakeven(lossPct: number): boolean {
  return lossPct <= BREAKEVEN_EPS;
}

export function isPnlSnapshot(value: unknown): value is PnlSnapshot {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const row = value as Record<string, unknown>;
  return (
    typeof row.lossPct === "number" &&
    typeof row.recordedAt === "string" &&
    (row.investedInr === null || typeof row.investedInr === "number") &&
    (row.currentValueInr === null || typeof row.currentValueInr === "number") &&
    (row.note === null || typeof row.note === "string")
  );
}

export function isPnlAlert(value: unknown): value is PnlAlert {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const row = value as Record<string, unknown>;
  return (
    typeof row.alertedAt === "string" &&
    typeof row.recordedAt === "string" &&
    typeof row.lossPct === "number"
  );
}

export function statusFrom(
  snapshot: PnlSnapshot | undefined,
  alert: PnlAlert | undefined,
): PnlStatus {
  if (!snapshot) {
    return {
      hasSnapshot: false,
      investedInr: null,
      currentValueInr: null,
      lossPct: null,
      recordedAt: null,
      note: null,
      atOrAboveBreakeven: false,
      alreadyAlerted: false,
      shouldNotify: false,
    };
  }
  const breakeven = atOrAboveBreakeven(snapshot.lossPct);
  const alreadyAlerted =
    breakeven && alert !== undefined && alert.recordedAt === snapshot.recordedAt;
  return {
    hasSnapshot: true,
    investedInr: snapshot.investedInr,
    currentValueInr: snapshot.currentValueInr,
    lossPct: snapshot.lossPct,
    recordedAt: snapshot.recordedAt,
    note: snapshot.note,
    atOrAboveBreakeven: breakeven,
    alreadyAlerted,
    shouldNotify: breakeven && !alreadyAlerted,
  };
}
