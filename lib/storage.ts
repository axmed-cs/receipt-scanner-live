import fs from "fs/promises";
import path from "path";
import { Receipt } from "./types";

const dataDir = path.join(process.cwd(), "data");
const receiptsPath = path.join(dataDir, "receipts.json");
const rulesPath = path.join(dataDir, "rules.json");

export async function readReceipts(): Promise<Receipt[]> {
  try {
    const raw = await fs.readFile(receiptsPath, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function writeReceipts(receipts: Receipt[]) {
  await fs.writeFile(receiptsPath, JSON.stringify(receipts, null, 2));
}

export async function readRules(): Promise<Record<string, string>> {
  try {
    const raw = await fs.readFile(rulesPath, "utf-8");
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export async function writeRules(rules: Record<string, string>) {
  await fs.writeFile(rulesPath, JSON.stringify(rules, null, 2));
}

export async function updateRulesFromReceipt(receipt: Receipt) {
  const rules = await readRules();

  for (const item of receipt.items) {
    if (item.name.trim() && item.category.trim()) {
      rules[item.name.toLowerCase()] = item.category.toLowerCase();
    }
  }

  await writeRules(rules);
}