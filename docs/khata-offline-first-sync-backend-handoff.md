<!-- nativeApp\docs\khata-offline-first-sync-backend-handoff.md -->

# Khata offline-first sync: backend handoff

This note describes the backend work needed for the mobile app to save income and expense entries on the phone first, then send them to the server from the **Sync Khata** button on the Digital Khata screen.

## The simple idea

Treat the phone as the user's notebook and the server as the shared copy.

When the user saves an entry, the phone writes it to its local notebook immediately. It also keeps an upload envelope containing the entry and a unique `client_request_id`. The user can keep working even if the server is unavailable.

When the user taps **Sync Khata**, the app sends each envelope. If the server accepts it, the app remembers the server ID and removes the local copy after it sees that same record in the server's transaction list. If anything fails, the envelope stays on the phone for the next attempt.

The backend must make repeating an envelope safe. A timeout does not tell the phone whether the server saved the first request. The phone therefore may have to send the same request again.

## What the app does today

The app persists business data and the upload queue in its local store backed by AsyncStorage. The queue is nested under the active business ID, so switching businesses does not mix their pending entries.

Opening or returning to the Digital Khata screen refreshes the server snapshot. That refresh is a download only. Uploading queued entries happens only when the user presses the single **Sync Khata with server** button. Automatic background upload is not enabled.

The queue contains new Live income and expense entries. Udhaar is stored on the phone and is not part of this server upload route. The app keeps category name and colour in each queued envelope, so a missing server category can be created before its entry is sent.

Party associations are also phone-side data. Deleting a party removes its Udhaar entries, but income and expense entries are retained and unlinked, including pending queue entries and server entries associated through the local `entryPartyLinks` map. It does not cancel queued uploads or delete server transactions. No backend endpoint or schema change is needed for this behavior.

Settlements (4B0) are phone-side too. When a queued income or expense also pays a party's udhaar, the app saves a separate Udhaar entry linked by `source.id` to the queued entry's `local-<clientRequestId>` ID. After sync confirms the upload, the app moves that link to the `srv-<id>` ID. Nothing about settlements is sent to the server, and no endpoint change is needed. When the API later supports editing or deleting server entries, the app must cascade the settlement too (TECH-DEBT 14).

The client matches category identity by entry kind and trimmed, case-insensitive name. Income and expense categories with the same name remain distinct. This is consistent with the normalized category creation contract below.

## Backup is a separate operation

Backup and restore move a portable JSON snapshot between the phone and web dashboard. They do not call a server import endpoint. Restore adds missing records to the phone and never overwrites existing records or uploads imported records.

An app-created pending entry remains pending when restored from an app backup. The shared dashboard format preserves its `local-<client_request_id>` entry ID and category, allowing the app to reconstruct the pending queue after a dashboard import and export. The dashboard itself ignores the app-only queue metadata.

Dashboard-originated entries without that app queue identity are restored as phone-only records. They are visible in Khata but are not silently submitted to the server. This distinction prevents a backup restore from accidentally creating duplicate server entries. See [the backup and restore handoff](./backup-restore-guide-backend-handoff.md) for the file contract and [the architecture flow](./khata-architecture-flow-handoff.md) for the full data lifecycle.

## Example request

This is a Cash expense. The phone sends a form body, not JSON:

```text
POST /api/expenses/expense
Content-Type: application/x-www-form-urlencoded
Authorization: Bearer <session token>

subject=Shop rent
category=Rent
amount=12000
entry_date=2026-12-02
client_request_id=7f74b513-2ad0-46e7-9e45-5216e473bc81
```

There is deliberately no `account_id`: that means Cash. For a card expense, the app sends the same fields plus `account_id=12`.

The create response should look like the existing transaction response with the added client ID:

```json
{
  "id": 4821,
  "expense_type": "Expense",
  "subject": "Shop rent",
  "category": "Rent",
  "amount": "12000.00",
  "entry_date": "2026-12-02",
  "account_id": null,
  "description": null,
  "created_at": "2026-12-02T08:00:00Z",
  "updated_at": "2026-12-02T08:00:00Z",
  "client_request_id": "7f74b513-2ad0-46e7-9e45-5216e473bc81"
}
```

## Existing mobile API contract

The mobile app currently uses these routes:

| Purpose | Route | Current request/response notes |
|---|---|---|
| Read categories | `GET /api/expenses/feed-expense-categories` | Category kind is `Expense` or `income`. |
| Create a category | `POST /api/expenses/categories` | JSON: `{ name, type, color }`. |
| Create income | `POST /api/expenses/income` | Form-urlencoded: `subject`, `category`, `amount`, `entry_date`, optional `account_id`, optional `description`. |
| Create expense | `POST /api/expenses/expense` | Form-urlencoded with the same fields. The current backend may require `account_id`; it must become optional for Cash. |
| Read transactions | `GET /api/expenses/transactions` | Returns the business's income and expense entries. |

The app gets the business scope from the authenticated request. The client must not choose another business by sending a `business_id`.

## Required backend changes

### Open question for the backend developer (decide together)

The app already sends one `client_request_id` per queued entry and reuses it on every retry. Whether a retry can create a duplicate depends only on the server. Please answer:

1. Are `POST /api/expenses/income` and `POST /api/expenses/expense` idempotent on `client_request_id`, scoped to the authenticated business (section 1 below)?
2. Do the create response and `GET /api/expenses/transactions` return `client_request_id`?
3. Is `POST /api/expenses/categories` safe to repeat (section 3)?

If all three are yes, the app needs no change. If not, the app adds a guard (mobile TECH-DEBT 20): a create that fails after it was sent (timeout or dropped connection) is marked uncertain and is not resent until a refreshed list shows it is missing; without the id in reads, the app asks the user before sending it again. Until the answer, the Sync Khata button stays manual.

### 1. Make entry creation idempotent

Add a required `client_request_id` string to both create-entry form requests. The mobile app generates one UUID per local entry and reuses it on every attempt.

On the database, add a nullable `client_request_id` column for compatibility with existing records and older clients. Add a unique constraint/index for `(business_id, client_request_id)` for non-null values.

For each create request, the server should:

1. Authenticate the user and determine the business from the authenticated session.
2. Look up `(business_id, client_request_id)`.
3. If it already exists and the request has the same meaningful fields, return that existing entry instead of inserting another.
4. If the same ID exists with different meaningful fields, return `409 Conflict`. Never silently overwrite the earlier entry.
5. Otherwise validate and insert the entry, storing the ID in the same database transaction.

This check and insert must be protected by the unique constraint as well as application code. Two identical requests can arrive at almost the same time.

A safe implementation is: start a database transaction, find the row by business and client ID, return it if the payload matches, otherwise resolve the category and card, insert the entry with the client ID, then commit. If two requests race, let the unique constraint stop the second insert, then load and return the first row. Do not send a success response until the transaction has committed.

The create response should include the new/existing server entry ID and `client_request_id`. `GET /api/expenses/transactions` must also return `client_request_id` for entries created by this flow. The app uses that value to recognize an entry if the server saved it but the original response was lost.

For older records, `client_request_id` can be `null`. Older clients that do not send it can continue using the existing behavior during rollout.

### 2. Support Cash for both income and expense

For both create routes:

- Missing or empty `account_id` means the entry was made with **Cash**.
- A supplied `account_id` must refer to a card/account belonging to the authenticated business.
- Reject an account from another business; do not silently treat it as Cash.

The mobile form offers Cash or a card for both income and expense. Cash entries have no `account_id`. The transaction response should return `account_id: null` for Cash.

### 3. Make category creation safe to repeat

The app has built-in income and expense categories so users can record entries even when the category-list endpoint is unavailable. Before uploading an entry, it checks for the category and creates it if it is missing.

Make `POST /api/expenses/categories` safe to repeat for the same business, category type, and normalized name (trimmed and case-insensitive). Repeating the same create should return the existing category, not create a duplicate and not fail with a duplicate-name error.

Enforce this rule in the database too, using a unique key equivalent to `(business_id, normalized_type, normalized_name)`. This prevents two simultaneous requests from making two copies of the same category.

Category matching must include the type: an income category and an expense category may have the same visible name. Keep the existing accepted type values (`Expense` and `income`) and return the normal category object with its server ID.

The entry routes currently receive the category **name** in the `category` form field. Resolve it within the authenticated business and the entry's kind. If it cannot be resolved, return a clear validation error; do not silently change it to `Other`.

### 4. Validate and report errors consistently

- Return `401` for an invalid/expired session.
- Return `422` for invalid amounts, dates, category/type combinations, or card ownership.
- Return `409` only for reuse of a `client_request_id` with a different payload.
- Return a normal success response for a replay of an identical `client_request_id`.
- Keep validation and entry insertion transactional so a partial entry is not created.

The response schema should continue to include the fields the mobile app already reads: `id`, `expense_type`, `subject`, `category`, `amount`, `entry_date`, `account_id`, `description`, `created_at`, and `updated_at`, plus `client_request_id`.

## Upload order from the app

Before processing the queue, the app refreshes categories, cards, and transactions. If that refresh fails, it stops without attempting uploads and shows the refresh error.

For each pending entry, the app:

1. Finds or creates its category using the category type and name.
2. Sends the entry with its stable `client_request_id`.
3. Stores the returned server ID on the phone.
4. Refreshes `GET /api/expenses/transactions`.
5. Removes the local queued copy only after the server list contains the acknowledged entry by server ID or `client_request_id`.

The queue is stored per business on the phone. A failed item stays saved; a failure for one item must not delete other queued items. The user sees one queue-level result rather than a stream of per-entry errors. If no entries sync and an upload fails, the failure message includes the first upload error; a partial result remains summarized by its synced and remaining counts. The Digital Khata screen has the single manual **Sync Khata** action; future automatic triggers can reuse the same idempotent upload behavior.

## Backend acceptance checks

1. Post one income request with a `client_request_id`; confirm one row is created and both the create response and transaction list include that ID.
2. Post the exact request again; confirm the same row/ID is returned and no duplicate is created.
3. Send two simultaneous copies; confirm the unique constraint still permits only one row.
4. Reuse an existing `client_request_id` with a different amount or category; confirm `409` and no mutation.
5. Create the same category twice for one business; confirm both responses identify one category.
6. Create the same category name for income and expense; confirm they remain distinct.
7. Create income with `account_id` omitted; confirm it is saved with `account_id: null`.
8. Create expense with `account_id` omitted; confirm it is saved as Cash.
9. Create income and expense with a valid business card; confirm the returned account is correct.
10. Try a card from another business; confirm rejection and no entry is created.
11. Try an unknown category; confirm a clear validation error rather than silent substitution.
12. Confirm all routes scope categories, idempotency keys, cards, and entries to the authenticated business.

## Rollout note

The mobile app saves queued records locally before attempting any upload, so unavailable endpoints do not block data entry. Until the backend implements the idempotency and category requirements above, the Sync Khata action may leave entries queued. That is expected and safer than dropping entries or retrying non-idempotent creates.

Do not enable automatic or background upload until the server can safely replay the same `client_request_id` and the transaction list returns it. The mobile UI currently initiates uploads manually. Backup restore remains a local merge and must not be treated as an upload request.

## Recommended Updates
One option is a server side backup import. That would centralize imported records, but needs careful identity matching, conflict handling, and safe retries.

Another option is automatic background sync. It is more convenient, but should wait until the backend can safely recognize repeated requests.

## Final Architectural Decision
Keep local first saving, manual server sync, and additive phone restore for now. Enable automatic uploads only after the backend guarantees idempotent retries and returns the request ID in transaction reads.