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
| ~~9~~ | ~~`StackHeader` back button label hardcoded "Back" (not translated)~~ | `components/ui/stack-header.tsx` | P4c | Closed in P4g (`common:actions.back`) |
| 10 | `ChoiceRow` draws lucide icons directly with a raw `"white"` check, not `<Icon>` | `components/ui/choice-row.tsx` | P4c | Next UI polish guide |
| 11 | `PagedList` footer's `-mt-px` assumes every row has a 1 px bottom border | `khata/components/paged-list.tsx` | P4c | Keep; recheck if a new row type is added |
| ~~12~~ | ~~Sign out header block scrolls with the body (X can scroll away)~~ | `sign-out-sheet.tsx` | P4c | Closed by LO16 (P4d) |
| 13 | The More header image was deleted; restore: `git show 734373f:assets/images/expense-manager/backgrounds/more-header.png` | `assets/` | P4c | Only if the blue header returns |
| 14 | Web dashboard drops partner parties on import | dashboard `PARTY_TYPES` | P5 | After Khata (TD 8) |
| 15 | Older app versions skip a partner party when restoring a new backup | backup parse | P5 | Fine while everyone updates together; recheck before release |
| 16 | `DeliverOptions` keeps its own `py-3` row (not `ChoiceRow`) | `khata/components/deliver-options.tsx` | P4d | Keep; it always shows a two line hint |
| 17 | Two system dialogs (`Alert.alert`) remain: the biometric offer after login (`biometric/lib/offer-biometric-login.ts`) and the language restart confirm (`language/hooks/use-change-language.ts`). The P4b text "none left" was wrong (corrected in kickoff 11.27 item 2) | those two files | P4e | Next UI polish guide: `ConfirmModal` |
| 18 | Picking Urdu on first launch restarts into Welcome, not the number screen: `app/index.tsx` sends every signed out user to `/welcome` (its `hasOnboarded` branch is commented out), while `language-screen.tsx` expects `/register`. Found in code; confirm on a device | `app/index.tsx`, `language-screen.tsx` | P4e | App intro sessions after Khata |
| 19 | Change PIN: `authApi.changePin` exists, no screen uses it | `auth/api/auth-api.ts` | P4e | Auth sessions |
| 20 | Only one number per phone can have biometric login (one stored biometric phone) | `storage/secure-session.ts` | P4e | Auth sessions |
| 21 | Expo Go never flips to right to left (`needsDirectionChange` is false there, by design: Expo Go can't restart the app). Not an app bug; Urdu layout must be checked on a development build | `i18n/direction.ts` | P4e | Testing session: set up a development build (Android and iOS) |
| 22 | Unused assets stay until one cleanup pass: the More images P4e no longer shows, the old social logos, the More header image, and any others found then | `assets/images/` | P4e | Before the client APK |
| ~~23~~ | ~~Socials use plain lucide icons with names (lucide has no brand logos); brand style social icons to come~~ | `more/data/social-links.ts` | P4e | Closed 19 Dec: Follow us shows each platform's mark in our theme (brand icons, social set) |
| 24 | No `eas.json`, no Android `versionCode`: EAS isn't set up | `app.json` | P4e | Release session, after P9 |
| ~~25~~ | ~~App lock check steps missed the 30 s rule (it locks after 30 s in the background or on a cold start)~~ | `use-lock-on-background.ts` | P4e | Closed: the steps now say it |
| 26 | Never tested on iOS (only Android: Expo Go on an emulator and phones) | the whole app | P4e | Testing session, before the client APK |
| 27 | Small text below 4.5:1: `text-secondary-muter` (2.5:1) carries some small text (for example the More version line); the Khata "in" amounts in `success` (3.3:1) are 14 px bold | `docs/color-system.md` section 4 | P4e | A contrast pass with the next UI polish guide |
| 28 | Dark mode: the brand icons are PNGs from the light tokens, so they need a dark render or SVG components with token props | TECH-DEBT 19 | P4e | With dark mode |
| ~~29~~ | ~~`tsc` failed with TS2882 on `global.css` wherever `expo start` had not generated `expo-env.d.ts` (fresh clones, CI, worktrees)~~ | `nativewind-env.d.ts` | P4f | Closed in P4f (`docs/typecheck-setup.md`) |
| 30 | `partyInitials` lives in the party feature but the More account card uses it too; move it to `src/lib` if a third user appears | `party/lib/party.ts` | P4f | Next UI polish guide |
| 31 | `MoreRow` icon tiles stay `bg-primary-tint` (the icons thread's tile); they are rows, not filled boxes. Recheck once the 5th icon style lands | `more/components/more-row.tsx` | P4f | Icons thread follow up |
| 32 | Only the More page is white; other screens with plain white blocks stay on `page-bg`. If a filled box appears on one of them, that screen turns white too | `docs/color-system.md` section 7 | P4f | When it happens |
| 33 | The tab bar still has raw hex for its active and inactive label colours and its hairline (`ACTIVE`, `INACTIVE`, `BAR_LINE`); only its shadow moved to the `bar-shadow` token | `components/tab-bar/app-tab-bar.tsx` | P4g | Next UI polish guide |
| 34 | The new top bar is not seen on a device yet: check a notched phone, a phone without a notch, and the Android shadow strength (`elevation: 3`) | `components/header/top-bar.tsx` | P4g | Your review |
| 35 | The old `emIcons.gridMenu` (expense-manager header picture) is now unused by the header; it waits for the cleanup pass | `constants/expense-manager-icons.ts` | P4g | Before the client APK (with 22) |
| 36 | The More page's back button logic (go Home when there is nothing to go back to) is still written in the screen, not in a shared header | `more/screens/more-screen.tsx` | P4g | More sessions (TECH-DEBT 39 item 2) |
| 37 | The header crown does nothing: `AppHeader` takes `onPremiumPress`, no screen passes it | `components/header/app-header.tsx`, `app/(tabs)/_layout.tsx` | P4g | Header sessions (`plan/header-history.md`): a Premium screen or a coming soon modal |
| 38 | `components/header/brand-logo.tsx` was never used | `components/header/brand-logo.tsx` | P4g | Cleanup pass, with 22 |
