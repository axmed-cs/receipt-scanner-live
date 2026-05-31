"use client";

import { useState } from "react";

type Item = {
  name: string;
  price: number;
  category: string;
};

type Receipt = {
  filename: string;
  store: string;
  date: string;
  total: number;
  items: Item[];
  status: "uncorrected" | "corrected";
};

export default function BatchPage() {
  const [queue, setQueue] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleFiles(files: FileList | null) {
    if (!files) return;

    setLoading(true);
    const results: Receipt[] = [];

    for (const file of Array.from(files)) {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/extract", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      results.push(data);
    }

    setQueue(results);
    setLoading(false);
  }

  function updateReceipt(index: number, field: keyof Receipt, value: string) {
    const next = [...queue];
    next[index] = {
      ...next[index],
      [field]: field === "total" ? Number(value) : value,
    };
    setQueue(next);
  }

  function updateItem(receiptIndex: number, itemIndex: number, field: keyof Item, value: string) {
    const next = [...queue];
    const items = [...next[receiptIndex].items];

    items[itemIndex] = {
      ...items[itemIndex],
      [field]: field === "price" ? Number(value) : value,
    };

    next[receiptIndex] = {
      ...next[receiptIndex],
      items,
    };

    setQueue(next);
  }

  async function saveOne(index: number) {
    const receipt = queue[index];

    await fetch("/api/save", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(receipt),
    });

    const next = [...queue];
    next[index] = { ...next[index], status: "corrected" };
    setQueue(next);
  }

  return (
    <main className="max-w-5xl mx-auto p-8 space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-bold">Batch Receipt Upload</h1>
        <p className="text-gray-600">
          Upload multiple receipts and correct them one by one through a queue.
        </p>
        <a href="/" className="text-blue-600 underline">
          Back to single upload
        </a>
      </section>

      <section className="border rounded-xl p-4 space-y-4">
        <h2 className="text-xl font-semibold">Upload Multiple Documents</h2>
        <input
          type="file"
          multiple
          accept="image/*,.pdf"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {loading && <p>Extracting batch...</p>}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Correction Queue</h2>

        {queue.length === 0 && (
          <p className="text-gray-600">No documents in the queue yet.</p>
        )}

        {queue.map((receipt, receiptIndex) => (
          <div key={receiptIndex} className="border rounded-xl p-4 space-y-3">
            <div className="flex justify-between">
              <h3 className="font-semibold">{receipt.filename}</h3>
              <span
                className={
                  receipt.status === "corrected"
                    ? "text-green-700 font-semibold"
                    : "text-orange-600 font-semibold"
                }
              >
                {receipt.status}
              </span>
            </div>

            <input
              className="border p-2 w-full"
              value={receipt.store}
              onChange={(e) => updateReceipt(receiptIndex, "store", e.target.value)}
              placeholder="Store"
            />

            <input
              className="border p-2 w-full"
              value={receipt.date}
              onChange={(e) => updateReceipt(receiptIndex, "date", e.target.value)}
              placeholder="Date"
            />

            <input
              className="border p-2 w-full"
              type="number"
              value={receipt.total}
              onChange={(e) => updateReceipt(receiptIndex, "total", e.target.value)}
              placeholder="Total"
            />

            <div className="space-y-2">
              {receipt.items.map((item, itemIndex) => (
                <div key={itemIndex} className="grid grid-cols-3 gap-2">
                  <input
                    className="border p-2"
                    value={item.name}
                    onChange={(e) =>
                      updateItem(receiptIndex, itemIndex, "name", e.target.value)
                    }
                    placeholder="Item"
                  />
                  <input
                    className="border p-2"
                    type="number"
                    value={item.price}
                    onChange={(e) =>
                      updateItem(receiptIndex, itemIndex, "price", e.target.value)
                    }
                    placeholder="Price"
                  />
                  <input
                    className="border p-2"
                    value={item.category}
                    onChange={(e) =>
                      updateItem(receiptIndex, itemIndex, "category", e.target.value)
                    }
                    placeholder="Category"
                  />
                </div>
              ))}
            </div>

            <button
              onClick={() => saveOne(receiptIndex)}
              className="bg-green-700 text-white px-4 py-2 rounded"
            >
              Save This Receipt
            </button>
          </div>
        ))}
      </section>
    </main>
  );
}