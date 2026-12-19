<!-- nativeApp\docs\TECH-DEBT.md -->

# Tech debt

> Fix each item in its own small change. Numbers are stable: other docs refer to them ("TECH-DEBT 15"), so never renumber.
> A closed item is struck through in the table and in its heading, and keeps its number.

## At a glance

| # | Item | Status | When |
|:-:|---|---|---|
| 1 | Hardcoded text → i18n | Open | Own change |
| 2 | Raw hex colours → tokens | Open | Own change, before 19 |
| ~~3~~ | ~~`Alert.alert` deletes → `ConfirmModal`~~ | Closed | P3b |
| 4 | Stale comments in `khata-store.ts` | Open | Own change |
| 5 | Live entry edit and delete | Open | When the API ships it |
| 6 | Live card delete | Open | When the API ships it |
| 7 | `entryPartyLinks` is phone only | Open | FastAPI phase |
| 8 | Dashboard backup parser keeps mobile-only keys | Open | Web follow up |
| ~~N9~~ | ~~Party form reset effect~~ | Closed | 4B0 step 3 |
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
| ~~22~~ | ~~Party list does not paginate~~ | Closed | P5 |
| 23 | Expo SDK patch updates and `expo-asset` peer | Open | Pre-4B2 (P6) |
| 24 | Folder structure: Khata as one root, business switcher renamed | Open | Pre-4B2 (P8) |
| 25 | Settlement edits from Udhaar | Open | Before 4B3 (P10) |
| 26 | Architecture deep dive | Planned | After 4B6 |
| ~~27~~ | ~~Guide sheets are text heavy~~ | Closed | P4 |
| ~~28~~ | ~~Backend status in user-facing text~~ | Closed | P3 |
| ~~29~~ | ~~Backup has no Save to device~~ | Closed | P2 (`de07c74`) |
| 30 | No render smoke tests | Open | Pre-4B2 (P7) |
| ~~31~~ | ~~Business book ids~~ | Closed | P3 |
| ~~32~~ | ~~Party bulk import uses the old document picker~~ | Closed | P5 |
| 33 | Restore lives only in the backup panel | Open | When a second screen restores |
| 34 | Home Khata tiles use old book ids | Open | Home sessions, after Khata |
| 35 | One currency for the whole app | Open | When a business can use a currency other than PKR |
| ~~36~~ | ~~UI polish after P4: duplicate page dots, the last system alert, list and option row spacing~~ | Closed | P4b |
| ~~37~~ | ~~Blocks style: More screen and sign out sheet~~ | Closed | P4c |
| 38 | Small items from the P4b to P4d reviews (`docs/later-list.md`) | Open | Per item there |
| 39 | More screen: what is left for its own sessions | Open | More screen sessions, after Khata |

---

## Details

### 1. Hardcoded text → i18n
`chart-card`, `trend-chart`, `category-breakdown`, `cards-balance-chart`, `KHATA_LABELS` (khata/types), `export-transactions-data` headers, `date-time-field` placeholder. (`stack-header` label done in P4g: `common:actions.back`.)
Done in P3: `cards-manager`, `card-form-sheet`, `transfer-sheet`, `atm-card` (keys under `khata.daily.cards`). P3b: `Rs` is a currency symbol, not a word, so it is one constant, `CURRENCY` in `khata/lib/debt.ts`, used by `pkr`, the 5 amount inputs and `PKR_HIDDEN` (hidden balances); not a locale key.

### 2. Raw hex colours → tokens
`more-screen`, `notification-card`, assistant panel, `app-tab-bar`.

### ~~3. `Alert.alert` deletes → `ConfirmModal`~~ (closed in P3b)
1. Done: Daily and Udhaar entry deletes (4B0, `DeleteEntryModal`); logout in More and Settings (pre-4B1 B, `SignOutSheet`).
2. Done in P3: the demo card delete in `cards-manager` (`ConfirmModal`).
3. Done in P3b: the notifications delete (`notifications-sheet`, a `ConfirmModal` next to the sheet). (The app lock "change number" prompt is not a delete and stays.)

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
Extend it to keep the mobile-only `entryPartyLinks`, `pendingEntries` and `businessKhata` (since 4B1-1), then restore the cross-platform backup guide copy. Since P5 the app also has a `partner` party type: the web `PARTY_TYPES` (`types/expenseManagerTy.ts`) has only customer and supplier, so its parser drops partner parties until it adds the type.

### ~~N9. Party form reset effect~~ (closed in 4B0 step 3)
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
Wanted before release. `app.json` `userInterfaceStyle` is `light` until it ships: with `automatic`, system dark mode paints native parts (status bar, pickers, alerts) dark over light screens. Switch back to `automatic` in the same change. `src/theme/tokens.js` needs dark values, and item 2 must be done first. The brand icons are PNGs rendered from the light tokens (`docs/brand-icons.md`), so dark mode needs a second render, or a move to SVG components that take token colours as props (P4e note; `docs/color-system.md` section 6).

### 20. Sync retry safety (waiting on backend)
Whether a retry after a timed out create makes a duplicate depends on the backend making creates idempotent on `client_request_id`. The question is in `docs/khata-offline-first-sync-backend-handoff.md` ("Open question for the backend developer").
If the answer is no:
1. Mark a create that fails after it was sent as uncertain.
2. Refresh the list before resending it.
3. When reads don't return the id, ask the user before sending again.

Work on it once the backend side is decided.

### 21. Business Khata is phone only (open)
Since 4B1-1 the Business Khata store (`filernow-business-khata`) has no server sync. A lost phone loses it unless the user made a backup; the `businessKhata` backup key is the only copy off the phone. Add sync when the backend has the Business tables (FastAPI phase), using the same queue and `client_request_id` rules as Khata (and item 20).

### ~~22. Party list does not paginate~~ (closed in P5)
Found in 4B1-2. `party-list-screen.tsx` renders every party in one `FlatList`, against the AGENTS rule (10 per page). Move it onto `PagedList` (`khata/components/paged-list.tsx`); its header card and `PartyRow isLast` need a small change, so it is its own commit (roadmap P5).
P5: the list is a `PagedList` (10 a page, back to page 1 when the tab, search, balance filter or sort changes, 96 px room for the Add button). The pagination bar closes the card, so the list no longer passes `isLast` to `PartyRow`; the party detail ledger still uses it.

### 23. Expo SDK patch updates and `expo-asset` peer (open)
`npx expo-doctor` (15 Dec): `expo-audio` needs `expo-asset` installed directly, and 7 packages are a patch behind (expo 57.0.31 → ~57.0.34, expo-constants, expo-glass-effect, expo-linking, expo-router, expo-sharing, expo-splash-screen). Fix in its own commit: `npx expo install expo-asset`, then `npx expo install --fix`, then `npx expo-doctor` and a device run.

### 24. Folder structure: Khata as one root, business switcher renamed (open)
`features/business` (the business switcher) and `features/business-khata` read alike, and Daily and Udhaar files sit loose in `features/khata`. Make `features/khata` the root, with `daily/`, `udhaar/`, `business-khata/` and `party/` inside it and only shared Khata pieces at its top. Rename the switcher to `features/choose-business` with matching store and hook names. Own session, first in the pre-4B2 block (roadmap P8).

### 25. Settlement edits from Udhaar (open)
Found in the owner's 4B1 test: a Daily income of 500 settled 50 of Ali's 18,000. Editing the settlement in Udhaar to 700 saved it, and the Daily row then showed "+Rs 500, Rs 700 to udhaar", which is impossible. Rules to build: a settlement can never exceed its Daily payment (and `settlementCap`); in Udhaar a settlement row shows which Daily entry paid it, and editing it opens that Daily entry; delete stays as it is. Tests for every case first.

### 26. Architecture deep dive (planned, after Business Khata)
A plain-language walkthrough with diagrams of: the Khata stores and their roles; safe Delete Business and sign out (keep or erase); offline unlock; lock pause; expired session.

### ~~27. Guide sheets are text heavy~~ (closed in P4)
`GuideSteps` shows every step at once, and that reads as "too much". Redesign it as one short step at a time with next and back, progress dots and, where it helps, a small live example like the Udhaar guide. Keep one shared component so Party, offline unlock, Business and backup guides all improve together.
P4: `GuideSteps` shows one step at a time (step card, tappable dots, Back and Next, the note and "Got it" on the last step). All four guides use it; the backup guide's own copy of the old list is gone. Live examples, like the Udhaar guide's, come with each book's guide from 4B2 on (TECH-DEBT 13).

### ~~28. Backend status in user-facing text~~ (closed in P3)
The app never tells users about the server or the backend ("not on the server yet"). It speaks about their benefit instead ("Back up to use your records on another phone"). "Coming soon" stays on features that aren't built yet: it tells the user it isn't broken. Applies to every screen and guide.
P3 rewrote: the Business guide's "Saved on this phone" step, the category toast, the restored card note, the sync button and its done toast, the "card on this phone only" message, the backup guide note, and Delete Business (now "Coming soon"). Kept on purpose: network errors ("Can't reach the server") and the offline unlock guide, which explain sign in and need the word.

### ~~29. Backup has no Save to device~~ (closed in P2, `de07c74`)
Back up now offers Save to device (remembered folder), Share and Change folder, like export, and Restore opens in the saved folder when there is one (kickoff 11.21). P2b added the same choices to the Sign out sheet (11.22).

### 30. No render smoke tests (open)
`npm run check` never renders a screen, so a render loop (the More screen crash, fixed in `f0233ff`) passed every check. Add React Native Testing Library and one test that opens each main screen.

### ~~31. Business book ids~~ (closed in P3)
`BOOK_TABS` uses `stock`, `bills`, `cash`. Rename to `stockbook`, `billbook`, `cashbook` (ids, locale keys, export file names) before the books are built.
P3: ids, locale keys and export file names (`business-stockbook-<date>`) renamed; the tab labels now read Stockbook, Billbook and Cashbook, as in the kickoff.

### ~~32. Party bulk import uses the old document picker~~ (closed in P5)
Backup restore now uses `File.pickFileAsync` from `expo-file-system`, but the party CSV bulk import still uses `expo-document-picker`. Move it to the same picker, then remove `expo-document-picker` from package.json if nothing else uses it. Settled in P5, which already works on the party screens.
P5: `bulk-party-sheet.tsx` uses `File.pickFileAsync` inside `suspendLockWhile`, like restore; `expo-document-picker` is removed from package.json and package-lock (nothing else used it). A native module left the app, so the next development build drops it.

### 33. Restore lives only in the backup panel (open)
Back up is a shared hook (`useKhataBackup`), Restore is not: its pick, parse and confirm steps sit inside `KhataBackupPanel`. Fine while the panel is the only place that restores. Extract a `useKhataRestore` hook the day a second screen needs it.

### 34. Home Khata tiles use old book ids (open)
`home/data/services.ts` (`KHATA_SERVICES`) still names the tiles `cash`, `stock`, `bills`, and they don't open the Business books yet. P3 renamed the books to `stockbook`, `billbook`, `cashbook`. Line the tiles up with those ids and link them in the dedicated Home sessions after Khata is complete.

### 35. One currency for the whole app (open)
P3b put the symbol in one constant, `CURRENCY` ("Rs") in `khata/lib/debt.ts`, used by `pkr`, the amount inputs and hidden balances. The currency picker has its own list in `business/data/business-options.ts` (`{ code: "PKR", symbol: "Rs" }`), and a business stores its `currency` code, but amounts ignore it. For real multi currency: read the symbol from the active business's currency through that list, pass it to `pkr` (or a `useMoney()` hook) and the inputs, and decide how exports and totals behave when businesses differ.

### ~~36. UI polish after P4~~ (closed in P4b)
Four small items found while building P4 and P5, each its own commit: (a) the page dots were written twice (`GuideSteps`, Cards carousel), now `components/ui/page-dots.tsx`; the Cards dots also had a hardcoded Roman Urdu label ("dikhayein"), now `khata.daily.cards.show`; (b) the app lock "change number" prompt was the last `Alert.alert`, now a `ConfirmModal`; (c) `PagedList`'s empty message drew a second top border under the list header (P4c finished it: the footer cap was drawn even with no rows, and with one page it showed the last row's line plus a 12 px strip); (d) `ChoiceRow` had no vertical padding, so two line rows (Sign out: Keep or Erase) touched their borders. P4d changed (d): `py-2` is the default and `roomy` (`py-3`) is a prop for two line rows, instead of `py-3` for every list.

### ~~37. Blocks style: More screen and sign out sheet~~ (closed in P4c)
Khata screens show each feature as one block on the grey page background (My Cards, transactions, Udhaar balances), and the Manage categories sheet groups its form in a grey block with an icon tile, a bold title and a muted description. Two places don't: the More screen has a blue header image and white cards with shadows, and the sign out sheet uses loose caps labels instead of blocks. P4c extracts the category block as `components/ui/section-block.tsx` (`SectionBlock`, `tone` `sheet` or `screen`), then moves the sign out sheet (LO13) and the More screen onto it, each its own commit.
LO13: the sign out sheet is three blocks (header with close, Back up first, When you sign out); LO16 (P4d) put the header back into the sheet's own title row, like every other sheet. The More screen sits on `bg-page-bg` with a white header bar, bordered blocks without shadows, and the socials in a block. Left alone: `MoreRow` still has raw hex tints and pressed colours (one place, part of the More icon set).

### 38. Small items from the P4b to P4d reviews (open)
Each is small and none is dropped. They live in one list, `docs/later-list.md` (items 1 to 16 so far, with where each lives and when it is planned), so this file doesn't keep a second copy that could drift. A phase that closes an item strikes it through there and names it in its kickoff section.

### 39. More screen: what is left for its own sessions (open)
P4c moved the More screen onto the Khata background. Left for the dedicated More screen sessions, after Khata:
1. ~~`MoreRow` raw hex tints, pressed colour, grey chevron and inline sizes~~ (P4e: token tiles).
2. The header is written in the screen. The Khata stack's `StackHeader` doesn't fit directly: More is outside that stack and falls back to Home when there is nothing to go back to. P4g: it now sits in the shared `TopBar` (same edge as the tab screens, `docs/app-frame.md`); only its back button logic stays in the screen.
3. Expense Card, Recycle Bin, Calculator, Help, About and Delete account are "coming soon" (`openService`). Delete business waits on the API (17).
4. No in-app "how it works" guide for the More screen yet.
5. 🆕 Brand icons applied (PRIMARY-FILLED-3D) on More and Home; all four styles are in `assets/images/brand-icons/` (`docs/brand-icons.md`). Left: the replaced pictures wait for the one cleanup pass (later list 22), ~~the header crown, bell and apps are still lucide~~ (P4g: brand icons), and dark mode needs a dark render (later list 28).
6. P4f: the filled box standard (tiles and open Settings in the sign out sheet look, white page) and the account card are in. Left: the account card is not pressable (no profile screen yet), and `partyInitials` is borrowed from the party feature (later list 30).
