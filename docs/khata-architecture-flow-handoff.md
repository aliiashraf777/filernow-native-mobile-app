<!-- nativeApp\docs\khata-architecture-flow-handoff.md -->

# Khata architecture and data flow

## What this guide explains

This guide follows one entry from the user's screen to local storage, the server, and a backup file. It describes the mobile app as it works today. It does not change the dashboard or backend.

## The simple picture

The phone is the working notebook. The server is the shared ledger. A backup file is a separate portable copy.

```text
                         read snapshot
                  +--------------------------+
                  |                          v
User -> Khata UI -> Local business store -> Server API
          |              |
          |              +-> durable pending queue
          |                         |
          |                  user presses Sync
          |                         |
          |                         +-------> Server API
          |
          +-> Backup JSON file <----+----> Restore into phone store
```

Reading the server snapshot and uploading a queued entry are different operations. Opening the Digital Khata screen can refresh server data. Only the user pressing **Sync Khata with server** starts queue uploads.

## Main pieces and what each one owns

| Piece | Responsibility |
|---|---|
| Khata screens and forms | Validate user input and show the current business data. |
| Zustand Khata store | Holds server snapshots, phone records, pending entries, category and card snapshots, and Demo data. |
| AsyncStorage | Persists the store on the device so records survive restarts. Data is keyed by business ID. |
| Expenses API client | Calls the existing category, card, income, expense, and transaction routes. |
| Backend | Validates the authenticated business, stores server records, and must enforce retry safety for queue entries. |
| Backup module | Validates the shared JSON format and performs an additive phone restore. It does not call the backend. |

The persisted Khata store is currently at schema version 8. Version 7 added the local category and card snapshot fields; version 8 (4B0) cleans the new optional party `role` and `address` fields. Each migration step runs on older app data when it is loaded.

## Save flow

### Income or expense

1. The form checks the required fields and selected category.
2. The store creates a unique `clientRequestId`.
3. It writes the entry and its category name and colour into the active business's pending queue.
4. The UI shows the entry immediately from local state.
5. No create request is made at save time.

Cash is represented by leaving `account_id` out of the eventual API request. A card can be selected only if it is an actual server card. A card copied from a backup is a local snapshot until a server card with the same ID is available.

### Udhaar

Udhaar entries and party records remain phone records. They do not use the income and expense upload queue.

Deleting a party deletes its linked Udhaar entries, but keeps linked income and expense records and removes their party association. This applies to restored phone entries, queued entries, and server entries linked through the phone's `entryPartyLinks` map. The queue is not canceled, and no server transaction is deleted; the party association is phone-side data.

### Settlement: a payment that also pays udhaar (4B0)

When an income or expense entry has a party, the form shows "This pays their udhaar". When it is on, the same save writes a second, linked Udhaar entry:

1. Income settles what the party owes you ("diya wapis liya"); expense settles what you owe them ("liya wapis diya").
2. The settled amount is at most what is owed in that direction (`settlementCap` in `khata/lib/debt.ts`). The user can lower it. The rest of the payment stays income or expense, so a balance never flips. Example: the party owes 11,000 and pays 50,000, so 11,000 goes to the ledger and 39,000 counts as income.
3. The Udhaar entry carries `source: { type: "daily", id }`. Editing the payment keeps it in step; deleting the payment deletes it.
4. Income and expense totals count only the own part (`ownAmounts`); card and cash balances keep the full payment.
5. The settlement is phone data like any Udhaar entry. A queued payment is linked by its `local-` ID; after sync confirms the upload, the link moves to the `srv-` ID.

### Demo

Demo data is a separate practice book. It is not sent to the server and is not included in Live backups.

## Manual sync flow

```text
User taps Sync Khata with server
        |
        v
Check that the user is signed in
        |
        v
Refresh categories, cards, and transactions
        |
        +---- refresh failed ----> stop before upload and show the refresh error
        |
        v
For each pending entry, find or create its server category
        |
        v
POST income or expense with the same client_request_id
        |
        v
Save the returned server ID on the phone
        |
        v
Refresh transactions and confirm by server ID or client_request_id
        |
        +---- confirmed ----> remove the pending copy
        |
        +---- failed or not visible ----> keep it for another attempt
```

The initial refresh must succeed before queue processing begins. The queue is then processed one entry at a time. A failure for one entry does not intentionally delete other entries. The user sees aggregate progress rather than a retry button on every row; when no entries sync and an upload fails, the failure toast includes the first upload error.

The server must make the create request idempotent. In plain words, sending the same request twice must result in one saved entry, not two. The unique key is scoped to the authenticated business and `client_request_id`. The transaction list must return that request ID so the app can confirm an entry when the first response was lost.

The app currently starts uploads only from the user's button press. Background or reconnect triggered uploads are deferred until the backend retry contract is implemented and verified.

## Backup and restore flow

```text
Live app data
    |
    v
Build filernow-khata-backup version 1 JSON
    |
    v
Share or save the file
    |
    v
Select a backup file
    |
    v
Validate and clean each record
    |
    v
Add missing records to the active business on this phone
```

The shared arrays contain entries, categories, cards, and parties. The format is compatible with the dashboard's current version 1 import and export code. Mobile adds optional `entryPartyLinks` and `pendingEntries` fields. The dashboard ignores those extra fields. If a file travels through the dashboard, the app reconstructs a pending request from its reserved `local-<clientRequestId>` entry ID and category.

Restore is not server sync. It never calls a create endpoint. App queue rows remain queued, while ordinary income and expense rows imported from the dashboard are phone only. This avoids turning a copied snapshot into duplicate server entries.

Restore is additive. It compares IDs, adds missing records, and leaves existing records alone. It does not delete or overwrite. The only change to an existing record is filling an empty party `role` or `address` from the file.

## Where records live

| Data | Live app location | Goes to server through current sync button? | In Live backup? |
|---|---|---:|---:|
| Server income and expense | Cached server snapshot | Already on server | Yes |
| New app income and expense | Per business pending queue | Yes, after user presses Sync | Yes, including queue identity |
| Dashboard imported income and expense | Phone restored snapshot | No | Yes |
| Udhaar and parties (including role, address and settlement links) | Phone business data | No | Yes |
| Income or expense party associations | Phone entry data or `entryPartyLinks` map | No | Yes |
| Server cards and categories | Cached server snapshot | No, except missing categories are created before entry upload | Yes |
| Restored cards and categories without server matches | Phone snapshot | No | Yes |
| Demo records | Separate practice data | No | No |
| Business Khata (stock, movements, bills, cash entries, settings) | Phone, per business (filernow-business-khata) | No | Yes, under the businessKhata key |

## Important invariants

1. Saving an entry must not depend on the network being available.
2. An entry stays in the queue until the server confirms it.
3. A queue retry reuses the same `client_request_id`.
4. The active business is determined by the authenticated session. The client must not be trusted to select another business by sending an arbitrary business ID.
5. Restoring a backup never implies permission to create server records.
6. Demo records never enter the Live queue or Live backup.
7. Unknown card expiry is serialized as numeric `0` for both expiry fields to satisfy the dashboard's current strict parser. The dashboard displays this as `00/00`; mobile reads the zeros back as unknown, not as a real expiry date.
8. Deleting a party never deletes or cancels an income or expense record; it only removes the phone-side party association.
9. A settlement never settles more than is owed in its direction, and it always moves or disappears together with its payment.

## Failure behavior

| Failure | Expected result |
|---|---|
| No sign in | No upload. Pending entries remain on the device. |
| Session expired (401) | The user stays in the app with all phone data and the cached server data. The sync bar asks to sign in again; nothing is uploaded until then. |
| Initial refresh fails | Do not start queue uploads. Show the refresh error and leave pending entries unchanged. |
| Category endpoint unavailable | Built in categories keep entry capture usable. A category that cannot be created remains with its entry in the queue. |
| Entry create times out | Keep the same request ID and retry only after backend idempotency is available. Open: the backend has not confirmed idempotency yet (backend handoff "Open question", mobile TECH-DEBT 20). |
| No entries sync after upload failures | Keep the entries queued and show the first upload error with the failed count. |
| Entry appears in create response but not yet in list | Keep its acknowledged server ID on the phone until a later refresh confirms it. |
| Backup file is malformed | Reject the file and do not mutate the store. |
| Backup row is invalid | Skip the bad row and preserve valid rows. |
| Restore is repeated | Existing IDs are skipped, so repeated restore does not add the same records again. |

## Backend work required before automatic sync

The API must support stable idempotency for income and expense creation, echo `client_request_id` in both create responses and transaction reads, make category creation safe to repeat, allow Cash by omitting `account_id`, and scope categories, cards, entries, and idempotency keys to the authenticated business.

Until that contract is live, manual sync may leave entries queued. That is safer than pretending a failed or timed out request succeeded.

## Privacy note

The backup is plain JSON, not encrypted. It may contain transaction details, party phone numbers, and receipt image strings. Card data includes only the last four digits. Do not put an authentication token in a backup, and treat the file as sensitive business information.
