<!-- nativeApp\docs\later-list.md -->

# Later list: every small item, never dropped

> Rule (17 Dec): any finding, "fine for now" or "left alone", however small, is written here with where it lives and when it is planned. This file is the one list; `TECH-DEBT.md` item 38 points here, and each phase in the kickoff (section 11) says which items it added or closed. An item is struck through when it ships, with the commit.

| # | Item | Where | Found | Plan |
|:-:|---|---|---|---|
| 1 | App lock and Login PIN share the "Welcome back" heading | `login-pin-screen.tsx` (`pin.loginTitle` in both modes) | P4c | Auth sessions after Khata |
| 2 | "Forgot PIN" does nothing (empty handler, TODO) | `app/(auth)/login-pin.tsx` | P4c | Auth sessions |
| 3 | Number pill uses physical `pl-4 pr-1` (no RTL flip) | `login-pin-screen.tsx` | P4c | Auth sessions |
| 4 | `eslint-disable` for the biometric prompt effect | `login-pin-screen.tsx` | P4c | Auth sessions |
| 5 | `MoreRow` raw hex tints, pressed colour, chevron grey | `features/more/components/more-row.tsx`, `more-screen.tsx` | P4c | More sessions (TECH-DEBT 39) |
| 6 | Home has its own `cardShadow` and a commented out `// style={cardShadow}` | `features/home/components/section-card.tsx`, `khata-shortcuts.tsx` | P4c | Home sessions (TD 34) |
| 7 | `BottomSheet` raw colours: handle `#E4DEDF`, close tile `#F3F1F0`, X `#3A3A3A`, subtitle `#8A8285` | `components/ui/bottom-sheet.tsx` | P4c | Next UI polish guide |
| 8 | `SheetSectionLabel` raw `#9A9496` and physical `ml-1` | `components/ui/sheet-section-label.tsx` | P4c | Next UI polish guide |
| 9 | `StackHeader` back button label hardcoded "Back" (not translated) | `components/ui/stack-header.tsx` | P4c | Next UI polish guide |
| 10 | `ChoiceRow` draws lucide icons directly with a raw `"white"` check, not `<Icon>` | `components/ui/choice-row.tsx` | P4c | Next UI polish guide |
| 11 | `PagedList` footer's `-mt-px` assumes every row has a 1 px bottom border | `khata/components/paged-list.tsx` | P4c | Keep; recheck if a new row type is added |
| ~~12~~ | ~~Sign out header block scrolls with the body (X can scroll away)~~ | `sign-out-sheet.tsx` | P4c | Closed by LO16 (P4d) |
| 13 | The More header image was deleted; restore: `git show 734373f:assets/images/expense-manager/backgrounds/more-header.png` | `assets/` | P4c | Only if the blue header returns |
| 14 | Web dashboard drops partner parties on import | dashboard `PARTY_TYPES` | P5 | After Khata (TD 8) |
| 15 | Older app versions skip a partner party when restoring a new backup | backup parse | P5 | Fine while everyone updates together; recheck before release |
| 16 | `DeliverOptions` keeps its own `py-3` row (not `ChoiceRow`) | `khata/components/deliver-options.tsx` | P4d | Keep; it always shows a two line hint |
