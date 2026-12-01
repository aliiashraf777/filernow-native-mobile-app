<!-- nativeApp\docs\TECH-DEBT.md -->

# Tech debt (fix in dedicated PRs)
1. Hardcoded text → i18n: chart-card, trend-chart, category-breakdown, cards-balance-chart, cards-manager, card-form-sheet, transfer-sheet, KHATA_LABELS (khata/types), export-transactions-data headers, date-time-field placeholder, stack-header label.
2. Raw hex colors → tokens: more-screen, notification-card, assistant panel, app-tab-bar.
3. Alert.alert deletes → ConfirmModal (daily/udhaar screens, cards-manager).
4. Stale comments in khata-store.ts (demo data is persisted now).