// What "asks for attention" says about one order. The list shows at most the
// 100 oldest held orders, and the test database keeps what earlier runs left
// on hold (109 on 2026-12-31): a new one would fall off the list. So the
// others are set aside first, in a transaction that is always rolled back.

import { attentionItems, type AttentionItem } from "@/lib/admin/orders";
import { withTransaction } from "@/lib/db";

class RollBack extends Error {}

export async function attentionOf(orderId: number, now: Date): Promise<AttentionItem[]> {
  let items: AttentionItem[] | null = null;
  await withTransaction(async (conn) => {
    // COMPLETED: nothing about a finished order is listed as a hold or as an unaccepted payment.
    await conn.query("UPDATE orders SET status = 'COMPLETED', hold_reason = NULL WHERE hold_reason IS NOT NULL AND id <> ?", [orderId]);
    items = await attentionItems(conn, now);
    throw new RollBack();
  }).catch((e: unknown) => {
    if (!(e instanceof RollBack)) throw e;
  });
  if (items === null) throw new Error("attentionItems gave no answer");
  return (items as AttentionItem[]).filter((i) => i.orderId === orderId);
}
