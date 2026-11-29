---
cron: "0 * * * *"
---

Check the stored CoinSwitch P&L snapshot. This is a scheduled run, not a new user paste.

1. Call get_pnl_status (without acknowledgeAlert).
2. If hasSnapshot is false, reply with one line: no CoinSwitch P&L is stored yet. Do not invent numbers.
3. If shouldNotify is true, write a short alert that overall loss has reached 0% (breakeven) or that the book is in profit. Include investedInr, currentValueInr, and lossPct when present. Then call get_pnl_status with acknowledgeAlert true so this snapshot is not alerted again.
4. If atOrAboveBreakeven is true but alreadyAlerted is true, reply with one quiet line that the book is still at or above breakeven and no new alert is needed.
5. If still in loss, reply with one quiet line that includes the stored lossPct and says no alert.
