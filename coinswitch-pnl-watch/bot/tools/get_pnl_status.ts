import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  ALERT_KEY,
  SNAPSHOT_KEY,
  isPnlAlert,
  isPnlSnapshot,
  statusFrom,
  type PnlAlert,
} from "../lib/pnl.js";

export default defineTool({
  description: prompt`
    Read the stored CoinSwitch P&L snapshot. shouldNotify is true when loss
    is 0% or better and this snapshot has not been alerted yet. After you
    send a breakeven alert, call again with acknowledgeAlert true.
  `,
  execution: "server",
  inputSchema: z.object({
    acknowledgeAlert: z.boolean().optional(),
  }),
  effect: ({ acknowledgeAlert }) =>
    acknowledgeAlert ? "idempotent" : "read",
  dryRunResult: () => ({
    hasSnapshot: false,
    dryRun: true,
    shouldNotify: false,
  }),
  async execute({ acknowledgeAlert }, ctx) {
    const rawSnapshot = await ctx.host.kv.get(SNAPSHOT_KEY);
    const snapshot = isPnlSnapshot(rawSnapshot) ? rawSnapshot : undefined;
    let rawAlert = await ctx.host.kv.get(ALERT_KEY);
    let alert = isPnlAlert(rawAlert) ? rawAlert : undefined;
    let status = statusFrom(snapshot, alert);

    if (acknowledgeAlert && snapshot && status.atOrAboveBreakeven) {
      const next: PnlAlert = {
        alertedAt: new Date().toISOString(),
        recordedAt: snapshot.recordedAt,
        lossPct: snapshot.lossPct,
      };
      await ctx.host.kv.put(ALERT_KEY, next);
      alert = next;
      status = statusFrom(snapshot, alert);
    }

    return status;
  },
});
