<!-- nativeApp\docs\backup-restore-guide-backend-handoff.md -->

# Khata backup and restore: handoff guide

## Purpose

The mobile app and web dashboard exchange Khata backups as JSON files. The file is a portable copy of a business's records, not a server upload request. The app reads and writes the shared `filernow-khata-backup` version 1 format.

No backend backup endpoint is required for the current mobile feature. The backend work for uploading new entries is separate and is described in [the offline first sync handoff](./khata-offline-first-sync-backend-handoff.md).

## Simple mental model

Think of the backup file as a box of copied pages. Export puts the current Live Khata pages into the box. Restore checks the page IDs and adds only pages the phone does not already have. It does not erase, replace, or upload records.

The device remains responsible for saving and restoring the file. The server remains responsible for records that have already been synced. The **Sync Khata with server** button is the separate action that uploads app queue entries.

## Shared file format

The mobile app uses the same application ID and version as the dashboard:

```json
{
  "app": "filernow-khata-backup",
  "version": 1,
  "exportedAt": "2026-12-02T09:00:00.000Z",
  "entries": [],
  "categories": [],
  "cards": [],
  "parties": []
}
```

The standard arrays contain:

| Field | Contents |
|---|---|
| `entries` | Income, expenses, and Udhaar, including category, card, party, date, and description references where available. An Udhaar entry created by the settlement toggle also carries `source: { "type": "daily", "id": "<entry id>" }` (allowed types: `daily`, `cash`, `bill`). |
| `categories` | Category ID, label, kind, and colour. |
| `cards` | Card ID, label, balance, last four digits, expiry, and display colour. The full card number is not included. |
| `parties` | Party ID, name, type, phone, slug, optional `role` (a preset key such as `wholesaler`, or custom text up to 24 characters) and optional `address` (up to 160 characters), and creation or reminder dates where available. |
| `businessKhata` | Optional, mobile only since 4B1. Stock items, stock movements, bills, cash entries (with `method`: cash, bank, jazzcash, easypaisa), cash categories, opening cash and bill settings. The dashboard ignores it until web W4. |

Mobile backups can also contain `entryPartyLinks` and `pendingEntries`. These are mobile extensions. The current dashboard parser ignores unknown top level fields, while still reading the standard arrays.

`pendingEntries` contains the mobile queue identity and category details for an app-created pending entry:

```json
{
  "clientRequestId": "7f74b513-2ad0-46e7-9e45-5216e473bc81",
  "entryId": "local-7f74b513-2ad0-46e7-9e45-5216e473bc81",
  "categoryName": "Sales",
  "categoryColor": "secondary"
}
```

`serverId` is optional and is omitted until the server has acknowledged the entry. The `entryId` identifies the entry in the standard `entries` array. The mobile app uses this extension to preserve a pending queue during a direct app backup and restore.

If a file passes through the dashboard, the dashboard drops the mobile extension but preserves the entry ID and category. The mobile parser recognizes its reserved `local-` entry ID and reconstructs the pending request ID from the suffix. This keeps retries stable across a dashboard import and export.

## What the mobile app includes

The app creates a Live snapshot from server entries, phone entries, pending queue entries, categories, cards, and parties. It includes party links on entries where available. Demo practice data is excluded even when the user opens the backup panel while Demo mode is active.

An entry that the server already knows is included in the file. If its server ID is present in the phone's refreshed server snapshot during restore, the app does not add a second copy.

## Restore behavior

Restore runs locally on the active business:

1. The app checks the file ID, version, and record shapes.
2. Invalid individual rows are skipped rather than trusted.
3. Existing entries, parties, categories, and cards are matched by stable ID. A category with a different ID but the same kind and name can be linked to the existing category.
4. Only missing records are added to the phone's persisted business data. One exception fills gaps without overwriting: a party that already exists on the phone gets the backup's `role` or `address` only when its own value is empty.
5. App queue metadata is restored as a pending queue entry. Other income and expense rows from a dashboard backup remain phone only.

Restore does not call income, expense, card, or category create endpoints. It never uses an imported card ID as if it were a server account ID. A restored card that has no matching server card is shown as a phone only snapshot and cannot be selected for a new server synced entry.

This is intentionally different from **Sync Khata with server**. The sync action uploads only entries already in the app's durable pending queue. It does not upload ordinary rows imported from the dashboard.

## Compatibility details

The current dashboard parser requires numeric `expiryMonth` and `expiryYear` fields for a card. The mobile app allows expiry to be unknown, so it writes numeric `0` for both fields. The dashboard accepts those numeric fields and displays the unknown expiry as `00/00`; the mobile parser converts the zeros back to unknown. Do not treat this value as a real expiry date.

The shared format is additive and ID based, matching the current dashboard restore behavior. IDs are important: changing an ID can make a restore look like a new record and create a duplicate in the destination's local data.

Receipt images are copied as the stored `receiptImage` string. A device specific file URI may not point to a real file on another device. Base64 image data is portable but increases file size. The current feature does not package external image files into the JSON.

## Data safety and privacy

The JSON backup is not encrypted by the app. It can contain transaction details, party contact information, and receipt image data. It contains only the last four digits for cards, not a full card number, and it does not contain an authentication token. Users should save and share the file as sensitive business data. The app offers Save to device (a folder the user picks once) or Share for the backup file, the same choices as export, and Restore opens its picker in that saved folder.

## Backend scope

There is no backup upload or restore API in the current design. Do not make a server endpoint infer that a backup file should be imported just because it has this application ID.

If a future feature is meant to import a backup into server records, design it as a separate explicit operation. It will need business scoping from the authenticated account, idempotent transaction IDs, category and card mapping, conflict reporting, and a preview or confirmation before creating records. Do not silently convert the current local restore into a server write.

## Acceptance checks

1. Export a mobile backup containing income, expense, Udhaar, categories, cards, and parties. Confirm the dashboard version 1 parser accepts the file.
2. Export a dashboard backup and restore it in the app. Confirm all valid rows appear in the active business.
3. Restore the same file twice. Confirm the second restore adds no duplicates.
4. Send an app backup through dashboard import and export, then restore it in the app. Confirm a queued `local-<id>` entry is again in the mobile queue with the same request ID.
5. Confirm demo data is never present in a backup.
6. Confirm restoring a file makes no network create requests.
7. Confirm a card without known expiry is accepted by the dashboard with numeric zero expiry fields, displays as `00/00`, and is unknown again after mobile restore.
8. Confirm imported cards without a matching server card cannot be used as account IDs for new entries.
9. Confirm a restored receipt file URI is not assumed to be available on a different device.
10. Confirm a party's `role` and `address` survive a backup and restore, and that restore fills them on an existing party only when they are empty.
11. Confirm a settlement entry keeps its `source` link after a restore, and that a file without `role`, `address` or `source` (older backups, dashboard files) still restores.
