"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "../../../../../lib/api";
import { LanguageSwitch, useI18n } from "../../../../../lib/i18n";

type Receipt = {
  id: string;
  tableNumber: number;
  placedAt: string;
  status: string;
  total: number;
  lines: { id: string; itemName: string; quantity: number; unitPrice: number }[];
  cafe: { name: string; theme: { background: string; text: string; accent: string } };
};

export default function ReceiptPage() {
  const params = useParams<{ orderId: string }>();
  const { t, errorText, statusLabel, formatWhen } = useI18n();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Receipt>(`/orders/${params.orderId}`).then(setReceipt).catch((err: Error) => setError(err.message));
  }, [params.orderId]);

  if (!receipt) return <main className="shell">{error ? errorText(error) : t("loadingReceipt")}</main>;
  return (
    <main className="shell" style={{ background: receipt.cafe.theme.background, color: receipt.cafe.theme.text, minHeight: "100vh" }}>
      <div className="topbar no-print"><span /><LanguageSwitch /></div>
      <article className="card stack" style={{ maxWidth: 460 }}>
        <h1>{receipt.cafe.name}</h1>
        <p>{t("table", { n: receipt.tableNumber })}</p>
        <p>{formatWhen(receipt.placedAt)}</p>
        <p>{statusLabel(receipt.status)}</p>
        {receipt.lines.map((line) => (
          <div key={line.id} className="row" style={{ justifyContent: "space-between" }}>
            <span>{line.quantity} × {line.itemName}</span>
            <span className="price">{(line.quantity * line.unitPrice).toFixed(2)}</span>
          </div>
        ))}
        <strong className="price">{t("total", { n: receipt.total.toFixed(2) })}</strong>
        {receipt.status === "CANCELED" ? <p>{t("canceledNote")}</p> : null}
      </article>
    </main>
  );
}
