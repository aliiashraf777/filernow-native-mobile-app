<!-- nativeApp\docs\TECH-DEBT.md -->

# Tech debt (fix in dedicated PRs)
1. Hardcoded text → i18n: chart-card, trend-chart, category-breakdown, cards-balance-chart, cards-manager, card-form-sheet, transfer-sheet, KHATA_LABELS (khata/types), export-transactions-data headers, date-time-field placeholder, stack-header label.
2. Raw hex colors → tokens: more-screen, notification-card, assistant panel, app-tab-bar.
3. Alert.alert deletes → ConfirmModal (daily/udhaar screens, cards-manager).
4. Stale comments in khata-store.ts (demo data is persisted now).
5. Live entry edit/delete: no API endpoints yet, so the Daily screen hides edit/delete on server (remote) entries and khata-store rejects them. When the backend ships them:
   a. add updateEntry and deleteEntry to expenses-api.ts
   b. make the store methods async for `srv-` ids and route them through write()
   c. remove the `item.remote` guards in daily-khata-screen.tsx
   d. keep demo and local paths unchanged
   e. add failure toasts and i18n keys in all 3 locales
   f. test card balances refresh after edit and delete
6. Live card delete: the Delete button is disabled outside demo mode. Same steps: API method, liveOps.deleteCard, remove `disabled`.
7. entryPartyLinks is phone only. When the API stores a party on income/expense entries, migrate the links and drop the local map.
8. Extend the dashboard backup parser to preserve mobile-only `entryPartyLinks` and `pendingEntries`; restore the cross-platform backup guide copy once supported.