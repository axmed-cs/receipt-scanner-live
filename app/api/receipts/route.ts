import { NextResponse } from "next/server";
import { readReceipts } from "@/lib/storage";

export async function GET() {
  const receipts = await readReceipts();

  const categoryTotals: Record<string, number> = {};
  let grandTotal = 0;

  for (const receipt of receipts) {
    grandTotal += Number(receipt.total || 0);

    for (const item of receipt.items || []) {
      const category = item.category || "uncategorized";
      categoryTotals[category] = (categoryTotals[category] || 0) + Number(item.price || 0);
    }
  }

  return NextResponse.json({
    receipts,
    summary: {
      grandTotal,
      categoryTotals,
    },
  });
}