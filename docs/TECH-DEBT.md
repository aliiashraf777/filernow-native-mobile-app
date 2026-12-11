<!-- nativeApp\docs\TECH-DEBT.md -->

# Tech debt (fix in dedicated PRs)
1. Hardcoded text → i18n: chart-card, trend-chart, category-breakdown, cards-balance-chart, cards-manager, card-form-sheet, transfer-sheet, KHATA_LABELS (khata/types), export-transactions-data headers, date-time-field placeholder, stack-header label.
2. Raw hex colors → tokens: more-screen, notification-card, assistant panel, app-tab-bar.
3. Alert.alert deletes → ConfirmModal: Daily and Udhaar entry deletes DONE in 4B0 (DeleteEntryModal). cards-manager still open.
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

N9. Party form resets with an effect. CLOSED in 4B0 step 3: the form body is keyed by party id and open count, no reset effect.

N10. Dependency alerts
GitHub reports 30 vulnerabilities (12 high). Most are build tool dependencies, not shipped code. Run npm audit --omit=dev to see what ships in the app, fix those first with npx expo install --fix, and do not run a blind npm audit fix --force on an Expo project because it can break SDK pinned versions.
`xlsx ^0.18.5` (SheetJS on npm) has known advisories, mostly about parsing files. The app only writes XLSX, so the practical risk is low; upgrade from the SheetJS CDN build or replace it before release.

11. Test 6: use Live mode. Demo data is excluded from backups, and restore does nothing in demo mode.
In Live mode, add a few entries, a party and a queued entry, then tap Back up.
Delete one party and one queued entry.
Tap Restore and pick the file. They should return.
For the full test, install fresh (or use a second device), log in, switch to the same business, stay in Live mode, then restore. Server entries come back through sync, and the file brings the phone only data.

12. DECIDED and mostly done in pre-4B1 commit A (kickoff section 8, item 9, and 11.15): first sign in online, App Lock PIN and fingerprint offline, a 401 keeps the user in the app. Still open: an account list on the login screen to switch between up to 3 accounts offline (the PIN verifier is already per phone). Original note: Without net or api mobile verification, user can't land on the khata, but as we now shifted to the mobile first then server sync, so this must be updated as per the architecture update as well and as user could have 3 accounts and how we'll manage this without verfication, so kindly check all these concerns and architecture update of login as well according to the new architecture.

13. (Party guide DONE in 4B0: PartyGuideSheet from the Party list. Daily and Business guides still open; Business fits 4B6.) "How does daily khata works", "how does business khata works", and most important one "how does party works" same like we did for "udhaar" to make flow, architecture and features crystal clearer to the user, with interacting uiux and flow in modules of each specifically.
14. Settlement links on server entries: a Daily entry's settlement is linked by entry id (source.id). sync() moves the link from the local id to the srv- id after upload. When the API can edit or delete server entries (item 5), cascade the settlement there too.
15. PDF styles: export-transactions-data and party-export still carry their own CSS; party-list-export uses the shared pdfTableHtml in export-format.ts. Move the other two onto it in 4B4 (the third PDF).
16. Contacts import needs a development build (expo-contacts is native). Expo Go cannot test it.
17. Delete business needs `DELETE /businesses/{id}` on the backend. Until then the More row is dimmed and shows an info popup (pre-4B1 B). Stage 2, when the API exists: ConfirmModal with "Back up first", call the API, switch with the returned token (`applyTokenResponse`), then `purgeBusinessData([id])`. Rewrite `business-store.deleteBusiness` then; reuse the existing `deleteBusinessTitle`/`deleteBusinessMessage`/`businessDeleted`/`needOneBusiness` keys.
18. Encrypt the persisted stores at rest before release (key in `expo-secure-store`). Signing out keeps data on purpose (kickoff section 8, item 10); AsyncStorage is sandboxed per app but readable on a rooted phone.
19. Dark theme. Wanted before release. `app.json` `userInterfaceStyle` is `light` until it ships (with `automatic`, system dark mode paints native parts dark over light screens); switch back to `automatic` in the same change. Tokens in `src/theme/tokens.js` need dark values; the raw hex list in item 2 must be gone first.
20. Sync retry safety. Duplicates after a timed out create depend on the backend making creates idempotent on `client_request_id` (question in `docs/khata-offline-first-sync-backend-handoff.md`, "Open question"). If the answer is no: mark a create that fails after it was sent as uncertain, refresh the list before resending, and ask the user when the id is not in reads. Work on it once the backend side is decided.
