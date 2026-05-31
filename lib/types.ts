export type ReceiptItem = {
  name: string;
  price: number;
  category: string;
};

export type Receipt = {
  id: string;
  filename: string;
  store: string;
  date: string;
  total: number;
  items: ReceiptItem[];
  status: "uncorrected" | "corrected";
  createdAt: string;
};