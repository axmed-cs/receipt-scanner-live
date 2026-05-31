"use client";

import { supabase } from "@/lib/supabaseClient";
import { useEffect, useState } from "react";

type Item = {
  name: string;
  price: number;
  category: string;
};

type Receipt = {
  id?: string;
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
  
    const { data, error } = await supabase
      .from("receipts")
      .select("*")
      .order("created_at", { ascending: false });
  
    if (error) {
      console.error("Failed to load receipts:", error);
      return;
    }
  
    const mappedReceipts = (data || []).map((r: any) => ({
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
  
    setSummary({
      grandTotal,
      categoryTotals: {},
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
    if (!receipt) return;

    await fetch("/api/save", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(receipt),
    });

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

  return (
    <main className="max-w-5xl mx-auto p-8 space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-bold">Receipt Scanner</h1>
        <p className="text-gray-600">
          Upload a receipt, extract structured data, correct it, and save it for future summaries.
        </p>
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
              <div key={index} className="grid grid-cols-3 gap-2">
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
              </div>
            ))}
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