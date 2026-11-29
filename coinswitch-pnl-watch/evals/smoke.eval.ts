import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Records a breakeven CoinSwitch snapshot and checks notify status.",
  async test(t) {
    await t.send(
      "CoinSwitch shows invested ₹1,00,000 and current value ₹1,00,000. Record this P&L and tell me if loss is 0%.",
    );
    t.succeeded();
    t.calledTool("record_pnl");
    t.notCalledTool("echo");
  },
});
