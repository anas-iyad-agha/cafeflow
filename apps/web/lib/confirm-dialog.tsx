"use client";

import { useEffect } from "react";
import { useI18n } from "./i18n";

type Props = {
  open: boolean;
  title: string;
  confirmLabel: string;
  dismissLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({ open, title, confirmLabel, dismissLabel, danger, onConfirm, onClose }: Props) {
  const { t } = useI18n();
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div
        className="dialog confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <p style={{ margin: 0 }}>{title}</p>
        <div className="form-actions">
          <button className="btn-secondary" type="button" onClick={onClose}>{dismissLabel ?? t("cancel")}</button>
          <button className={danger ? "btn-danger" : "btn"} type="button" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
