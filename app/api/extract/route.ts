import { NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";
import { readRules } from "@/lib/storage";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function cleanJsonText(text: string) {
  return text
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();
}

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");

    if (!authHeader) {
      return NextResponse.json(
        { error: "Missing authorization header" },
        { status: 401 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: {
          headers: {
            Authorization: authHeader,
          },
        },
      }
    );

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: "User must be logged in" },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "Missing OPENAI_API_KEY in .env.local" },
        { status: 500 }
      );
    }

    const rules = await readRules();

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");

    const prompt = `
You are extracting structured information from a receipt or expense document.

Return ONLY valid JSON. Do not include markdown.

Use this exact shape:
{
  "filename": string,
  "store": string,
  "date": string,
  "total": number,
  "items": [
    {
      "name": string,
      "price": number,
      "category": string
    }
  ],
  "status": "uncorrected"
}

Rules:
- If a value is missing, use "" for strings and 0 for numbers.
- Categories should be simple, like "food", "school supplies", "transportation", "groceries", "uncategorized".
- Use the user's previous correction rules when helpful.

User correction rules:
${JSON.stringify(rules, null, 2)}
`;

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: prompt,
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${file.type};base64,${base64}`,
              },
            },
          ],
        },
      ],
    });

    const rawText = response.choices[0]?.message?.content || "";
    const cleaned = cleanJsonText(rawText);
    const parsed = JSON.parse(cleaned);

    const extracted = {
      filename: parsed.filename || file.name,
      store: parsed.store || "",
      date: parsed.date || "",
      total: Number(parsed.total || 0),
      items: Array.isArray(parsed.items) ? parsed.items : [],
      status: "uncorrected",
    };

    const { data: savedReceipt, error: receiptError } = await supabase
      .from("receipts")
      .insert({
        user_id: user.id,
        merchant: extracted.store,
        purchase_date: extracted.date,
        subtotal: 0,
        tax: 0,
        total: extracted.total,
        image_url: null,
      })
      .select()
      .single();

    if (receiptError) {
      throw receiptError;
    }

    if (extracted.items.length > 0) {
      const itemRows = extracted.items.map((item: any) => ({
        receipt_id: savedReceipt.id,
        name: item.name || "",
        quantity: item.quantity || null,
        price: Number(item.price || 0),
        category: item.category || "uncategorized",
      }));

      const { error: itemsError } = await supabase
        .from("receipt_items")
        .insert(itemRows);

      if (itemsError) {
        throw itemsError;
      }
    }

    return NextResponse.json({
      id: savedReceipt.id,
      savedReceiptId: savedReceipt.id,
      ...extracted,
    });
  } catch (error) {
    console.error("Extraction error:", error);

    return NextResponse.json(
      {
        error: "AI extraction failed",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}