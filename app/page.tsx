"use client";

import { supabase } from "@/lib/supabaseClient";
import { useEffect, useState } from "react";
import router from "next/router";

type Item = {
  name: string;
  price: number;
  category: string;
};

type Receipt = {
  id?: string;
  savedReceiptId?: string;
  filename: string;
  store: string;
  date: string;
  total: number;
  items: Item[];
  status: "uncorrected" | "corrected";
};

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [savedReceipts, setSavedReceipts] = useState<Receipt[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  useEffect(() => {
    async function checkAuthAndLoad() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
  
      if (!session) {
        window.location.href = "/login";
        return;
      }
  
      await loadReceipts();
    }
  
    checkAuthAndLoad();
  }, []);

  async function loadReceipts() {
    const {
      data: { session },
    } = await supabase.auth.getSession();
  
    if (!session) {
      setSavedReceipts([]);
      setSummary({
        grandTotal: 0,
        categoryTotals: {},
      });
      return;
    }
  
    const { data: receiptsData, error: receiptsError } = await supabase
      .from("receipts")
      .select("*")
      .order("created_at", { ascending: false });
  
    if (receiptsError) {
      console.error("Failed to load receipts:", receiptsError);
      return;
    }
  
    const mappedReceipts = (receiptsData || []).map((r: any) => ({
      id: r.id,
      filename: "",
      store: r.merchant || "",
      date: r.purchase_date || "",
      total: Number(r.total || 0),
      items: [],
      status: "uncorrected" as const,
    }));
  
    setSavedReceipts(mappedReceipts);
  
    const grandTotal = mappedReceipts.reduce(
      (sum: number, receipt: Receipt) => sum + Number(receipt.total || 0),
      0
    );
  
    const receiptIds = mappedReceipts.map((receipt: Receipt) => receipt.id);
  
    let categoryTotals: Record<string, number> = {};
  
    if (receiptIds.length > 0) {
      const { data: itemsData, error: itemsError } = await supabase
        .from("receipt_items")
        .select("receipt_id, name, price, category")
        .in("receipt_id", receiptIds);
  
      if (itemsError) {
        console.error("Failed to load receipt items:", itemsError);
      } else {
        categoryTotals = (itemsData || []).reduce(
          (totals: Record<string, number>, item: any) => {
            const category = item.category || "uncategorized";
            const price = Number(item.price || 0);
  
            totals[category] = (totals[category] || 0) + price;
            return totals;
          },
          {}
        );
      }
    }
  
    setSummary({
      grandTotal,
      categoryTotals,
    });
  }

  // useEffect(() => {
  //   loadReceipts();
  // }, []);

  async function extractReceipt() {
    if (!file) return;
  
    const {
      data: { session },
    } = await supabase.auth.getSession();
  
    if (!session) {
      alert("Please log in first.");
      return;
    }
  
    setLoading(true);
  
    const formData = new FormData();
    formData.append("file", file);
  
    const res = await fetch("/api/extract", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      body: formData,
    });
  
    const data = await res.json();
    setReceipt(data);
    await loadReceipts();
    setLoading(false);
  }

  async function saveReceipt() {
    if (!receipt?.id) {
      alert("Missing receipt id");
      return;
    }
  
    const receiptId = receipt.id;
    
    const correctedTotal = receipt.items.reduce(
      (sum, item) => sum + Number(item.price || 0),
      0
    );
    
    const { error: receiptError } = await supabase
      .from("receipts")
      .update({
        merchant: receipt.store,
        purchase_date: receipt.date,
        total: correctedTotal,
      })
      .eq("id", receiptId);
    
    if (receiptError) {
      console.error("Failed to update receipt:", receiptError);
      alert("Failed to update receipt summary.");
      return;
    }
      
    const { error: deleteError } = await supabase
      .from("receipt_items")
      .delete()
      .eq("receipt_id", receiptId);
  
    if (deleteError) {
      console.error(deleteError);
      alert("Failed to delete old items");
      return;
    }
  
    const itemRows = receipt.items.map((item) => ({
      receipt_id: receiptId,
      name: item.name,
      price: Number(item.price || 0),
      quantity: null,
      category: item.category || "uncategorized",
    }));
  
    const { error: insertError } = await supabase
      .from("receipt_items")
      .insert(itemRows);
  
    if (insertError) {
      console.error(insertError);
      alert("Failed to insert new items");
      return;
    }
  
    alert("Saved corrected items");

    setReceipt(null);
    setFile(null);
    await loadReceipts();
  }

  function updateItem(index: number, field: keyof Item, value: string) {
    if (!receipt) return;

    const items = [...receipt.items];
    items[index] = {
      ...items[index],
      [field]: field === "price" ? Number(value) : value,
    };

    setReceipt({ ...receipt, items });
  }

  function deleteItem(index: number) {
    if (!receipt) return;
  
    const items = receipt.items.filter((_, i) => i !== index);
    setReceipt({ ...receipt, items });
  }

  function addItem() {
    if (!receipt) return;
  
    const newItem: Item = {
      name: "",
      price: 0,
      category: "uncategorized",
    };
  
    setReceipt({
      ...receipt,
      items: [...receipt.items, newItem],
    });
  }

  return (
    <main className="max-w-5xl mx-auto p-8 space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-bold">Receipt Scanner</h1>
        <p className="text-gray-600">
          Upload a receipt, extract structured data, correct it, and save it for future summaries.
        </p>
        <button
          className="border px-4 py-2 rounded"
        >
          <a href="/dashboard">
          Dashboard
          </a>      
        </button>          
        <br />        
        <button
          onClick={handleLogout}
          className="border px-4 py-2 rounded"
        >
          Logout
        </button>
        <br />
        <a href="/batch" className="text-blue-600 underline">
          Go to batch upload
        </a>      
      </section>

      <section className="border rounded-xl p-4 space-y-4">
        <h2 className="text-xl font-semibold">Upload Receipt</h2>
        <input
          type="file"
          accept="image/*,.pdf"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
        <button
          onClick={extractReceipt}
          disabled={!file || loading}
          className="block bg-black text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {loading ? "Extracting..." : "Extract"}
        </button>
      </section>

      {receipt && (
        <section className="border rounded-xl p-4 space-y-4">
          <h2 className="text-xl font-semibold">Verify and Correct Extraction</h2>

          <label className="block">
            Store
            <input
              className="border p-2 w-full"
              value={receipt.store}
              onChange={(e) => setReceipt({ ...receipt, store: e.target.value })}
            />
          </label>

          <label className="block">
            Date
            <input
              className="border p-2 w-full"
              value={receipt.date}
              onChange={(e) => setReceipt({ ...receipt, date: e.target.value })}
            />
          </label>

          <label className="block">
            Total
            <input
              className="border p-2 w-full"
              type="number"
              value={receipt.total}
              onChange={(e) => setReceipt({ ...receipt, total: Number(e.target.value) })}
            />
          </label>

          <div className="space-y-3">
            <h3 className="font-semibold">Items</h3>
            {(receipt.items || []).map((item, index) => (
              <div key={index} className="grid grid-cols-4 gap-2">
                <input
                  className="border p-2"
                  value={item.name}
                  onChange={(e) => updateItem(index, "name", e.target.value)}
                />
                <input
                  className="border p-2"
                  type="number"
                  value={item.price}
                  onChange={(e) => updateItem(index, "price", e.target.value)}
                />
                <input
                  className="border p-2"
                  value={item.category}
                  onChange={(e) => updateItem(index, "category", e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => deleteItem(index)}
                  className="bg-red-600 text-white px-3 py-2 rounded"
                >
                  Delete
                </button>

              </div>
            ))}
            <button
              type="button"
              onClick={addItem}
              className="border px-4 py-2 rounded"
            >
              Add Item
            </button>
          </div>

          <button onClick={saveReceipt} className="bg-green-700 text-white px-4 py-2 rounded">
            Save Corrected Receipt
          </button>
        </section>
      )}

      <section className="border rounded-xl p-4 space-y-4">
        <h2 className="text-xl font-semibold">Summary</h2>
        <p>Total spending: ${summary?.grandTotal?.toFixed?.(2) || "0.00"}</p>

        <h3 className="font-semibold">Category Totals</h3>
        <ul className="list-disc ml-6">
          {summary &&
            Object.entries(summary.categoryTotals).map(([category, total]: any) => (
              <li key={category}>
                {category}: ${Number(total).toFixed(2)}
              </li>
            ))}
        </ul>
      </section>

      <section className="border rounded-xl p-4 space-y-4">
        <h2 className="text-xl font-semibold">Saved Receipts</h2>
        {savedReceipts.map((r, index) => (
          <div key={index} className="border rounded p-3">
            <p className="font-semibold">{r.store}</p>
            <p>{r.date}</p>
            <p>${Number(r.total).toFixed(2)}</p>
            <p>Status: {r.status}</p>
          </div>
        ))}
      </section>
    </main>
  );
}