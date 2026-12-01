<!-- nativeApp\src\features\khata\CLAUDE.md -->

# Khata rules

## Data (single source of truth)
- Server data per business (cached in `remote`): income/expense entries, cards, income/expense categories.
- Phone-only (`data`): Udhaar entries + parties. Demo: `demoData`, never sent to the API.
- Screens read ONLY through `useBusinessData()`. Never merge store slices by hand.
- All HTTP goes through `apiRequest` (`src/lib/api/client.ts`); show errors with `apiErrorMessage`.
- Server→app mapping lives in `lib/server-mapping.ts`.
- Domain types live only in `types/types.ts`. Never redeclare them.
- Money display: `pkr()`. Udhaar sign and cash-flow rules live in `lib/debt.ts`: never re-derive them.
- Store persistence: if the persisted shape changes, bump `version` and update `migrate`.

## Known debt: do not copy, fix only when asked
- Hardcoded text in: chart-card, trend-chart, category-breakdown, cards-balance-chart, cards-manager, card-form-sheet, transfer-sheet, `KHATA_LABELS`, export-transactions-data headers.
- `lib/date-format.ts` is a duplicate: use `@/lib/date-format`.
- `lib/share-file.ts` is superseded: use `lib/export-file.ts`.