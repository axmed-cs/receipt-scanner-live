"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

type Receipt = {
  id: string;
  merchant: string | null;
  purchase_date: string | null;
  subtotal: number | null;
  tax: number | null;
  total: number | null;
  created_at: string;
};

export default function DashboardPage() {
  const router = useRouter();

  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("receipts")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error);
      } else {
        setReceipts(data ?? []);
      }

      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  if (loading) {
    return <main className="p-6">Loading...</main>;
  }

  return (
    <main className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Your Receipts</h1>

        <button className="border rounded px-4 py-2" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <button
        className="border rounded px-4 py-2"
        onClick={() => router.push("/")}
      >
        Scan new receipt
      </button>

      {receipts.length === 0 ? (
        <p>No receipts saved yet.</p>
      ) : (
        <div className="space-y-3">
          {receipts.map((receipt) => (
            <div key={receipt.id} className="border rounded-lg p-4">
              <h2 className="font-semibold">
                {receipt.merchant || "Unknown merchant"}
              </h2>
              <p>Date: {receipt.purchase_date || "Unknown"}</p>
              <p>Total: ${(receipt.total || 0).toFixed(2)}</p>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}