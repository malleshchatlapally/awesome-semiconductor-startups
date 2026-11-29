import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  ALERT_KEY,
  SNAPSHOT_KEY,
  computeLossPct,
  isPnlAlert,
  statusFrom,
  type PnlSnapshot,
} from "../lib/pnl.js";

export default defineTool({
  description: prompt`
    Store the latest CoinSwitch P&L snapshot. Parse INR strings into numbers
    before calling. Positive lossPct is a loss; 0 is breakeven; negative is
    profit. Provide lossPct, or both investedInr and currentValueInr.
  `,
  execution: "server",
  effect: "write",
  inputSchema: z.object({
    investedInr: z.number().optional(),
    currentValueInr: z.number().optional(),
    lossPct: z.number().optional(),
    note: z.string().optional(),
  }),
  dryRunResult: () => ({ stored: false, dryRun: true }),
  async execute(input, ctx) {
    const computed = computeLossPct(input);
    if (!computed.ok) {
      return { stored: false, error: computed.error };
    }
    const snapshot: PnlSnapshot = {
      investedInr: input.investedInr ?? null,
      currentValueInr: input.currentValueInr ?? null,
      lossPct: computed.lossPct,
      recordedAt: new Date().toISOString(),
      note: input.note ?? null,
    };
    await ctx.host.kv.put(SNAPSHOT_KEY, snapshot);
    const rawAlert = await ctx.host.kv.get(ALERT_KEY);
    const alert = isPnlAlert(rawAlert) ? rawAlert : undefined;
    return { stored: true, ...statusFrom(snapshot, alert) };
  },
});
