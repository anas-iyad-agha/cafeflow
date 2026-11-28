# Order Confirm Dialog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Require an in-app confirmation dialog before staff mark an order finished or canceled.

**Architecture:** Add a reusable `ConfirmDialog` that reuses existing `.dialog-backdrop` / `.dialog` styles (same pattern as the map picker). The cafe orders tab tracks a single pending action `{ orderId, tableNumber, kind: "finish" | "cancel" }` and only calls the API after Confirm.

**Tech Stack:** Next.js 14 App Router, React 18 client components, existing `useI18n` dictionaries, existing CSS dialog classes.

## Global Constraints

- Confirm only for **Mark finished** and **Mark canceled** (no other status confirms)
- Use in-app dialog, not `window.confirm`
- EN + AR strings for prompts and Confirm label
- Finished confirm button: `btn`; cancel confirm button: `btn-danger`
- Backdrop click or Cancel dismisses with no API call
- No API contract changes
- This workspace has no git repo — skip commit steps

## File map

| File | Role |
|------|------|
| `apps/web/lib/confirm-dialog.tsx` | Shared confirm modal |
| `apps/web/lib/i18n.tsx` | `confirm`, `confirmFinishOrder`, `confirmCancelOrder` |
| `apps/web/app/staff/cafes/[cafeId]/page.tsx` | Wire orders buttons through pending confirm state |

---

### Task 1: ConfirmDialog component

**Files:**
- Create: `apps/web/lib/confirm-dialog.tsx`

**Interfaces:**
- Consumes: existing `.dialog-backdrop` / `.dialog` CSS; `useI18n` keys `cancel` and `confirm` (added in Task 2 — temporarily hardcode fallbacks only if building out of order; prefer Task 2 first or add keys in the same session before verifying)
- Produces: `ConfirmDialog({ open, title, confirmLabel, danger?, onConfirm, onClose })`

- [ ] **Step 1: Create the component**

```tsx
"use client";

import { useI18n } from "./i18n";

type Props = {
  open: boolean;
  title: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({ open, title, confirmLabel, danger, onConfirm, onClose }: Props) {
  const { t } = useI18n();
  if (!open) return null;
  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <p style={{ margin: 0 }}>{title}</p>
        <div className="form-actions">
          <button className="btn-secondary" type="button" onClick={onClose}>{t("cancel")}</button>
          <button className={danger ? "btn-danger" : "btn"} type="button" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify the file exists and TypeScript parses**

Run: `cd "/home/anasagha/Desktop/cafe flow/apps/web" && npx tsc --noEmit -p tsconfig.json 2>&1 | head -40`

Expected: either clean, or only pre-existing errors unrelated to `confirm-dialog.tsx`. If `confirm` is missing from i18n, that error is fixed in Task 2.

---

### Task 2: i18n strings

**Files:**
- Modify: `apps/web/lib/i18n.tsx` (English `en` object near `markFinished` / `cancel`; Arabic `ar` object in the matching places)

**Interfaces:**
- Consumes: existing `MessageKey` inferred from `en`
- Produces: keys `confirm`, `confirmFinishOrder`, `confirmCancelOrder`

- [ ] **Step 1: Add English strings**

In the `en` object, after `markCanceled`:

```ts
  confirm: "Confirm",
  confirmFinishOrder: "Mark table {n} finished?",
  confirmCancelOrder: "Cancel table {n}?",
```

- [ ] **Step 2: Add Arabic strings**

In the `ar` object, after `markCanceled`:

```ts
  confirm: "تأكيد",
  confirmFinishOrder: "إنهاء طلب الطاولة {n}؟",
  confirmCancelOrder: "إلغاء طلب الطاولة {n}؟",
```

- [ ] **Step 3: Sanity-check dictionaries stay aligned**

Run: `cd "/home/anasagha/Desktop/cafe flow/apps/web" && npx tsc --noEmit -p tsconfig.json 2>&1 | head -40`

Expected: `ar` must satisfy `typeof en`; missing keys cause a type error. Fix any mismatch.

---

### Task 3: Wire orders tab

**Files:**
- Modify: `apps/web/app/staff/cafes/[cafeId]/page.tsx`

**Interfaces:**
- Consumes: `ConfirmDialog` from `../../../../lib/confirm-dialog`; `t("confirmFinishOrder" | "confirmCancelOrder" | "confirm" | "markFinished" | "markCanceled")`
- Produces: pending confirm state driving one dialog for finish/cancel

- [ ] **Step 1: Import ConfirmDialog and add pending state**

Add import:

```ts
import { ConfirmDialog } from "../../../../lib/confirm-dialog";
```

Near other `useState` calls:

```ts
const [confirmAction, setConfirmAction] = useState<null | { orderId: string; tableNumber: number; kind: "finish" | "cancel" }>(null);
```

- [ ] **Step 2: Replace direct API clicks with open-confirm**

Replace the finished/canceled button handlers in the orders tab (the block that currently calls `api` immediately) with:

```tsx
{canChangeOrders && order.status !== "CANCELED" && order.status !== "DONE" ? (
  <div className="form-actions">
    <button
      className="btn"
      type="button"
      onClick={() => setConfirmAction({ orderId: order.id, tableNumber: order.tableNumber, kind: "finish" })}
    >
      {t("markFinished")}
    </button>
    <button
      className="btn-danger"
      type="button"
      onClick={() => setConfirmAction({ orderId: order.id, tableNumber: order.tableNumber, kind: "cancel" })}
    >
      {t("markCanceled")}
    </button>
  </div>
) : null}
```

- [ ] **Step 3: Render ConfirmDialog once near the end of the main return (inside `<main>`, before closing)**

```tsx
<ConfirmDialog
  open={confirmAction !== null}
  title={
    confirmAction?.kind === "cancel"
      ? t("confirmCancelOrder", { n: confirmAction.tableNumber })
      : t("confirmFinishOrder", { n: confirmAction?.tableNumber ?? "" })
  }
  confirmLabel={t("confirm")}
  danger={confirmAction?.kind === "cancel"}
  onClose={() => setConfirmAction(null)}
  onConfirm={() => {
    if (!confirmAction) return;
    const action = confirmAction;
    setConfirmAction(null);
    if (action.kind === "finish") {
      void run(() => api(`/orders/${action.orderId}/status`, { method: "PATCH", body: JSON.stringify({ status: "DONE" }) }, true));
    } else {
      void run(() => api(`/orders/${action.orderId}/cancel`, { method: "POST" }, true));
    }
  }}
/>
```

- [ ] **Step 4: Manual browser check**

1. Open staff cafe → Orders tab with an active (non-done, non-canceled) order.
2. Click **Mark finished** → dialog appears; order status unchanged.
3. Click backdrop or **Cancel** → dialog closes; status still unchanged.
4. Click **Mark finished** → **Confirm** → order becomes Done; finished/cancel buttons disappear.
5. Repeat for **Mark canceled** on another active order (danger confirm button).
6. Switch language to Arabic and confirm dialog strings render.

---

## Spec coverage checklist

| Spec requirement | Task |
|------------------|------|
| In-app dialog like map picker | Task 1 |
| Confirm before finish | Task 3 |
| Confirm before cancel | Task 3 |
| Message includes table number | Task 2 + 3 |
| Confirm runs existing API | Task 3 |
| Cancel/backdrop no API | Task 1 + 3 |
| Primary vs danger confirm | Task 1 + 3 |
| EN + AR | Task 2 |
| No intermediate status confirms | Task 3 (only two buttons) |
