# Order confirm dialog

## Goal

Staff must confirm before marking an order finished or canceled, using an in-app dialog that matches the existing map-picker dialog look.

## Scope

- Orders tab on the cafe staff page (`apps/web/app/staff/cafes/[cafeId]/page.tsx`)
- Only **Mark finished** and **Mark canceled** (no confirm for other status changes; those buttons are the only terminal actions today)
- EN + AR copy

## Approach

Add a small shared `ConfirmDialog` component that reuses `.dialog-backdrop` / `.dialog`.

## Behavior

1. Click **Mark finished** or **Mark canceled** → open modal; do not call the API yet.
2. Dialog shows a short message naming the action and table number.
3. **Confirm** runs the existing API call (`PATCH .../status` with `DONE`, or `POST .../cancel`), then closes.
4. **Cancel** or backdrop click closes with no API call.
5. Finished confirm uses the primary button; cancel confirm uses the danger button.
6. While a confirm is open, only one pending action is tracked (order id + kind).

## UI

- Backdrop + centered dialog (same as map picker)
- Title/message + action row: dismiss (`cancel` string) + confirm
- No new visual system beyond existing buttons and dialog styles

## Copy (keys)

- `confirmFinishOrder`: e.g. “Mark table {n} finished?”
- `confirmCancelOrder`: e.g. “Cancel table {n}?”
- `confirm`: e.g. “Confirm” / “تأكيد”
- Reuse existing `cancel`, `markFinished`, `markCanceled` where useful

## Out of scope

- Confirm for intermediate statuses
- Browser `window.confirm`
- Changing API contracts
