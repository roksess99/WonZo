// What the admin hears about the refund an action asked for. A refusal or no
// answer is never "Gedaan": the customer has no money back yet. Pure.

import type { AdminMessages } from "@/lib/admin/messages";
import type { RefundOutcome } from "@/lib/payments/states";
import type { Outcome } from "./outcome";

export type RefundLabels = Pick<AdminMessages["actions"], "done" | "doneSent" | "doneQueued" | "refundRefused" | "refundNoAnswer">;

export function refundText(refund: RefundOutcome, m: RefundLabels): Outcome {
  switch (refund) {
    case "none":
      return { tone: "good", text: m.done };
    case "sent":
      return { tone: "good", text: m.doneSent };
    case "queued":
      return { tone: "good", text: m.doneQueued };
    case "failed":
      return { tone: "danger", text: m.refundRefused };
    case "unknown":
      return { tone: "danger", text: m.refundNoAnswer };
  }
}
