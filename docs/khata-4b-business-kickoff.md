# Phase 4B: Business Khata (mobile) kickoff brief, version 2

Paste this file at the start of the new 4B chat. Conventions live in AGENTS.md. This file holds the decisions specific to Business Khata. It replaces version 1, because the product owner changed the architecture.

State at kickoff: branch feat/business. Reviewed and verified up to de906f7. Copilot work after that (N1 to N8, icon fix, jest tests) is not reviewed yet and will be the first diff of the next review.

---

## 1. What Business Khata is

A complete module for retail, grocery and mall stores, with three books:

1. Stockbook: items, stock in and out, low stock, rates, units, supplier.
2. Billbook: bills and invoices built from stock items, for customers and suppliers, with 2 to 3 default templates and customizable invoice details.
3. Cashbook: the business cash in and cash out, optionally linked to bills.

Business Khata is completely separate from Daily Khata. They share exactly one thing: the Party directory (customers and suppliers). They do not share entries, categories, stores or screens. Daily keeps its own "Cash" option for personal income and expense, and Cashbook is a different feature with a different purpose.

---

## 2. The Party architecture (the most important decision)

### Current situation, and why it feels confusing

1. Daily income and expense entries can already be linked to a party in the entry form, and the link is saved. No screen shows it: the Daily list row has no party chip, there is no party filter, and the party screen shows only the Udhaar ledger. The data exists, the UI does not.
2. On the web dashboard, Stockbook has a free text supplier and Billbook has a dropdown of categories (customer, salary, fee), not real customers and suppliers.
3. Result: three places talk about "customer" and "supplier" and none of them is connected.

### Decisions

P1. **One Party directory for the whole app.** A Business customer or supplier is a Party, the same record used by Udhaar and Daily. There is no second customer list inside Business and no separate Business party feature. Reason: one person must have one name, one phone and one balance everywhere.

P2. **A party is master data.** Fields: id, name, phone, type (customer or supplier, drives the Udhaar sign rules), plus new optional `role` (display label) and `address` (needed on invoices). Roles are presets: Customer, Supplier, Wholesaler, Retailer, Distributor, Employee, Landlord, Lender, Borrower, Family, Other (custom text, max 24 characters). Each preset has a default type.

P3. **Two views of one party.**
1. Ledger: Udhaar entries only. This is the only thing that defines what the party owes or is owed.
2. Activity: everything else linked to the party (Daily income and expense, bills, cash entries, stock supplied). Activity is informational and never changes the balance.

P4. **Daily income and expense with a party become visible**: party chip on the Daily row, party filter in the Daily list, and an Activity tab on the party screen with totals ("Received from this party", "Paid to this party").

P5. **Optional settlement toggle** (shown only when a party is chosen, default off): "This pays their udhaar". When on, the same save also creates the matching settlement ledger entry with `source` pointing to the entry. One action, one event, two linked records. The settlement covers only what is owed in that direction (default: as much as possible, editable down); the rest of the payment stays income or expense, so a 50,000 payment against 11,000 owed saves 11,000 to the ledger and counts 39,000 as income. A settlement never flips the balance. Used in Daily, Cashbook and bill payments through one shared component.

P6. **One shared PartyPickerSheet** (the existing Udhaar picker, generalized): search, recents, filter by type, and inline "Add party" with name, phone, role dropdown with recommendations, and custom role text. Used by Daily entry, Udhaar, Stockbook supplier, Billbook, Cashbook.

P7. **How each Business book links to a party**
1. Stock item: `supplierId` (a supplier party). Name and phone come from the party. The table shows a party chip, not free text.
2. Bill: sale bills pick from customers, purchase bills from suppliers (picker filters by type but allows any). "Walk in customer" is allowed: no party, no ledger posting.
3. Cash entry: optional `partyId` and optional `billId`.

P8. **Deleting a party** never deletes money records. Udhaar entries are deleted (with the existing warning). Bills, stock items, cash entries and Daily entries are unlinked and kept.

### Where each record shows

| Record | Party chip | Party Ledger tab | Party Activity tab | Changes party balance |
|---|---|---|---|---|
| Udhaar entry | yes | yes | yes | yes |
| Daily income or expense | yes | no | yes | only with the settlement toggle |
| Bill (credit portion) | yes | yes, one derived entry | yes | yes, through the derived entry |
| Cash entry linked to a bill | yes | yes, derived settlement | yes | yes, through the derived entry |
| Cash entry with party, no bill | yes | no | yes | only with the settlement toggle |
| Stock item (supplier) | yes | no | yes (items supplied) | no |

P9. Business parties section on the Business home
Show parties with at least one bill, stock supplied or cash entry. The chips are All, Customers and Suppliers. Row totals are derived and never stored. Customer rows show Billed, Received and Udhaar balance; supplier rows show Purchased, Paid, Stock supplied and Udhaar balance. Tapping a row opens that party's Activity filtered to Business. The section has two actions: All parties and Add party.
P10. Contacts import is part of 4B0
Use `expo-contacts`. Show a permission rationale sheet before the system prompt, then an Open settings state if permission is denied. Provide a searchable multi-select list with one number per contact; skip duplicates by normalized phone. Apply one type to all selected rows and reuse the BulkPartySheet preview and `addParties`. Save only selected contacts. Make import available from the shared party picker too.

Phone rule: Pakistani mobiles are still accepted, and international numbers are accepted in E.164 form with the country code stored. WhatsApp reachability cannot be verified offline, so the app accepts the number and the user is responsible for it.

---

## 3. Data separation and storage

S1. New feature folder `src/features/business-khata/{screens,components,hooks,lib,store,data}`. Do not confuse it with `src/features/business`, which is the business profile switcher.

S2. Its own store, `business-khata-store.ts`, persisted under its own key. Reason: `khata-store.ts` is already about 1,000 lines. Read through one hook, `useBusinessKhataData()`, which mirrors `useBusinessData()`. Never read raw slices in screens.

S3. Types live in `src/features/khata/types/business.ts` (the AGENTS rule becomes: domain types only in `features/khata/types/`). Party additions go in `types.ts`.

S4. Data is per business profile id, phone only for now, no server sync until the FastAPI phase. Every Business screen shows the phone only note and the backup panel.

S5. Demo mode uses the existing per business `dataMode` in the Khata store. The Business store seeds or clears its own demo data by subscribing to `dataMode` changes (the same pattern the other stores already use). Demo data is never in backups.

S6. Backup: Business data goes in an additive top level key `businessKhata`. The shared format stays `filernow-khata-backup` version 1, the dashboard parser ignores unknown keys. Align with the web before it adopts the key.

S7. Derived values are never stored: stock on hand, sold quantity, bill totals, bill status, cash in hand, party balance.

### Types sketch (final names are decided in 4B1)

```ts
export const STOCK_UNIT_PRESETS = ["pcs", "kg", "g", "litre", "ml", "dozen", "box", "pack", "meter"] as const; // custom text allowed

export interface IStockItem {
  id: string; name: string; sku?: string; category?: string; unit: string;
  buyRate: number; sellRate: number; openingQty: number; lowStockAt?: number;
  supplierId?: string; note?: string; createdAt: string; updatedAt: string;
}
export type StockMoveKind = "in" | "out" | "adjust";
export interface IStockMove {
  id: string; itemId: string; kind: StockMoveKind; qty: number; rate: number; date: string;
  reason?: "purchase" | "sale" | "return" | "damage" | "manual";
  partyId?: string; billId?: string; note?: string; createdAt: string;
}
export type BillKind = "sale" | "purchase";
export interface IBillLine { id: string; itemId?: string; name: string; unit?: string; qty: number; rate: number }
export interface IBill {
  id: string; kind: BillKind; number: string; partyId?: string; date: string; dueDate?: string;
  lines: IBillLine[]; discount: number; discountType: "amount" | "percent"; taxPercent: number;
  note?: string; templateId: "classic" | "modern" | "receipt"; updateStock: boolean;
  createdAt: string; updatedAt: string;
}
export interface ICashEntry {
  id: string; direction: "in" | "out"; amount: number; date: string; time?: string;
  categoryId: string; partyId?: string; billId?: string; note?: string; createdAt: string;
}
export interface IBillSettings {
  businessName: string; address?: string; phone?: string; taxId?: string; footer?: string;
  templateId: "classic" | "modern" | "receipt"; accent: string; showUnit: boolean; showDiscount: boolean;
}
export interface BusinessKhataData {
  stockItems: IStockItem[]; stockMoves: IStockMove[]; bills: IBill[];
  cashEntries: ICashEntry[]; cashCategories: ICategory[]; openingCash: number; settings: IBillSettings;
}
// types.ts additions
export interface IParty { /* existing */ role?: string; address?: string }
export interface IExpenseEntry { /* existing */ source?: { type: "bill" | "cash" | "daily"; id: string } }
```
A bill's paid amount is derived from cash entries that carry its `billId`. There is no stored "paid" number to drift.

---

## 4. The three books

### Stockbook
1. List columns: name, in stock (with unit), "sold X of Y" (derived), buy and sell rate, supplier chip, status chip (In stock, Low, Out).
2. Tabs: All, In stock, Low, Out. Sort: name, quantity, stock value, recently updated. Search: name, SKU, supplier. Pagination. Export. Full create, edit, delete.
3. Add item sheet sections: Item (name, category, unit), Pricing (buy, sell, live margin hint), Quantity (opening quantity, low stock alert), Supplier (party picker, name and contact shown), Note.
4. Stock in and out sheet: item, kind, quantity, rate, date, optional party, note, shows the resulting stock before saving.
5. Stats: Items, Low stock, Out of stock, Stock value (quantity times buy rate). Charts: value by category donut, top moving items bar.
6. Deleting an item with movements asks for confirmation and removes its movements; bills keep their line text.

### Billbook
1. Bill: kind (sale or purchase), auto number per business with prefix (INV 0001, PUR 0001), party (walk in allowed), date, due date, lines from stock items (rate prefilled, editable) or custom lines, discount (amount or percent), tax percent, note and terms, template.
2. Payment: "Paid now" creates a linked cash entry. More payments later through "Receive payment" or "Make payment", also cash entries with `billId`.
3. Status is derived: Unpaid, Partial, Paid, Overdue.
4. Effects (all in one store action): stock lines create stock out (sale) or stock in (purchase) movements when "Update stock" is on; the unpaid portion with a party creates one derived Udhaar entry (sale uses `diya`, purchase uses `liya`); each payment creates one derived settlement entry. Editing a bill replaces all of its derived records together, deleting a bill removes them after a confirmation that lists what will be removed.
5. Templates: three defaults (Classic, Modern, Receipt 58 mm) plus settings (business name, address, phone, tax id, footer note, accent colour, show unit, show discount). PDF through expo print, shared through the share sheet. This is the third PDF in the app: extract the shared PDF style into `export-format.ts` at that point.
6. List: tabs All, Sale, Purchase; filters Unpaid, Partial, Paid, Overdue; search by number or party; sort by date, amount, due date; pagination; export; full CRUD.
7. Stats: Sales, Purchases, To collect, To pay. Charts: monthly sales vs purchases bar, status donut, top customers.

### Cashbook
1. Cash in and cash out entries: amount, date and time, category (its own business list: Sale, Purchase, Rent, Salary, Utilities, Transport, Other, plus custom), optional party, optional bill, note.
2. Selecting a bill auto fills party and amount (remaining due) and blocks paying more than remains. The bill link is optional: the owner can always add plain cash in or out.
3. Cash in hand = opening cash + cash in minus cash out (opening cash is one number per business).
4. Filters: All, In, Out; search; sort; export; full CRUD.
5. Stats: Cash in hand, Cash in, Cash out, Net this month (honest month over month trend). Charts: cash flow bar, category donut.
6. Extension after 4B6, only if wanted: link a cash out to stock items (purchase) so it also creates stock in movements.

---

## 5. Entry modal standard (every new sheet)

1. Header with icon, title, one line subtitle.
2. Sections in the order the user thinks: Who, What, How much, When, Note.
3. A hint under every field. Translated errors that clear on typing.
4. Pickers open as sheets through `useSheetSwap`. Dates through `DateTimeFields`. Single choices through `ChoiceRow`. Party through the shared `PartyPickerSheet`.
5. The footer button shows the live result ("Save bill, Rs 12,500").
6. Height ratio 0.85 for long forms.
7. Icons coloured only through the `Icon` component.

---

## 6. Phases (each ends with `npm run check` green and its device checklist, in Live and Demo, LTR and RTL)

**4B0 Prerequisites (small, first)**
1. Udhaar and Party list: add the compact backup panel and top bar actions like Daily (data mode, export, backup and restore). Categories are not applicable to Udhaar (fixed types).
2. Generalize `UdhaarPartyPickerSheet` into `PartyPickerSheet` (type filter, recents, inline add with role dropdown and custom role).
3. Party fields `role` and `address`: type, migration, backup parse, party form (key remount instead of the reset effect, closes N9), bulk import column, role chip in lists.
4. Daily: party chip on rows, party filter in the list.
5. Party detail: Activity tab (read only list with totals).
6. Settlement toggle component, used in Daily first.
7. AGENTS.md: update the types rule.
8. Contacts import as specified in P10.

**4B1 Business foundation**
1. Types, store, `useBusinessKhataData`, demo seeds, backup `businessKhata` key, migration, tests.
2. Extract the list scaffold from Daily (header with filters, search, sort, pagination, empty states) and a generic month over month stat helper. Daily must look and behave exactly as before.
3. Business screen with three tabs and empty states.

**4B2 Stockbook** (items are needed by bills)

**4B3 Cashbook, basic** (no bill link yet)

**4B4 Billbook** (needs the unit tests for posting rules first)
1. Bills, lines, totals, status, stock effect, ledger effect, payments as cash entries, templates, PDF.
2. Connect Cashbook bill selection.

**4B5 Party integration**
1. Party tabs: Ledger, Activity, Bills, Stock supplied. Delete rules from P8 across all books.

**4B6 Close out**
1. Full i18n in en, ur, ur-Latn. Device checklist. Backend handoff doc updated with the Business tables. Web follow ups below.

After 4B: 4C Home tiles, FastAPI backend (parties, Udhaar and Business sync), web W4 last.

---

## 7. Web dashboard follow ups (after mobile)

1. Stockbook: replace the free text supplier with a party reference.
2. Billbook: the party dropdown must list real customers and suppliers, not the category list.
3. Add the Activity tab on the party screen and the party chip and filter on Daily.
4. Read and write the `businessKhata` backup key.

---

## 8. Decisions to confirm (recommended default in brackets)

1. One Party directory for everything, P1 to P8 (yes).
2. Settlement toggle in Daily, Cashbook and bill payments, default off (yes).
3. Bill numbers: auto per business with prefix INV and PUR (yes).
4. Three default templates: Classic, Modern, Receipt 58 mm (yes).
5. Cashbook has its own category list (yes).
6. Business data phone only until the FastAPI phase (yes).
7. Stock link in Cashbook postponed until after 4B6 (yes).
8. Backup key `businessKhata` inside format version 1 (yes).

## 9. Definition of done for the phase

1. `npm run check` exits 0 and includes the tests.
2. Every phase passes its device checklist in Live and Demo mode, LTR and RTL.
3. Every new stored field is covered by backup, migration and the delete rules.
4. No duplicated block over 10 lines.
5. The PR note lists which of the six stored data checklist items were touched.

## 10. What to share at kickoff

1. `docs/khata-offline-first-sync-backend-handoff.md`.
2. The web dashboard business files and types, packed with `aipack` (see docs/aisync-aimark.md).
3. Answers to section 8, or "use the defaults".
