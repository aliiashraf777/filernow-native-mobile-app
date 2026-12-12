<!-- nativeApp\docs\TECH-DEBT.md -->

# Tech debt

> Fix each item in its own small change. Numbers are stable: other docs refer to them ("TECH-DEBT 15"), so never renumber.

## At a glance

| # | Item | Status | When |
|:-:|---|---|---|
| 1 | Hardcoded text → i18n | Open | Own change |
| 2 | Raw hex colours → tokens | Open | Own change, before 19 |
| 3 | `Alert.alert` deletes → `ConfirmModal` | Partly done | cards-manager left |
| 4 | Stale comments in `khata-store.ts` | Open | Own change |
| 5 | Live entry edit and delete | Open | When the API ships it |
| 6 | Live card delete | Open | When the API ships it |
| 7 | `entryPartyLinks` is phone only | Open | FastAPI phase |
| 8 | Dashboard backup parser keeps mobile-only keys | Open | Web follow up |
| N9 | Party form reset effect | Closed | 4B0 step 3 |
| N10 | Dependency alerts, `xlsx` | Open | Before release |
| 11 | Backup and restore test (Test 6) | How-to | Reference |
| 12 | Login and offline unlock | Mostly done | Account switcher left |
| 13 | "How it works" guides | Partly done | Daily left |
| 14 | Settlement links on server entries | Open | With item 5 |
| 15 | PDF styles onto `pdfTableHtml` | Planned | 4B4 |
| 16 | Contacts import needs a development build | Note | Check before release |
| 17 | Delete business needs the API | Open | When the API ships it |
| 18 | Encrypt stored data at rest | Open | Before release |
| 19 | Dark theme | Open | Before release |
| 20 | Sync retry safety | Waiting on backend | After the backend answer |
| 21 | Business Khata is phone only | Open | FastAPI phase |
| 22 | Party list does not paginate | Open | Own change |

---

## Details

### 1. Hardcoded text → i18n
`chart-card`, `trend-chart`, `category-breakdown`, `cards-balance-chart`, `cards-manager`, `card-form-sheet`, `transfer-sheet`, `KHATA_LABELS` (khata/types), `export-transactions-data` headers, `date-time-field` placeholder, `stack-header` label.

### 2. Raw hex colours → tokens
`more-screen`, `notification-card`, assistant panel, `app-tab-bar`.

### 3. `Alert.alert` deletes → `ConfirmModal` (partly done)
1. Done: Daily and Udhaar entry deletes (4B0, `DeleteEntryModal`); logout in More and Settings (pre-4B1 B, `SignOutSheet`).
2. Open: `cards-manager` still uses `Alert.alert`.

### 4. Stale comments in `khata-store.ts`
Some comments are out of date: demo data is persisted now.

### 5. Live entry edit and delete
There are no API endpoints yet, so the Daily screen hides edit and delete on server (remote) entries and `khata-store` rejects them. When the backend ships them:
1. Add `updateEntry` and `deleteEntry` to `expenses-api.ts`.
2. Make the store methods async for `srv-` ids and route them through `write()`.
3. Remove the `item.remote` guards in `daily-khata-screen.tsx`.
4. Keep the demo and local paths unchanged.
5. Add failure toasts and i18n keys in all 3 locales.
6. Test that card balances refresh after edit and delete.

### 6. Live card delete
The Delete button is disabled outside demo mode. Same steps as item 5: API method, `liveOps.deleteCard`, remove `disabled`.

### 7. `entryPartyLinks` is phone only
When the API stores a party on income and expense entries, migrate the links and drop the local map.

### 8. Dashboard backup parser
Extend it to keep the mobile-only `entryPartyLinks`, `pendingEntries` and `businessKhata` (since 4B1-1), then restore the cross-platform backup guide copy.

### N9. Party form reset effect (closed)
Closed in 4B0 step 3: the form body is keyed by party id and open count, with no reset effect.

### N10. Dependency alerts
GitHub reports about 30 vulnerabilities, mostly in build tools, not shipped code.
1. Run `npm audit --omit=dev` to see what ships in the app.
2. Fix those first with `npx expo install --fix`.
3. Never run a blind `npm audit fix --force` on an Expo project: it can break SDK pinned versions.
4. `xlsx ^0.18.5` (SheetJS on npm) has known advisories, mostly about parsing files. The app only writes XLSX, so the practical risk is low; upgrade from the SheetJS CDN build or replace it before release.

### 11. Backup and restore test (Test 6)
Use **Live** mode: demo data is never in backups, and restore does nothing in demo mode.
1. In Live mode, add a few entries, a party and a queued entry, then tap **Back up**.
2. Delete one party and one queued entry.
3. Tap **Restore** and pick the file. Both should return.
4. Full test: install fresh (or use a second device), log in, switch to the same business, stay in Live mode, restore. Server entries come back through sync; the file brings the phone-only data.

### 12. Login and offline unlock (mostly done)
Decided and built in pre-4B1 commit A (kickoff section 8 item 9, section 11.15): first sign in online, App Lock PIN and fingerprint offline, a 401 keeps the user in the app and only pauses sync.
Still open: an account list on the login screen to switch between up to 3 accounts offline. The PIN verifier is already stored per phone number, so this is UI only.
Original concern: without the network or API the user couldn't reach the Khata, which doesn't fit mobile first with server sync later, including a user with up to 3 accounts.

### 13. "How it works" guides (partly done)
Guides like the Udhaar one that make the flow, architecture and features clear, with interactive UI per module.
1. Done: Party (`PartyGuideSheet`, 4B0); offline unlock (`OfflineUnlockSheet`, pre-4B1 A); Business Khata first version (`BusinessKhataGuideSheet`, 4B1-3, extend it with each book). All use `GuideSteps`.
2. Open: Daily Khata.

### 14. Settlement links on server entries
A Daily entry's settlement links by entry id (`source.id`), and `sync()` moves the link from the local id to the `srv-` id after upload. When the API can edit or delete server entries (item 5), cascade the settlement there too.

### 15. PDF styles (planned, 4B4)
`export-transactions-data` and `party-export` still carry their own CSS; `party-list-export` uses the shared `pdfTableHtml` in `export-format.ts`. Move the other two onto it in 4B4, with the bill PDFs.

### 16. Contacts import needs a development build
`expo-contacts` is native, so Expo Go cannot fully test it. The `app.json` permission text and the `WRITE_CONTACTS` block apply only in a development or store build.

### 17. Delete business needs the API
The backend needs `DELETE /businesses/{id}`. Until then the More row is dimmed and opens an info popup (pre-4B1 B), because a phone-only delete comes back on the next refresh.
When the API exists:
1. `ConfirmModal` with "Back up first".
2. Call the API, then switch with the returned token (`applyTokenResponse`).
3. `purgeBusinessData([id])`.
4. Rewrite `business-store.deleteBusiness`; reuse the existing `deleteBusinessTitle`, `deleteBusinessMessage`, `businessDeleted` and `needOneBusiness` keys.

### 18. Encrypt stored data at rest
Signing out keeps data on purpose (kickoff section 8 item 10). AsyncStorage is sandboxed per app but readable on a rooted phone. Before release, encrypt the persisted stores with a key kept in `expo-secure-store`.

### 19. Dark theme
Wanted before release. `app.json` `userInterfaceStyle` is `light` until it ships: with `automatic`, system dark mode paints native parts (status bar, pickers, alerts) dark over light screens. Switch back to `automatic` in the same change. `src/theme/tokens.js` needs dark values, and item 2 must be done first.

### 20. Sync retry safety (waiting on backend)
Whether a retry after a timed out create makes a duplicate depends on the backend making creates idempotent on `client_request_id`. The question is in `docs/khata-offline-first-sync-backend-handoff.md` ("Open question for the backend developer").
If the answer is no:
1. Mark a create that fails after it was sent as uncertain.
2. Refresh the list before resending it.
3. When reads don't return the id, ask the user before sending again.

Work on it once the backend side is decided.

### 21. Business Khata is phone only (open)
Since 4B1-1 the Business Khata store (`filernow-business-khata`) has no server sync. A lost phone loses it unless the user made a backup; the `businessKhata` backup key is the only copy off the phone. Add sync when the backend has the Business tables (FastAPI phase), using the same queue and `client_request_id` rules as Khata (and item 20).

### 22. Party list does not paginate (open)
Found in 4B1-2. `party-list-screen.tsx` renders every party in one `FlatList`, against the AGENTS rule (10 per page). Move it onto `PagedList` (`khata/components/paged-list.tsx`); its header card and `PartyRow isLast` need a small change, so it is its own commit.
