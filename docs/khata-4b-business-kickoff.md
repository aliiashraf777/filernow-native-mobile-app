<!-- nativeApp\docs\khata-4b-business-kickoff.md -->

# Phase 4B: Business Khata (mobile) · kickoff brief v3

> **The single source of truth for 4B.** Paste it at the start of every 4B chat. Conventions live in `AGENTS.md`.

## Current state

| | |
|---|---|
| **Branch** | `feat/business`; run `git log --oneline -1` for the exact HEAD |
| **4B0** | Complete and owner verified (device tested, every commit hand checked). Last 4B0 commit `6c23e2f` |
| **Pre-4B1 fixes** | Commits A to C: offline unlock, safe delete and sign out, release config (sections 11.15 to 11.17) |
| **`npm run check`** | Green: tsc, expo lint, i18n parity, icon check, jest 13 suites / 45 tests |
| **Khata store** | `filernow-khata` at persist version 8 |
| **4B1** | In progress. Built, waiting for owner review: 4B1-1 types, store, hook, demo, backup (11.18); 4B1-2 list scaffold (11.19); 4B1-3 Business screen (11.20) |
| **Next** | Owner review of 4B1, then 4B2 Stockbook |

## How this file is organised

| Sections | What they hold |
|---|---|
| 1 to 10 | Decisions and the plan |
| 11 | What is already built, with exact names |
| 12 | Rules that came out of the work |
| 13 | What is still open |

> **For AI assistants:** anything in section 11 exists in the code with the exact names given; don't rebuild or rename it. Anything in sections 4 and 6 marked "planned" doesn't exist yet. If you need a name that isn't here, ask for the file (the owner sends it with `aipack <paths>`) instead of guessing.

Version history: v3 adds the full 4B0 record; v2 replaced v1 when the owner changed the architecture.

---

## 1. What Business Khata is

A complete module for retail, grocery and mall stores, with three books:

| Book | What it holds |
|---|---|
| **Stockbook** | Items, stock in and out, low stock, rates, units, supplier |
| **Billbook** | Bills and invoices from stock items, for customers and suppliers; 2 to 3 default templates, customizable invoice details |
| **Cashbook** | Business cash in and cash out (cash, bank, JazzCash, Easypaisa), optionally linked to bills |

> **Separate from Daily.** Business Khata is completely separate from Daily Khata. They share exactly one thing: the Party directory (customers and suppliers). They do not share entries, categories, stores or screens. Daily keeps its own "Cash" option for personal income and expense, and Cashbook is a different feature with a different purpose.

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
Implemented in 4B0 (section 11, items 6 and 10). The cap is `settlementCap(kind, balance, amount)` in `khata/lib/debt.ts`; income and expense totals subtract the settled part with `ownAmounts`; cash and card balances keep the full payment.

P6. **One shared PartyPickerSheet** (the existing Udhaar picker, generalized): search, recents, filter by type, and inline "Add party" with name, phone, role dropdown with recommendations, and custom role text. Used by Daily entry, Udhaar, Stockbook supplier, Billbook, Cashbook.
Implemented in 4B0 as `src/features/party/components/party-picker-sheet.tsx` (section 11, item 2). "Add party" is not a form inside the picker: the picker calls `onAddParty`, the host closes the picker and opens the shared `PartyFormSheet` (role chips, custom role, address) through the sheet swap. Business screens use it the same way.

P7. **How each Business book links to a party**
1. Stock item: `supplierId` (a supplier party). Name and phone come from the party. The table shows a party chip, not free text.
2. Bill: sale bills pick from customers, purchase bills from suppliers (picker filters by type but allows any). "Walk in customer" is allowed: no party, no ledger posting.
3. Cash entry: optional `partyId` and optional `billId`.

P8. **Deleting a party** never deletes money records. Udhaar entries are deleted (with the existing warning). Bills, stock items, cash entries and Daily entries are unlinked and kept.

### Where each record shows

| Record | Chip | Ledger | Activity | Balance |
|---|:-:|:-:|:-:|:-:|
| Udhaar entry | Yes | Yes | Yes | Yes |
| Daily income or expense | Yes | No | Yes | Toggle |
| Bill (credit portion) | Yes | Derived | Yes | Derived |
| Cash entry linked to a bill | Yes | Derived | Yes | Derived |
| Cash entry with party, no bill | Yes | No | Yes | Toggle |
| Stock item (supplier) | Yes | No | Items supplied | No |

**Columns:** Chip = party chip on the row. Ledger = party Ledger tab. Activity = party Activity tab. Balance = changes the party balance.
**Values:** Toggle = only with the settlement toggle. Derived = through one derived Udhaar entry (the bill's credit part, or a payment's settlement).

**P9. Business parties section on the Business home.**
Show parties with at least one bill, stock supplied or cash entry. The chips are All, Customers and Suppliers. Row totals are derived and never stored. Customer rows show Billed, Received and Udhaar balance; supplier rows show Purchased, Paid, Stock supplied and Udhaar balance. Tapping a row opens that party's Activity filtered to Business. The section has two actions: All parties and Add party.
**P10. Contacts import is part of 4B0.**
Use `expo-contacts`. Show a permission rationale sheet before the system prompt, then an Open settings state if permission is denied. Provide a searchable multi-select list with one number per contact; skip duplicates by normalized phone. Apply one type to all selected rows and reuse the BulkPartySheet preview and `addParties`. Save only selected contacts. Make import available from the shared party picker too.
Implemented in 4B0 (section 11, item 8).

**Phone rule:** Pakistani mobiles are still accepted, and international numbers are accepted in E.164 form with the country code stored. WhatsApp reachability cannot be verified offline, so the app accepts the number and the user is responsible for it.
Implemented in 4B0 as `src/features/party/lib/phone.ts`, the only phone normalizer in the app (section 11, item 8). Business forms that take a phone must reuse it.

---

## 3. Data separation and storage

S1. New feature folder `src/features/business-khata/{screens,components,hooks,lib,store,data}`. Do not confuse it with `src/features/business`, which is the business profile switcher.

S2. Its own store, `business-khata-store.ts`, persisted under its own key. Reason: `khata-store.ts` is already about 1,000 lines. Read through one hook, `useBusinessKhataData()`, which mirrors `useBusinessData()`. Never read raw slices in screens.

S3. Types live in `src/features/khata/types/business.ts` (the AGENTS rule becomes: domain types only in `features/khata/types/`). Party additions go in `types.ts`.
Done in 4B0: the AGENTS rule is updated, and the Party additions (`role`, `address`) and `IEntrySource` are in `types.ts`. `business.ts` exists since 4B1-1 (section 11.18).

S4. Data is per business profile id, phone only for now, no server sync until the FastAPI phase. Every Business screen shows the phone only note and the backup panel.

S5. Demo mode uses the existing per business `dataMode` in the Khata store. The Business store seeds or clears its own demo data by subscribing to `dataMode` changes (the same pattern the other stores already use). Demo data is never in backups.

S6. Backup: Business data goes in an additive top level key `businessKhata`. The shared format stays `filernow-khata-backup` version 1, the dashboard parser ignores unknown keys. Align with the web before it adopts the key.

S7. Derived values are never stored: stock on hand, sold quantity, bill totals, bill status, cash in hand, party balance.

### Types sketch (final names are decided in 4B1)

```ts
export type PaymentMethod = "cash" | "bank" | "jazzcash" | "easypaisa"; // same values as the web paymentMethod
export const PAYMENT_METHODS: readonly PaymentMethod[] = ["cash", "bank", "jazzcash", "easypaisa"];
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
  method?: PaymentMethod; // missing = "cash"

}
export interface IBillSettings {
  businessName: string; address?: string; phone?: string; taxId?: string; footer?: string;
  templateId: "classic" | "modern" | "receipt"; accent: string; showUnit: boolean; showDiscount: boolean;
}
export interface BusinessKhataData {
  stockItems: IStockItem[]; stockMoves: IStockMove[]; bills: IBill[];
  cashEntries: ICashEntry[]; cashCategories: ICategory[]; openingCash: number; settings: IBillSettings;
}
// types.ts additions: DONE in 4B0, these are the real names
export interface IParty { /* existing */ role?: string; address?: string }
export type EntrySourceType = "bill" | "cash" | "daily";
export const ENTRY_SOURCE_TYPES: readonly EntrySourceType[] = ["bill", "cash", "daily"];
export interface IEntrySource { type: EntrySourceType; id: string }
export interface IExpenseEntry { /* existing */ source?: IEntrySource }
```
Only `source.type === "daily"` is written today. 4B3 and 4B4 write `"cash"` and `"bill"`; the backup parser already accepts all three.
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
5. Templates: three defaults (Classic, Modern, Receipt 58 mm) plus settings (business name, address, phone, tax id, footer note, accent colour, show unit, show discount). PDF through expo print, shared through the share sheet. The shared PDF style already exists since 4B0: `pdfTableHtml(PdfTable)` in `khata/lib/export-format.ts` (used by the party list export). In 4B4 move `export-transactions-data.ts` and `party-export.ts` onto it too (TECH-DEBT 15) and build the bill templates on the same tokens.
8. Posting rules from 4B0 that bills must follow: each derived record carries `source: { type: "bill", id }`; a payment never settles more than the bill still owes (same idea as `settlementCap`); deleting or editing the bill removes or replaces every record with its source, exactly like the Daily delete cascade (`applySettlement(entry, { settle: false })` in the store). Unit tests for these rules come first (pattern: `khata/lib/__tests__/settlement.test.ts`).
6. List: tabs All, Sale, Purchase; filters Unpaid, Partial, Paid, Overdue; search by number or party; sort by date, amount, due date; pagination; export; full CRUD.
7. Stats: Sales, Purchases, To collect, To pay. Charts: monthly sales vs purchases bar, status donut, top customers.

### Cashbook
1. Cash in and cash out entries: amount, date and time, category (its own business list: Sale, Purchase, Rent, Salary, Utilities, Transport, Other, plus custom), optional party, optional bill, note.
2. Selecting a bill auto fills party and amount (remaining due) and blocks paying more than remains. The bill link is optional: the owner can always add plain cash in or out.
3. Cash in hand = opening cash + cash in minus cash out, over every method (opening cash is one number per business). Cashbook tracks money, whatever form it came in: cash, bank, JazzCash or Easypaisa all count in the one total. Cards stay a Daily Khata feature (maybe Business later).
4. Each entry has a method (cash, bank, JazzCash, Easypaisa; default cash). Icons: lucide `Banknote` and `Landmark` through `<Icon>`; the official JazzCash and Easypaisa marks from `assets/images/payment-methods/` (192 px, transparent).
5. Filters: All, In, Out, plus a method filter (All methods, Cash, Bank, JazzCash, Easypaisa) that narrows the list and the totals; search; sort; export; full CRUD.
5. Stats: Cash in hand, Cash in, Cash out, Net this month (honest month over month trend). Charts: cash flow bar, category donut.
6. Extension after 4B6, only if wanted: link a cash out to stock items (purchase) so it also creates stock in movements.
7. Reuse from 4B0: a cash entry with a party and no bill shows the shared `SettlementToggle` (`party/components/settlement-toggle.tsx`) exactly like Daily, with the same cap. Cashbook income and expense totals must count only each entry's own part (generalize `settledByDaily`/`ownAmounts` to read `source.type === "cash"`), while cash in hand keeps the full amount.

---

## 5. Entry modal standard (every new sheet)

1. Header with icon, title, one line subtitle.
2. Sections in the order the user thinks: Who, What, How much, When, Note.
3. A hint under every field. Translated errors that clear on typing.
4. Pickers open as sheets through `useSheetSwap`. Dates through `DateTimeFields`. Single choices through `ChoiceRow`. Party through the shared `PartyPickerSheet`. Short multi choice chips through `ChipGroup`. Deletes through `ConfirmModal` (see `DeleteEntryModal`).
5. The footer button shows the live result ("Save bill, Rs 12,500").
6. Height ratio 0.85 for long forms.
7. Icons coloured only through the `Icon` component.

---

## 6. Phases

> Each phase ends with `npm run check` green and its device checklist in Live and Demo, LTR and RTL.

| Phase | Scope | Status |
|---|---|---|
| 4B0 | Prerequisites | Done |
| Pre-4B1 | Offline unlock, safe delete and sign out, release config | Done (A to C) |
| 4B1 | Business foundation | In progress (4B1-1 to 4B1-3 built, not yet reviewed) |
| 4B2 | Stockbook | Planned |
| 4B3 | Cashbook, basic | Planned |
| 4B4 | Billbook | Planned |
| 4B5 | Party integration | Planned |
| 4B6 | Close out | Planned |

### 4B0 Prerequisites (done)
`6364644` to `6c23e2f`, full record in section 11.
1. Udhaar and Party list: add the compact backup panel and top bar actions like Daily (data mode, export, backup and restore). Categories are not applicable to Udhaar (fixed types).
2. Generalize `UdhaarPartyPickerSheet` into `PartyPickerSheet` (type filter, recents, inline add with role dropdown and custom role).
3. Party fields `role` and `address`: type, migration, backup parse, party form (key remount instead of the reset effect, closes N9), bulk import column, role chip in lists.
4. Daily: party chip on rows, party filter in the list.
5. Party detail: Activity tab (read only list with totals).
6. Settlement toggle component, used in Daily first.
7. AGENTS.md: update the types rule.
8. Contacts import as specified in P10.

### 4B1 Business foundation (in progress)
1. Built in 4B1-1 (section 11.18): types, store, `useBusinessKhataData`, demo seeds, backup `businessKhata` key, migration, tests.
2. Built in 4B1-2 (section 11.19). Extract the list scaffold from Daily (header with filters, search, sort, pagination, empty states) and a generic month over month stat helper. Daily must look and behave exactly as before. Since 4B0 the Daily screen also has: the party filter button and clear chip (`activePartyFilter`, derived), the compact backup panel, `ExportFlow` with `transactionExporters`, `DeleteEntryModal`, the settled hint on rows (`settledByDaily`), and the shared `PAGE_SIZE`. The scaffold must keep all of them.
3. Built in 4B1-3 (section 11.20). Business screen with three tabs and empty states, each with the compact `KhataBackupPanel` and an export button wired through the `Exporters` contract (`khata/lib/export-file.ts`).

### 4B2 Stockbook
Items are needed by bills.

### 4B3 Cashbook, basic
No bill link yet.

### 4B4 Billbook
Needs the unit tests for posting rules first.
1. Bills, lines, totals, status, stock effect, ledger effect, payments as cash entries, templates, PDF.
2. Connect Cashbook bill selection.

### 4B5 Party integration
1. Party tabs: Ledger, Activity, Bills, Stock supplied. Delete rules from P8 across all books.
2. Ledger and Activity already exist since 4B0 (`PartyViewTabs`, `party/lib/party-activity.ts`). Extend `partyActivity` and `ACTIVITY_FILTERS` with bills, cash entries and stock instead of writing a second activity list.

### 4B6 Close out
1. Full i18n in en, ur, ur-Latn. Device checklist. Backend handoff doc updated with the Business tables. Web follow ups below.

After 4B: 4C Home tiles, FastAPI backend (parties, Udhaar and Business sync), web W4 last.

---

## 7. Web dashboard follow ups (after mobile)

1. Stockbook: replace the free text supplier with a party reference.
2. Billbook: the party dropdown must list real customers and suppliers, not the category list.
3. Add the Activity tab on the party screen and the party chip and filter on Daily.
4. Read and write the `businessKhata` backup key.

---

## 8. Decisions (all confirmed by the owner)

| # | Decision |
|:-:|---|
| 1 | One Party directory for everything, P1 to P8 |
| 2 | Settlement toggle in Daily, Cashbook and bill payments, default off |
| 3 | Bill numbers: auto per business with prefix INV and PUR |
| 4 | Three default templates: Classic, Modern, Receipt 58 mm |
| 5 | Cashbook has its own category list |
| 6 | Business data phone only until the FastAPI phase |
| 7 | Stock link in Cashbook postponed until after 4B6 |
| 8 | Backup key `businessKhata` inside format version 1 |
| 9 | Offline unlock (pre-4B1, closes the decision part of TECH-DEBT 12): the first sign in on a phone needs the internet; after it, App Lock checks the PIN or fingerprint on the phone, with no network. An expired server session (401) never signs the user out: phone data stays usable and only syncing waits for a fresh sign in. A reinstall or a new phone needs the internet, and phone-only data comes back only from a backup |
| 10 | Sign out (pre-4B1): signing out keeps the account's data on the phone, keyed by its business ids, so another account never sees it. A second action, "Sign out and erase this phone's data", shows the counts, offers "Back up first" and then removes everything through `purgeBusinessData`. Encrypting the stores at rest is TECH-DEBT 18, before release |
| 11 | Delete Business (pre-4B1): the row stays visible but dimmed and opens an info popup until the backend has `DELETE /businesses/{id}` (TECH-DEBT 17). A phone-only delete would come back on the next refresh |
| 12 | Release identity (pre-4B1 C): Android `package` and iOS `bundleIdentifier` are `com.filernow.khata` (the filernow.com domain reversed, the store convention). They can never change after the first store upload. Slug `filernow-khata`. Splash: white background with the red app icon (a primary red background would swallow the red logo). `userInterfaceStyle: "light"` until the dark theme ships (TECH-DEBT 19) |
| 13 | Cashbook money rule (pre-4B1): every method counts in cash in hand; the method is a label and a filter, not a separate balance (section 4, Cashbook) |

## 9. Definition of done for the phase

1. `npm run check` exits 0 and includes the tests.
2. Every phase passes its device checklist in Live and Demo mode, LTR and RTL.
3. Every new stored field is covered by backup, migration and the delete rules.
4. No duplicated block over 10 lines.
5. The PR note lists which of the six stored data checklist items were touched.

## 10. What to share at kickoff

1. This file (version 3) and AGENTS.md. Link the GitHub repo on branch feat/business.
2. `docs/khata-offline-first-sync-backend-handoff.md` and `docs/TECH-DEBT.md`.
3. The web dashboard business files and types, packed with `aipack` (see docs/aisync-aimark.md).
4. Section 8 is answered: use the defaults.

---

## 11. 4B0 implementation record (what exists now, exact names)

Range 33824b4 to 6c23e2f on feat/business, 19 commits, one per item plus review fixes. Every commit leaves `npm run check` green. Paths are under `src/` unless they start with `docs/` or are root files.

### 11.1 Commit map

| # | Commit | What |
|---|---|---|
| 1 | 6364644 | Backup panel and top bar parity for Udhaar and Party |
| 2 | 2a5a9ec | UdhaarPartyPickerSheet generalized into PartyPickerSheet |
| 3 | b7678d7 | Party role and address (store version 8) |
| 4 | bd21381 | Party chip and party filter on Daily |
| 5 | c43ea1c | Activity tab on the party screen |
| 6 | a0639ec | Settlement toggle, used in Daily |
| 7 | cb723c2 | AGENTS.md types rule |
| 8 | 26d4fe7 | Contacts import, one phone rule, Party guide |
| 9 | f3a13b5 | Only the top bottom sheet renders the sheet Toaster |
| 10 | 7b895ef | Settlement settles only what is owed; the rest stays income or expense |
| 11 | e7c699c | Test: sync moves settlement links to server ids |
| 12 | d95f575 | Import order in export files; Udhaar uses the shared PAGE_SIZE |
| 13 | 60be5b9 | Daily and Udhaar deletes use a shared DeleteEntryModal |
| 14 | 911ae30 | After a contacts import, the picker reopens only when parties were added |
| 15 | 6d980a0 | Restore fills a missing party role or address without overwriting |
| 16 | 1e4a165 | Party report export shows role and address |
| 17 | 590a7bf | Contacts permission moved into useDeviceContacts (no eslint disable) |
| 18 | c09d0c9 | Habit useMemo removed in Daily, party picker and Activity |
| 19 | 6c23e2f | Contacts list no longer stuck on "Reading contacts" |

### 11.2 Item 1: backup panel, export and top bar parity
1. `features/khata/lib/export-file.ts`: `ExportKind = "pdf" | "xlsx" | "csv"` and `Exporters = Record<ExportKind, (name, mode) => Promise<DeliverResult>>`. Any screen that exports passes an `Exporters` object.
2. `features/khata/components/export-flow.tsx`: takes `exporters: Exporters` (it used to take `buildInput`).
3. `features/khata/lib/export-transactions-data.ts`: `transactionExporters(build)` for Daily and Udhaar. `TransactionsExport` has `title, entries, categoryLabel, partyName, cardLabel, settled?`.
4. `features/khata/lib/export-format.ts`: `pdfTableHtml(PdfTable)`, the shared PDF table style on theme tokens, plus `toCsv`, `escapeHtml`.
5. `features/khata/components/khata-backup-panel.tsx`: `KhataBackupPanel({ compact })`. Compact = one row with guide, Back up, Restore. Used on Daily, Udhaar and Party list; the Khata home keeps the full card.
6. `features/party/lib/party-list-export.ts`: `partyListExporters(build)`: name, phone, type, role, address, balance, status.
7. Party list header: export button and `ExportFlow`.

### 11.3 Item 2: PartyPickerSheet
1. `features/party/components/party-picker-sheet.tsx`. Props: `visible, onClose, onSelect(party | null), onAddParty?, onImportContacts?, selectedId?, initialType?, allowNone?, noneLabel?, title?, subtitle?`.
2. Search over name, phone and role label. Type chips (All, Customer, Supplier) through `ChipGroup`. Recents: 3 most recent parties from entries (`recentPartyIds` in `party/lib/party.ts`), shown only when there are more than 3 parties and no search or type filter. 10 per page.
3. "No party" row only with `allowNone` (Daily entry uses it; the Daily filter uses `noneLabel` "All parties").
4. `udhaar-party-picker-sheet.tsx` is deleted. Locale keys moved from `khata.udhaar.picker` to `party.picker`.
5. `features/khata/hooks/use-paged-list.ts` exports `PAGE_SIZE = 10`, the only page size constant (Daily, Udhaar, picker, contacts, Activity all import it).

### 11.4 Item 3: party role and address
1. `features/khata/types/types.ts`: `PARTY_ROLE_DEFAULT_TYPE` (customer → customer, supplier → supplier, wholesaler → supplier, retailer → customer, distributor → supplier, employee → supplier, landlord → supplier, lender → supplier, borrower → customer, family → customer, other → customer), `PartyRolePreset`, `PARTY_ROLE_PRESETS`, `PARTY_ROLE_MAX = 24`, `PARTY_ADDRESS_MAX = 160`. `IParty.role?` holds a preset key or custom text; `IParty.address?`. `NewParty` includes both.
2. `features/party/lib/party.ts`: `isRolePreset`, `partyRoleLabel` (preset → translated label, custom → as typed), `cleanRole`, `cleanAddress` (the only place that trims and clips).
3. Store `features/khata/store/khata-store.ts`: `cleanParty` used by `addParty`, `addParties`, `updateParty`. Persist version 8; `migrate` step `version < 8` cleans parties in `data` and `demoData`.
4. Backup `features/khata/lib/khata-backup.ts`: role and address parsed through the same cleaners. Restore fills a missing role or address on a party that already exists, never overwrites (commit 15, test `restore-party.test.ts`).
5. `features/party/components/party-form-sheet.tsx`: `PartyFormSheet` wrapper counts opens; the body is keyed `${party?.id ?? "new"}:${openCount}`, so it remounts fresh, no reset effect (closes N9). Role chips set the type from the role's default; "Other" shows a custom role input; address field.
6. `features/party/schemas.ts`: `rolePreset`, `roleCustom`, `address`; phone through `phone.ts`.
7. Bulk import (`party/lib/party-bulk.ts`, `bulk-party-sheet.tsx`): optional 4th column = role; a preset role also fills the type.
8. `party/components/party-role-chip.tsx`: `PartyRoleChip` in PartyRow, the picker and the party screen. Address shown on the party screen.
9. Exports: party list export and the per party report (XLSX header rows and PDF band) include role and address.
10. Demo parties have roles.

### 11.5 Item 4: Daily party chip and filter
1. `features/khata/components/transaction-row.tsx`: props `partyName?` (chip) and `settled?` (see 11.7).
2. `transaction-list-header.tsx`: `footer` slot (the active filter chip sits there).
3. `features/khata/screens/daily-khata-screen.tsx`: `partyFilter` state; `activePartyFilter` is derived (a deleted party clears the filter by itself, no effect). Tab counts, search, sort, pagination and export all follow the filtered list. Filter button (UsersRound icon) opens PartyPickerSheet with `allowNone` and "All parties".

### 11.6 Item 5: party Activity tab
1. `features/party/lib/party-activity.ts`: `partyActivity(entries, partyId)` → `{ rows, received, paid, counts }`, newest first; `ACTIVITY_FILTERS = ["all", "income", "expense", "debt"]`. `received`/`paid` are cash totals (full payment amounts).
2. `party/components/party-view-tabs.tsx` (`PartyViewTabs`, `PartyView = "ledger" | "activity"`) and `party-activity-summary.tsx` (`PartyActivitySummary`).
3. `features/party/screens/party-detail-screen.tsx`: one FlatList for both views (a `ListItem` union, no nested lists); Activity is read only (`TransactionRow` without edit/delete), with search, filter chips and 10 per page. Activity never changes the balance (P3).

### 11.7 Items 6 and 10: settlement (P5)
1. Types: `EntrySourceType`, `ENTRY_SOURCE_TYPES`, `IEntrySource`, `IExpenseEntry.source?` (section 3).
2. `features/khata/lib/debt.ts` (the only home of sign and settlement rules):
   1. `settlementDebtType(kind)`: income → `diya_wapis_liya` (they repay you), expense → `liya_wapis_diya` (you repay them).
   2. `isSettlementOf(entry, dailyId)`.
   3. `balanceBefore(entries, partyId, dailyId?)`: the party balance without that entry's own settlement.
   4. `settlementCap(kind, balance, amount)`: min(payment, what is owed in that direction), never below 0. Income settles only a positive balance (they owe you), expense only a negative one (you owe them).
   5. `settledByDaily(entries)`: Map of Daily entry id → settled amount.
   6. `ownAmounts(entries, settled?)`: income and expense reduced to their own part. Pass `settled` from the full list when `entries` is a filtered slice.
3. Store: `EntryOptions = { settle?: boolean; settleAmount?: number }`. `addEntry(entry, options?)`, `updateEntry(id, patch, options?)`. Inside: `settlementOf(dailyId)` and `applySettlement(daily, options)`. Amount = min(cap, settleAmount ?? existing settlement ?? cap); 0 means no settlement. `settle: false` removes it; left out keeps what exists (clamped). Delete of a Daily entry removes its settlement (`{ settle: false }`), in demo, local and queued paths.
4. Sync: after upload, `uploadedIds` maps `local-…` → `srv-…` and `relinkSource` rewrites `source.id` (test `settlement-sync.test.ts`).
5. Backup parses `source` with the `ENTRY_SOURCE_TYPES` whitelist.
6. UI `features/party/components/settlement-toggle.tsx`: `SettlementToggle({ kind, partyName, balance, amount, value, onChange, settleAmount, onSettleAmountChange })`. Shows who owes whom, the editable "Amount that settles udhaar" (empty = as much as owed) and the split line ("Rs 11,000 is saved as … Rs 39,000 stays income"). Disabled when nothing is owed (`ToggleSwitch` has `disabled`). Used in `features/khata/components/detailed-entry-sheet.tsx`, which passes `settleAmount` to the store and pre-fills it from the existing settlement when editing.
7. Totals: `use-daily-stats.ts` (Income/Expense cards and month deltas), `use-daily-charts.ts` (trend and category breakdown) and export totals use `ownAmounts`. Card balances and cash flow keep the full amount. Rows show "Rs X to udhaar" under the amount (Daily and Activity).
8. Example: Ali owes 11,000 and pays 50,000 with the toggle on → ledger gets 11,000 "diya wapis liya", balance 0, Income card +39,000, card/cash +50,000.

### 11.8 Item 7: AGENTS.md
Types rule: domain types only in `features/khata/types/` (`types.ts` for Khata, Udhaar and Party; `business.ts` for Business Khata). Plus the settlement rule (section 12).

### 11.9 Item 8: contacts import, phone rule, Party guide
1. `features/party/lib/phone.ts`: `normalizePhone`, `isValidPhone` (Pakistani mobile `^(\+92|0)3\d{9}$` or E.164 `^\+[1-9]\d{7,14}$`), `phoneKey` (0300… and +92300… give the same key). Used by party schemas, bulk import and contacts.
2. `features/party/lib/party-contacts.ts`: `RawContact`, `ContactChoice`, `contactChoices(contacts, parties)` (first valid number per contact, no nameless or numberless rows, same number shown once, `exists` when a party already has it), `contactsToBulkText`.
3. `features/party/hooks/use-device-contacts.ts`: `useDeviceContacts(visible)` → `{ stage, contacts, ask }`. Stages: checking, rationale, denied, loading, list, failed. Reads only full name and phones (`Contact.getAllDetails([ContactField.FULL_NAME, ContactField.PHONES])`, expo-contacts ~57.0.9). `ask` wraps the system prompt in `suspendLockWhile` so the PIN lock does not fire behind it. The effect never sets a stage it depends on before its async work finishes (that was the 6c23e2f bug).
4. `party/components/contacts-import-sheet.tsx`: rationale, denied with Open settings, searchable multi-select, 10 per page, one type for all; rows derived during render so new parties grey out at once.
5. `party/components/contacts-import-flow.tsx`: contacts → BulkPartySheet preview (`initialText`) → `addParties`. `onClose(added)`: hosts reopen the picker only when `added > 0`.
6. Entry points: Party list header button, PartyPickerSheet `onImportContacts` (Udhaar and Daily entry).
7. `app.json`: expo-contacts plugin with `contactsPermission` text; `android.blockedPermissions: ["android.permission.WRITE_CONTACTS"]` (read only).
8. `party/components/party-guide-sheet.tsx`: `PartyGuideSheet`, 6 steps (what a party is, ledger, activity, settlement, deleting, adding many) plus a note; opened from the Party list.

### 11.10 Shared pieces added or fixed in 4B0
1. `lib/toast.ts`: `useOwnsSheetToaster(mounted)`; `components/ui/bottom-sheet.tsx` renders the sheet `Toaster` only in the top mounted sheet (fixes the sonner "Multiple Toaster id=sheet" warning).
2. `features/khata/components/delete-entry-modal.tsx`: `DeleteEntryModal({ entry, onClose, onConfirm })` on `ConfirmModal`, says when the settlement goes too. Daily and Udhaar use it; no `Alert.alert` left there.
3. `components/ui/toggle-switch.tsx`: `disabled` prop.

### 11.11 Locale keys added (en, ur, ur-Latn, same order)
1. `party`: `roles.*`, `picker.*`, `views.*`, `activity.*`, `settlement.*` (labelIncome, labelExpense, theyOwe, youOwe, clear, offHint, amountLabel, amountHint, splitIncome, splitExpense, nothingOwed), `contacts.*`, `guide.*`, `listExport.*`, `export.role`, `export.address`, `list.exportA11y`, form phone/role/address hints and errors, `bulk.errRole`, `bulk.errPhone`, `bulk.placeholder`.
2. `khata`: `row.party`, `row.settled`, `deleteEntry.withSettlement`.

### 11.12 Tests (jest, 7 suites, 24 tests)
`khata/lib/__tests__/`: `debt.test.ts`, `khata-backup.test.ts`, `settlement.test.ts` (add, edit, cap at what is owed, 50,000 vs 11,000 case, expense with nothing owed, toggle off, delete cascade, backup of `source`), `settlement-sync.test.ts`, `restore-party.test.ts`. `party/lib/__tests__/`: `party.test.ts`, `phone-contacts.test.ts`. Tests that touch the store mock `@/lib/id` (variable named `mock…`) and `@/lib/toast`.

### 11.13 Stored data checklist (AGENTS.md 1 to 6) for 4B0

| # | Check | What 4B0 did |
|:-:|---|---|
| 1 | Type and default | `role`, `address`, `source` are optional; no EMPTY change |
| 2 | Version | 7 → 8 with migrate (parties cleaned). The settled amount lives on the existing Udhaar entry, so no further bump |
| 3 | Backup | `role`, `address`, `source` parsed; restore adds missing parties and fills a missing role or address |
| 4 | Delete | Daily delete removes its settlement; `deleteParty` removes Udhaar entries (settlements included) and unlinks the rest (P8) |
| 5 | Exports and demo | Exports include role, address and own part totals; demo parties have roles; demo data never in backups |
| 6 | UI = store | Settlement toggle hidden without a party, disabled when nothing is owed; the store saves nothing in both cases |

### 11.14 Device checklist (passed by the owner)
Live and Demo, LTR and RTL (ur): party form role chips and address; picker search, recents, pages; Daily party filter and export; Activity totals and pages; settlement add, edit, partial, off, delete; contacts import; one toast in stacked sheets.

### 11.15 Pre-4B1 commit A: offline unlock
1. `app-lock/hooks/use-lock-on-background.ts`: the suspension check now runs before the lock (it used to run after `lock()`, so a picker or share sheet open over 30 s still locked the app).
2. `auth/lib/pin-verifier.ts`: `rememberPin(phone, pin)` saves `salt:sha256(salt:pin)` in SecureStore (`storage/secure-session.ts`, key `filernow.pin.<phone>`, `getPinVerifier`/`setPinVerifier`/`clearPinVerifier`); `checkPinOffline(phone, pin)` returns true, false, or null when there is no verifier yet. Saved after every successful `loginWithPin` and `registerAccount`.
3. `auth/lib/session.ts`: `unlockWithPin` checks locally and asks the server only when there is no verifier. `restoreBiometricSession` also accepts an expired session, so the fingerprint unlocks offline.
4. `LoginPinScreen` has `mode: "login" | "unlock"`; `AppLockGate` passes `"unlock"`. An "Offline?" link with an info icon opens `OfflineUnlockSheet` (4 steps and a note, `auth.offline.*`).
5. `auth-store.ts`: `sessionExpired` (persisted) and `expireSession()`. The API's 401 hook calls `expireSession` instead of `signOut`. `useIsSignedIn` counts an expired session as signed in. `loadSession` keeps the phone when the session expired.
6. `khata-store.ts`: cached server data is cleared on sign out only (`prev.phone && !s.phone`), not when the token goes away, so the last synced entries stay visible.
7. `KhataSyncBar`: with an expired session it shows `sync.sessionExpired` and a "Sign in to sync" button that opens `/(auth)/login-pin` with `reauth=1`; the route goes back after the login.
8. `components/ui/guide-steps.tsx`: `GuideSteps`, the numbered step cards, extracted from `PartyGuideSheet` (now used by Party and offline unlock guides).
9. Test `auth/lib/__tests__/pin-verifier.test.ts`.
10. Not done (TECH-DEBT 12 remainder): an account list on the login screen to switch between accounts offline. The verifier is already stored per phone, so this is UI only.

### 11.16 Pre-4B1 commit B: safe delete and sign out
1. `lib/business-data.ts`: `registerBusinessPurger(fn)` and `purgeBusinessData(ids)`. `khata-store.ts` registers a cleaner that removes `data`, `remote`, `demoData` and `dataMode` for the business. Every new store that keys data by business (Business Khata from 4B1) must register one. Test `lib/__tests__/business-data.test.ts`.
2. `auth/components/sign-out-sheet.tsx`: `SignOutSheet` with "Sign out, keep my data", "Back up first (Khata)" (opens the Khata tab) and "Sign out and erase this phone's data" (red, then a `ConfirmModal` with record, party and queue counts). Erase runs `purgeBusinessData` for the account's businesses, clears the PIN verifier and the fingerprint login for that phone, then logs out. Used by More and Settings; no `Alert.alert` left there. Fix 1: the sheet selects `businesses` and derives the ids in render (a selector that mapped looped forever and crashed More).
3. More: Delete Business is `dimmed` (new `MoreRow` prop) and opens an info `ConfirmModal` (new `info` prop: info icon, one button). `business-store.deleteBusiness` is kept but not wired (comment points to TECH-DEBT 17). The old `deleteBusinessTitle`/`deleteBusinessMessage`/`businessDeleted`/`needOneBusiness` keys stay for stage 2.
4. Locale keys: `auth.logout.*` (subtitle, message, keep, backupFirst, erase, eraseTitle, eraseMessage, eraseConfirm), `more.deleteBusinessUnavailable*`, `common.actions.ok`.

### 11.17 Pre-4B1 commit C: release config and cleanup
1. `app.json`: `slug` `filernow-khata`, `android.package` and `ios.bundleIdentifier` `com.filernow.khata`, splash `backgroundColor` `#FFFFFF`, `userInterfaceStyle` `light`.
2. `assets/images/payment-methods/jazzcash.png` and `easypaisa.png`: the official marks (no wordmark), 192 x 192, transparent, from the owner's files. Ready for 4B1; not used yet.
3. Removed unused `home/components/shortcut-card.tsx`, `ShortcutItem` and `KHATA_SHORTCUTS`.
4. `language.globeA11y` says Roman Urdu instead of Hindi (3 locales).
5. Docs: TECH-DEBT N10 (`xlsx`), 19 (dark theme), 20 (sync retry safety); backend handoff "Open question for the backend developer"; architecture failure table.

### 11.18 4B1-1: Business Khata types, store, hook, demo, backup
1. `khata/types/business.ts`: `IStockItem`, `IStockMove`, `IBill`, `IBillLine`, `ICashEntry` (with `method?: PaymentMethod`), `IBillSettings`, `BusinessKhataData`, the `as const` lists (`STOCK_UNIT_PRESETS`, `STOCK_MOVE_KINDS`, `STOCK_MOVE_REASONS`, `BILL_KINDS`, `BILL_TEMPLATES`, `DISCOUNT_TYPES`, `PAYMENT_METHODS`, `CASH_DIRECTIONS`), `DEFAULT_BILL_SETTINGS`, `EMPTY_BUSINESS_KHATA`.
2. `business-khata/store/business-khata-store.ts`: `useBusinessKhataStore`, persisted as `filernow-business-khata` version 1; `data` and `demoData` per business id; `restoreBusinessKhata(id, backup)` (additive, returns counts). `followKhataDemoMode` seeds or drops the demo copy whenever the Khata `dataMode` changes and once both stores have loaded. Registers a purger.
3. `business-khata/hooks/use-business-khata-data.ts`: `useBusinessKhataData()` returns the data plus `dataMode`. The only read path for screens.
4. `business-khata/data/demo-business-khata.ts`: `createDemoBusinessKhata(today?)`: 4 items, 3 movements, 3 cash categories, 4 cash entries (all four methods), opening cash 50,000. Uses the Khata demo parties.
5. Backup: `khata/lib/backup-guards.ts` holds the shared checks (moved out of `khata-backup.ts`); `business-khata/lib/business-khata-backup.ts` has `parseBusinessKhata` and `isEmptyBusinessKhata`. `KhataBackupData.businessKhata?` is built only when not empty, parsed when present. The backup panel backs up and restores it (live data only).
6. `use-stores-hydrated.ts` waits for the new store.
7. Tests: `business-khata-backup.test.ts`, `business-khata-store.test.ts` (11 suites, 37 tests).

### 11.19 4B1-2: shared list scaffold and month over month helper
1. `khata/components/paged-list.tsx`: `PagedList<T>` with `rows` (all filtered rows), `resetKey`, `keyOf`, `renderRow`, `header`, `emptyText`, `bottomPadding` (default 16). It owns `usePagedList` and `PAGE_SIZE`, the empty card and the card bottom with `PaginationBar`. Daily and Udhaar use it; the Business books will too.
2. `khata/hooks/use-list-controls.ts`: `useListControls<F, S>(defaultFilter, defaultSort)` returns `filter`, `q`, `sortKey`, `sortOpen` with setters, plus `search` (trimmed, lower case), `sorted` (for `SortButton active`) and `resetKey`. Daily adds the party filter to its reset key.
3. `lib/month-trend.ts`: `Trend`, `FLAT_TREND`, `localMonthKey`, `shiftMonth`, `trendBetween(current, previous)` and `monthOverMonth(rows, dateOf, amountOf, now?)`. `use-daily-stats.ts` and `use-udhaar-stats.ts` use them instead of their own copies; the numbers are the same as before. Test `lib/__tests__/month-trend.test.ts` (12 suites, 41 tests).
4. Unchanged on purpose: `TransactionListHeader` (already the shared header with filters and search), the Daily party filter button and chip, export, delete and the settled hint.

### 11.20 4B1-3: Business screen
1. Route `app/(tabs)/khata/business.tsx` is now a thin export of `business-khata/screens/business-khata-screen.tsx` (the placeholder is gone).
2. The screen: header with a guide button and export; list header with `DataModeBar`, compact `KhataBackupPanel`, `PhoneOnlyNote` (S4), `SegmentedTabs` (Stock, Bills, Cash) and `TransactionListHeader` (title, count, search; no filter chips yet). Rows through `PagedList`, 10 per page; the search resets when the tab changes.
3. `business-khata/lib/book-rows.ts`: `BOOK_TABS` (`stockbook`, `billbook`, `cashbook` since P3), `bookRows(tab, data, labels)` (stock by last update, bills and cash newest first; walk in for a bill with no party; cash shows sign, method with cash as the default, category or "Uncategorized"), `searchRows`. Pure: names and words come in through `BookLabels`. Test `book-rows.test.ts`.
4. `business-khata/lib/book-export.ts`: `bookExporters(build)` for PDF (`pdfTableHtml`), XLSX and CSV with three columns (name, details, amount). Each book gets its own columns in 4B2 to 4B4.
5. `BookRowItem` (shared first row), `PhoneOnlyNote`, `BusinessKhataGuideSheet` (5 steps on `GuideSteps`).
6. `components/ui/segmented-tabs.tsx`: `SegmentedTabs`, extracted from `PartyViewTabs`, which now uses it.
7. `TransactionListHeader`: `filters`, `activeFilter` and `onFilterChange` are optional; without them no chip row is drawn. Daily and Udhaar are unchanged.
8. New locale namespace `businessKhata` (`business-khata.json` in en, ur, ur-Latn), registered in `i18n/resources.ts`.
9. Tests: 13 suites, 45 tests.

### 11.21 Roadmap P2: backup Save to device or Share
1. `khata/components/deliver-options.tsx`: `DeliverOptions` (Save to device, Share, Save to a different folder), extracted from `ExportFlow`, which now uses it.
2. `khata/components/backup-deliver-sheet.tsx`: Back up first checks there is something to save, then this sheet asks where the file goes. Saved shows `backup.saved`.
3. Restore uses `File.pickFileAsync` from `expo-file-system` with `initialUri` = the Save to device folder (`savedFolderUri()` in `export-file.ts`), so the picker opens there instead of Recent. `expo-document-picker` stays for the party bulk import (removed in P5, 11.28).
4. Locale keys `backup.saved`, `backup.sheetTitle`, `backup.sheetSubtitle`; `backup.guide.step1` mentions Save to device.

### 11.22 Roadmap P2b: sign out sheet with backup inside
1. `khata/hooks/use-khata-backup.ts`: `useKhataBackup(businessId, fileTag?)` returns `isEmpty`, `recordCount` and `writeBackup(mode)` for one business's Live records. The backup logic moved here from `KhataBackupPanel`, which now uses it (no change in behaviour).
2. `auth/components/sign-out-sheet.tsx` redesigned: "Back up first" lists every business of the account (`BusinessBackupRow`: icon, name, record count, Back up that opens the Save or Share choices inline and then shows "Backed up"); "When you sign out" is a choice of Keep or Erase (`ChoiceRow`, starts on Keep each time the sheet opens); one button: Sign out, or the red Erase and sign out, which still asks in a `ConfirmModal` with counts.
3. The old "Back up first (Khata)" button, which only opened the Khata tab, is gone (`auth.logout.backupFirst` removed). Backups made from Sign out carry the business name in the file name (`khata-backup-<name>-<date>.json`) so several businesses don't overwrite each other.

### 11.23 Roadmap P2c: blank business backup
1. `useKhataBackup` no longer counts server categories when it decides "nothing to back up". Every account gets the server's default categories, so a new Live business looked non-empty and Back up opened the sheet. Now: entries, parties, cards, phone-made categories and Business Khata decide. Categories still go into a backup that has entries.

### 11.24 Roadmap P3: wording and names
1. No backend status in the app (TECH-DEBT 28): the Business guide's step 4, `toast.categoryUnavailable`, `backup.phoneOnlyCard`, `backup.guide.note`, `sync.button` ("Sync Khata"), `sync.completed`, `sync.cardUnavailable`, and Delete Business (`more.deleteBusinessUnavailableTitle` "Coming soon" and its message) speak about the user's records, not the server. "Coming soon" notes stay.
2. Book ids (TECH-DEBT 31): `BOOK_TABS` is `stockbook`, `billbook`, `cashbook`; `business-khata.json` keys (`tabs`, `list.title`, `list.search`, `list.empty`, `export.title`) follow, export files are `business-<book>-<date>`, and the tab and guide labels read Stockbook, Billbook, Cashbook.
3. Cards text (TECH-DEBT 1 part, 3 part): `cards-manager`, `card-form-sheet`, `transfer-sheet` and `atm-card` read `khata.daily.cards` (`form`, `move` blocks) in en, ur, ur-Latn. The demo card delete uses `ConfirmModal`. ~~The subtitle's misspelt class `text-text-secondary-muter` is now `text-text-secondary-muted`.~~ Wrong: `text-secondary-muter` is a real token (#9CA3AF, lighter than `-muted`). P4 put it back.

### 11.25 Roadmap P3b: currency symbol and the last Alert delete
1. `khata/lib/debt.ts`: `CURRENCY` ("Rs") and `PKR_HIDDEN` ("Rs ••••"). `pkr`, the amount inputs (card form, transfer, detailed entry, debt entry, settlement toggle), the hidden balances (`balance-text`, `balance-overview`) and the party export's zero balance use them. A symbol, so not a locale key: it must match the amounts `pkr` prints.
2. `notifications-sheet.tsx`: delete confirms in a `ConfirmModal` rendered next to the sheet (the sign out sheet pattern). TECH-DEBT 3 is closed: no delete uses `Alert.alert` now.

### 11.26 Roadmap P4: guides one step at a time
1. `components/ui/guide-steps.tsx`: same props plus `onDone`. Shows one step card (icon, "Step 2 of 5", title, body), dots that jump to a step, Back and Next; the last step shows the note and "Got it" (`onDone`, the sheet's `onClose`). Starts on step 1 at every open, because `BottomSheet` unmounts its body on close. Chevrons use `flipInRTL`.
2. Party, offline unlock and Business guides pass `onDone` and use `heightRatio` 0.65; the backup guide drops its own copy of the old list for `GuideSteps` (0.75, it keeps the phone to file to restore picture). New keys `common.guide` (`step`, `back`, `next`, `done`, `goTo`).
3. Correction to 11.24: `text-text-secondary-muter` is a real token; the Cards subtitle uses it again.

### 11.27 Roadmap P4b: UI polish (TECH-DEBT 36)
1. `components/ui/page-dots.tsx`: `PageDots({ count, index, onSelect, labelOf })`, 36 px tap targets. `GuideSteps` and the Cards carousel use it; the Cards dot label is `khata.daily.cards.show` in 3 languages.
2. `app-lock-gate.tsx`: "Change number" on the App lock screen confirms in a `ConfirmModal` (Cancel, Log out). Correction (P4e): two `Alert.alert` remain, the biometric offer and the language restart confirm (later list 17); the earlier "none left" was wrong. The PIN screens, exactly (P4d): the number screen asks the server whether the number is registered (`nextStepFor`). Registered: the Login PIN screen, "Welcome back" (`login-pin-screen.tsx`, `mode="login"`), whose "Change" goes back to the number screen with no modal, because nobody is signed in. Not registered: the Set up PIN screen, "Create your PIN" then "Confirm your PIN" (`setup-pin-screen.tsx`), with no "Change". App lock renders the same Login PIN screen with `mode="unlock"` (same "Welcome back" heading), and only there "Change" confirms, because it signs you out.
3. `paged-list.tsx`: the empty message has no top border (and since P4c no footer under it, see 11.29). Every list header (`TransactionListHeader`, the party header card) already ends with a bottom border, so empty lists drew a 2 px line.
4. Option rows breathe: `ChoiceRow` gets `py-3` (`py-2` when compact) and `DeliverOptions` rows `py-3`, so two line rows (Sign out Keep or Erase, Save or Share) no longer touch their borders. Since P4d: `py-2` is the default for every `ChoiceRow`, and only lists with two line hints pass `roomy` (`py-3`), see 11.30.

### 11.28 Roadmap P5: party list, bulk import picker, demo example party
1. Party list pages (TECH-DEBT 22): `party-list-screen.tsx` renders `PagedList` (10 a page); `resetKey` is tab, search, balance filter and sort. The header card, the backup panel and the balance overview sit in the list header as before.
2. Bulk import picker (TECH-DEBT 32): the CSV pick uses `File.pickFileAsync` (expo-file-system) with the PIN auto-lock paused, the same picker as restore. `expo-document-picker` is uninstalled.
3. Partner party type: `PARTY_TYPES` is `customer`, `supplier`, `partner` (someone you both sell to and buy from, or a business partner). Udhaar rules never read the type (signs come from the entry), so nothing else changes. New: `partner` role preset (sets the type), toggle icon (handshake), amber chip in the party picker, `party.types`, `typesPlural`, `typeHints`, `roles` keys in 3 languages. The list tabs, picker filters, bulk CSV type column and backup parse follow `PARTY_TYPES` on their own.
4. Demo example party: `DEMO_EXAMPLE_PARTY_ID` (Ali Ashraf, `demo-p1`) in `khata/data/dummy-entries.ts`, demo only, now type `partner` with role `partner`. The Daily "Freelance Payment" income is his, he keeps his Udhaar entries, and a new 5,000 "diya wapis liya" at 12:00 today makes his the newest entry, so he is first under the default "recent" sort with no special case in the screen; another sort the user picks wins. Business demo sales and purchases (stock in and out, cash in and out, item supplier) all use him. Hassan Traders and Bilal Ahmed stay as other demo parties. Test `khata/data/__tests__/demo-history.test.ts`.

### 11.29 Roadmap P4c: blocks on the Khata background
1. `paged-list.tsx`: the footer (the card's rounded bottom, holding the pagination bar) renders only when there are rows. An empty list showed the closed empty card and then a second 12 px rounded strip under it; P4b's border fix alone didn't remove that. The footer also sits 1 px up (`-mt-px`) over the last row's bottom line, so a one page list ends in one edge instead of a line plus a strip. With the pagination bar, its top border replaces the row's line.
2. `components/ui/section-block.tsx`: `SectionBlock({ title, description, icon, iconColor, action, tone, className })`, one feature as one block. `tone="sheet"` (default) is a grey block with a white icon tile, as on a white sheet; `tone="screen"` is a white block with a grey tile, as on the grey page background. The Manage categories "Create a category" block, where the style comes from, now uses it. Listed in AGENTS.md shared pieces. TECH-DEBT 37.
3. LO13, `sign-out-sheet.tsx`: three blocks on the white sheet. The header block (`SectionBlock heading`: "Log out?", the subtitle, the close X and the message), "Back up first" (the business backup rows) and "When you sign out" (Keep or Erase). The sheet's own title row is off (`hideCloseButton`, no title), so the drag handle sits right above the header block. No locale change; the caps labels (`SheetSectionLabel`) are gone from this sheet. Since LO16 (P4d) the header is the sheet's own again, see 11.30.
4. More screen on the Khata background: `bg-page-bg` (was a raw `#F4F2F1`), a white header bar with a bottom border and a dark title (the blue header image `assets/images/expense-manager/backgrounds/more-header.png` and its `images.moreHeaderBg` entry are deleted, the raw `NAVY` colour is gone). `MoreCard` and `MoreTile` are white bordered blocks (`rounded-brand-16 border-border-clr`) with no shadow; `cardShadow` is removed from `more-card.tsx`. The socials row is a `SectionBlock tone="screen"` with the "Follow us" title. The version line uses `text-secondary-muter`. TECH-DEBT 37 closed.

### 11.30 Roadmap P4d: plain defaults, sheet headers, PIN screen map
1. `choice-row.tsx`: `py-2` for every row (compact or not); a new `roomy` prop gives `py-3`. Only the sign out Keep and Erase rows pass it, since only they have two line hints. The filter and sort sheets go back to their tighter rows. `DeliverOptions` (Save or Share) is its own row, not a `ChoiceRow`, and keeps `py-3` because both its rows always show a hint.
2. LO16, `sign-out-sheet.tsx`: the header goes back to the sheet's own (`title`, `subtitle`, the round close X), the same as Manage categories and every other sheet. The message sits under it as plain text; Back up first and When you sign out stay blocks. `SectionBlock` loses its `heading` prop, which only this header used. Rule: no sheet builds its own header.
3. Docs: the PIN screens are described exactly in 11.27 item 2. TECH-DEBT 38 points to the small items found in the P4b to P4d reviews.
4. `docs/later-list.md`: the one list of small items (16 so far; 12 closed by LO16). Every phase from now on names, in its section here, which later list items it added or closed. TECH-DEBT 39 collects what is left for the More screen sessions.

### 11.31 🆕 Brand icons in four styles (More and Home)
Every icon is drawn once and rendered in four named styles: LINE-2D, PRIMARY-FILLED-3D, TERTIARY-FILLED-3D (premium only) and PRIMARY-2D-FILLED, in `assets/images/brand-icons/<style>/<more|home>/` (PNG and SVG). Black is the main colour and Filernow red only marks the key part. Applied style: PRIMARY-FILLED-3D. More: the `emIcons` more entries (`src/constants/expense-manager-icons.ts`), so More rows and tiles, the app lock row and notification looks change with no screen edit. Home: Khata Services and Advanced Tools (`src/constants/service-icons.ts`, `features/home/data/services.ts` now uses `party`, `cash`, `stock`, `bills`, `staff`, `expense`) and the bottom tabs with flat grey inactive icons. Header crown, bell and apps stay lucide; Ask AI keeps its orb; socials stay lucide (later list 23). No asset deleted (later list 22). Rules: `docs/brand-icons.md`. Left: TECH-DEBT 39 item 5, later list 28 (dark mode).

### 11.32 Roadmap P4e: tertiary colour and the More screen
1. `theme/tokens.js`: a tertiary colour family, antique gold, for premium and highlights: `tertiary` (#B8862B), `tertiary-dark` (#8C6414, for small text), `tertiary-light` (#E9C46A), `tertiary-tint` (#FBF6EA). It replaces `accent-gold` (#E9A21B), which sat too close to the amber `warning` and read as a warning. The header crown uses `tertiary`. Warnings stay `warning`. New `docs/color-system.md`: the vision (red, white and black with a touch of gold), the role of each colour, the WCAG contrast formula and every token's numbers. Gold is rare by rule.
2. More screen, brand look: `MoreRow` shows the brand icon (`emIcons`, owned by the icons thread) in a red tinted tile (`primary-tint`, `border-clr` edge; the tile the brand icons are drawn for) instead of the raw hex tints. The three shortcut tiles are filled red tint blocks with the icon on a white tile. Settings is a `SectionBlock` that folds: open, it turns red tinted with a white icon tile (new `SectionBlock` props `onPress` and `highlighted`). Help and Account are `SectionBlock tone="screen"` blocks; an account block at the top shows the active business and the masked number. Rows show their value (App lock On or Off, the language name, the currency flag and code); rows that aren't ready show a small gold "Soon" chip. Socials are lucide icons with their names, not logo images (lucide has no brand logos). No image is deleted. New `more` keys `soon`, `on`, `off`, `sections.*` in 3 languages; `logout` is "Log out", `businessCurrency` has no colon, and `version` says "Filernow Khata".
3. `assets/images/expense-manager/backgrounds/more-header.png` is back (P4c had deleted it). Rule from now on: no image is deleted in a feature change; unused assets are cleaned in one pass before the client APK (later list 22). The rule is in AGENTS.md.
4. Docs: kickoff 11.27 item 2 corrected (two `Alert.alert` remain). Later list items 17 to 28 added (25 closed). TECH-DEBT 19 (dark theme) notes that the PNG icons need a dark render or SVG components with token props.

### 11.33 Roadmap P4f: icons landed, type check fix, filled boxes, account block
1. The icons PR is landed as two commits (the four styles as assets with `docs/brand-icons.md`, then the wiring). The tree is identical to the PR; only the history is clean.
2. Type check: `nativewind-env.d.ts` references `expo/types`, so `import "../../global.css"` type checks without the generated `expo-env.d.ts`. New `docs/typecheck-setup.md` explains the cause.
3. Filled box standard: `MoreTile` and the open Settings block (`SectionBlock highlighted`) drop the red tint for the sign out sheet look (`page-bg` block, `border-clr` border, white icon tile). The More page turns white so the filled boxes show. Written down in `docs/color-system.md` section 7 and AGENTS.md.
4. Account card: new `more/components/account-card.tsx` replaces the plain account block. Business initials in red on a white circle, the business name in bold, the masked number, the email when one is linked (`account.email`), and the business type chip (`business:types.<type>.label`). No new locale keys; initials reuse `partyInitials`.
5. The palette image is kept in the repo: `docs/img/color-palette.png`, shown in `docs/color-system.md` section 8.

---

### 11.34 🆕 Icons: fifth style and the social set
TERTIARY-FULL-FILLED-3D (gold body, red key part) added for More and Home, for premium hero spots only. The social set (WhatsApp, Facebook, YouTube) is drawn in all five styles in `assets/images/brand-icons/<style>/social/`. Follow us shows the PRIMARY-FILLED-3D marks with their names (`more/data/social-links.ts`, `more-screen.tsx`); later list 23 closed. Rules: `docs/brand-icons.md`.

### 11.35 Roadmap P4g: the app frame top bar
1. New `TopBar` (`components/header/top-bar.tsx`): a white bar with the safe area inside, one `border-clr` hairline and a soft `bar-shadow` edge, the mirror of the tab bar. `AppHeader`, `StackHeader` and the More page header use it.
2. One top block, one edge: Khata sets `stackHeader: true` in `TAB_DEFS`, so the app header drops its edge and the stack title row draws the only one. Before, the app header and the stack header each drew a divider.
3. Header buttons: filled box look (`page-bg`, `border-clr`), no red shadow, brand icons (gold crown TERTIARY-FULL-FILLED-3D; bell and More PRIMARY-FILLED-3D). The business switcher pill moved from raw hex to the same tokens.
4. Status bar icons on the tab screens are dark again (`style="light"` drew white icons on the white bar).
5. `StackHeader` back label is translated (later list 9 closed). New token `bar-shadow`; new doc `docs/app-frame.md`; AGENTS.md has the frame rule.

### 11.36 Logout LO14 and LO15: erase says the account stays
1. LO14: the Erase hint and the erase confirm message say the account stays, signing in again asks for the PIN, and what was synced comes back; records only on this phone are gone without a backup. Keys `auth:logout.eraseHint` and `eraseMessage`, 3 languages, same key order. Before, "it asks for my PIN again" looked like the erase had failed.
2. LO15: after Erase and sign out, a success toast on the Welcome screen says "This phone's records were erased. Your account stays." (`auth:logout.erased`, root `Toaster`, shown after `afterSheetClose` so the modal and the More page are gone first). Keep shows no toast.

## 12. Rules added during 4B0 (also in AGENTS.md)

1. Settlements: a payment settles at most what is owed in its direction (`settlementCap`); the rest stays income or expense; a settlement never flips a balance. Income/expense totals use `ownAmounts`; cash and card balances keep the full payment. The UI disables the toggle when nothing is owed. Cashbook and bill payments follow the same rule.
2. Domain types only in `features/khata/types/`.
3. One phone rule: `party/lib/phone.ts`.
4. One page size: `PAGE_SIZE` from `use-paged-list.ts`.
5. Deletes in new code: `ConfirmModal` (or `DeleteEntryModal` for entries).
6. Effects: never set, inside an effect, a state that is in that effect's own dependency list before the async work is done.
7. No habit `useMemo`/`useCallback` (React Compiler is on).
8. Commits are authored by the owner, one per item, no AI trailers.
9. Docs stay in sync: every phase or fix updates this file (sections 11 to 13), `TECH-DEBT.md` and any other doc in `docs/` it affects, in the same change. Every doc starts with its path comment.
10. Phone data never depends on the network. Only syncing may: a 401 pauses sync and never signs out (pre-4B1 A).
11. Every store that keys data by business id registers a cleaner with `registerBusinessPurger` (pre-4B1 B).
12. Store selectors return stored values only; derive in render. Guarded by `scripts/check-selectors.mjs` in `npm run check` (Fix 1).

---

## 13. Open items (planned, not built)

| # | Item |
|:-:|---|
| 1 | TECH-DEBT 15: move `export-transactions-data.ts` and `party-export.ts` PDF CSS (raw hex) onto `pdfTableHtml` in 4B4. |
| 2 | ~~TECH-DEBT 3~~: closed in P3b; every delete confirms in a `ConfirmModal`. |
| 3 | TECH-DEBT 14 and 5: when the API can edit or delete server entries, cascade settlements there too. |
| 4 | TECH-DEBT 13: the Daily "how it works" guide. Party and Business (first version, 4B1-3) are done; Business grows with each book. |
| 5 | TECH-DEBT 7 and 8: `entryPartyLinks` is phone only; the dashboard backup parser must keep it and `pendingEntries`. |
| 6 | TECH-DEBT 16: contacts ran in the owner's Expo Go test on Android; the `app.json` permission text and the WRITE_CONTACTS block only apply in a development or store build, so check there before release. |
| 7 | Older `useMemo` calls in `party-detail-screen.tsx` (ledger, totals, entry counts) and the entry sheet's category options were left as they were. |
| 8 | No hook tests yet (React Native Testing Library is not installed); `useDeviceContacts` would be the first. |
| 9 | Web follow ups in section 7, plus: the web party screen and Daily need the settled part rule when the web adopts settlements. |
| 10 | TECH-DEBT 20: sync retry safety waits on the backend's idempotency answer (question in the backend handoff). |
| 11 | TECH-DEBT 12 remainder: account list on the login screen to switch accounts offline. TECH-DEBT 17 to 19: delete business API, encryption at rest, dark theme. |
| 12 | Owner review of 15 Dec: phases P0 to P10 (project files `plan/4b-roadmap.md`), TECH-DEBT 23 to 33 (29 already closed by P2). |
