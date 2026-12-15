---
status: approved
---
# Swipe TBR Consolidation Design

**Date:** 2026-12-15
**Branch:** `feat/swipe-tbr-ui-refinements`, 3 commits ahead of `main` at `ad81065`
**Scope:** `swipe-tbr/` client and README. No server change.

## 1. Purpose

A read-only sweep of `swipe-tbr/` found UI and state that no code path triggers. Most of it falls into one pattern: two implementations of one behaviour, where a member can reach one and not the other. This design removes the unreachable copy in each pair, and merges the one pair where both copies are in use.

All paths below are relative to `swipe-tbr/`. Line numbers were read from the working tree at `b9f8d2e` on 2026-12-15.

## 2. Source of the findings

Three parallel agents (sonnet, read-only) covered the UI markup, the store and logic layer, and the client and server contract. They reported 24 findings. Each finding in this design was re-read against the source by the lead session. Nothing was run in a browser.

## 3. Current state

### 3.1 Duplicate implementations

| # | Behaviour | Implementation in use | Duplicate |
|---|---|---|---|
| D1 | Reverse a Queue answer | `back()` and the "Go back" link, `src/lib/screens/Queue.svelte:56-61,128,141` | Toast action: `src/lib/store.svelte.ts:9,12,16,157`, `src/App.svelte:93-98`. None of the 11 `say(` calls passes an action. |
| D2 | Empty pool | `src/lib/screens/Pool.svelte:44-45`, text plus sync button | `src/App.svelte:80-81`. It needs a ready state with no club. `open` at `src/App.svelte:17` is false only then, and the server always sends a club object (`netlify/functions/api.mjs:118,401`). |
| D3 | Turn a failed request into a message | 5 catch blocks in the store: `src/lib/store.svelte.ts:183,250,260,288,373`. Each maps a status code to its own text. | The server's error names. `api()` throws the status only (`src/lib/store.svelte.ts:95`). 12 names are returned at `netlify/functions/api.mjs:388-460`, plus `retryIn` at `:425`. |
| D4 | Decide whether a member may answer | Screens render the answer controls only when `S.meName` is set (`Queue.svelte:84`, `Mine.svelte:59`, `BookSheet.svelte:64`). `mine()` checks `canAct` at `store.svelte.ts:195`. | `disabled={!S.canAct}` on 7 controls: `StanceToggle.svelte:12,13`, `BookSheet.svelte:66,67`, `Queue.svelte:123,125`, `BookFace.svelte:51`. |
| D5 | Identify the member | The name in the link. In live mode the key is `nameKey(me)` (`store.svelte.ts:355`) and `keyName(key)` returns the name. | The `claims` map (`store.svelte.ts:22,25,116,120,128,353`), `claimedBy` (`:151`, no caller), and the `synced` set (`:79,196,358`), which holds one value. |

Notes on reachability:

- D4. `canAct` (`store.svelte.ts:122`) is false with a name present only when the link is read-only. The club link is the one read-only role and it carries no name (`api.mjs:86`). Inferred from the code: no state disables a rendered control.
- D5. The `claims` map has one live use: the sample club keys Ana's preferences under `"sample-me"` (`sample.ts:5,150,163`), and `claims` maps that key to her name. Live data does not need it.

### 3.2 Gaps with no duplicate

| # | Location | Gap |
|---|---|---|
| G1 | `src/lib/ui/SyncButton.svelte:7`, rendered in `Mine.svelte:140`, `Pool.svelte:45`, `Organiser.svelte:145` | In sample mode the button only shows "The sample club has no sheet to sync." (`store.svelte.ts:278`). |
| G2 | `src/App.svelte:27-36`, `Organiser.svelte:88` | "Act as" works in sample mode. The "Hand back" banner sits in an `else if` after the sample banner, so it never shows there. |
| G3 | `Organiser.svelte:10,152-158` | Links are not loaded in sample mode. The "Club link" section shows its text with no button. |
| G4 | `src/lib/ui/BookSheet.svelte:73` | "Pick your name under Queue or Mine to answer." No name picker exists. |
| G5 | `README.md:20` | States that a sync repairs a renamed member tab. The only writes to `_responses` are a member saving their own row (`api.mjs:415-417`). `load()` drops rows whose name is not a current tab (`api.mjs:147`). |
| G6 | `README.md:31` | Lists `name` as a `_config` key. No code writes it. The default is "Book club" (`api.mjs:118`). |

### 3.3 Unused code

- `src/lib/logic.ts:37`: `Support.via` has 5 values. The one consumer tests `!== "none"` (`BookSheet.svelte:69`), which is the same as `value !== null`.
- `src/lib/logic.ts:56,85`: `Suggestion` and `Row` are exported with no importer.
- `src/app.css:228`: `a.row` matches no markup.
- `src/lib/types.ts:6,15,29`: comments name database document paths. Storage is a Google Sheet.
- `src/lib/ui/BookFace.svelte:7`: the `readers = 0` default. Both callers pass the prop.

## 4. Approach

The rule for each pair: keep the implementation a member can reach today and delete the other. Extract a shared function only when both copies are in use. That applies to D3 alone.

### 4.1 D1: delete the toast action

Remove `action` from the `Toast` interface, the `action` parameter and `TOAST_ACTION_MS` from the store, and the action button from `App.svelte`. `say(text, ms = TOAST_MS)` keeps the duration parameter. The close button and the 30 second default stay.

### 4.2 D2: delete the unreachable empty state

Remove the `{:else}` branch at `App.svelte:79-82` and the `SyncButton` import at `:7`.

### 4.3 D3: one error-message function

`ApiError` gains `code` and `retryIn`. `api()` reads the JSON body of a failed response and passes both. One function in the store, `why(e)`, returns the reason for a failed request:

| Server result | Reason text |
|---|---|
| 401 | This link no longer works. Ask the organiser for a new one. |
| 403 | This link does not allow it; ask the organiser for your own link. |
| 429 `too_soon` | The sheet was synced less than a minute ago. Try again in `retryIn` seconds. |
| 500 `not_configured` | The club's server is not set up yet. Tell the organiser. |
| 502 `sheet_unreachable` | The club's sheet can't be reached right now. |
| Any other response | Try again in a moment. |
| No response | Check your connection. |

Each of the 5 call sites keeps its own lead-in ("That was not saved.", "The sync did not finish.", "The links could not be loaded.", "The link was not replaced.") and appends the reason. The full-screen state stores the reason when the first load fails, and `App.svelte:75` shows it in place of the fixed "Check your connection" text. The `badlink` and `nolink` screens are unchanged.

### 4.4 D4: no change

The 7 `disabled` attributes stay. See decision 6.

### 4.5 D5: delete the parts with no use

Delete `claimedBy`. `synced` becomes a boolean. The `claims` map stays. See decision 7.

### 4.6 Gaps

- G1. `SyncButton` renders only when the store is neither read-only nor in sample mode. The sample message at `store.svelte.ts:278` becomes a silent return.
- G2. The "Acting as" banner becomes its own `{#if S.actAs}` block, so it shows under the sample banner.
- G3. The "Club link" section is hidden in sample mode.
- G4. New text: "Answering needs your own member link. Ask the organiser for it."
- G5. New README text: renaming a tab keeps its link, a sync updates the pool, and the member's earlier answers stay under the old name in `_responses` until that row is renamed by hand.
- G6. The README states that `name` is typed into `_config` by hand and defaults to "Book club".

### 4.7 Unused code

Delete `Support.via` and test `mine.value !== null` in `BookSheet.svelte`. Drop the `export` keyword from `Suggestion` and `Row`. Delete the `a.row` selector. Reword the 3 comments in `types.ts` to name the sheet tabs. The `readers` default stays: removing it changes nothing a reader or a user sees.

## 5. Key decisions

1. **"Go back" is the undo.** The toast action is deleted, not wired. This follows the answer given in the session on 2026-12-15.
2. **The missing variable name is not shown to members.** The `not_configured` message tells the member to contact the organiser. The variable name stays in the response body, where `README.md:148` already points.
3. **"Act as" stays in sample mode.** It demonstrates single-device mode. The fix is to show "Hand back" there, a 1-line change, in place of hiding the feature.
4. **The rename gap is documented, not fixed.** Moving a renamed member's row in `_responses` is a server behaviour change. It is out of scope here.
5. **No new test runner.** `npm test` runs `test/api.test.mjs`, which covers the server only (121 lines). The project rule is against over-engineering the test suite. Client changes are verified by `npm run build` and by loading the built page through `test/preview.mjs`, which serves the real server function over an in-memory sheet.

6. **The `disabled` attributes stay.** They are harmless, the conclusion that no state reaches them is inferred and was not run, and removing them edits 4 files for no visible change. Added after the over-engineering review on 2026-12-15.
7. **The `claims` map stays.** Removing it means re-keying the sample club's data, which is the riskiest change in the first draft and has no visible result. Only the parts with no use are deleted: `claimedBy` and the set that works as a boolean. Added after the same review.
8. **The 400 responses get no message of their own.** `bad_cap`, `bad_book` and `no_member` come from requests the UI does not send. They fall to "Try again in a moment."

## 6. Verification

- `npm run build` before every commit: svelte-check with 0 errors and 0 warnings, then the vite build.
- `npm test` once at the start and once at the end. The server is not changed, so the result must not move.
- One browser pass at the end over `node test/preview.mjs`, covering the sync reason text, the sample club controls, and the book sheet prompt.
- The `not_configured` text is not exercised in the browser unless the preview can start with a variable unset. The plan states the result either way.

## 7. Proposed commits

| # | Commit | Group | Files |
|---|---|---|---|
| 1 | `refactor: remove the unused toast action` | D1 | `store.svelte.ts`, `App.svelte` |
| 2 | `refactor: remove the unreachable no-books screen` | D2 | `App.svelte` |
| 3 | `feat: show the server's reason when a request fails` | D3 | `store.svelte.ts`, `App.svelte` |
| 4 | `refactor: delete claimedBy and make synced a boolean` | D5 | `store.svelte.ts` |
| 5 | `fix: hide server-only controls in the sample club` | G1, G2, G3 | `SyncButton.svelte`, `App.svelte`, `Organiser.svelte`, `store.svelte.ts` |
| 6 | `docs: correct the answer prompt and the README on renames and the club name` | G4, G5, G6 | `BookSheet.svelte`, `README.md` |
| 7 | `chore: delete unused exports, selector and comments` | 3.3 | `logic.ts`, `BookSheet.svelte`, `app.css`, `types.ts` |

Commits 1, 2, 4 and 7 delete code. Commit 3 is the only one that adds logic: one function of 7 branches and 2 fields on the error class.

## 8. Out of scope

- Any change to `netlify/functions/api.mjs`, including a sync that moves a renamed member's answers.
- The sync toast reporting merged duplicates and uncertain moods (`api.mjs:361`). The Organiser screen shows them after the next refresh.
- The redirect for `next` and `my-books` hashes (`src/lib/route.svelte.ts:5,15`). It stays until the user confirms that no bookmarks from the earlier version exist.
- The "Still loading the club's data" guard (`store.svelte.ts:196-198`). It is inferred to be unreachable and is kept as a cheap check.
- The Members caption in the Organiser screen, which mentions links in sample mode where no link buttons show.
- A client test runner.
- Removing the 7 `disabled={!S.canAct}` attributes (decision 6).
- Removing the `claims` map and re-keying the sample club (decision 7).
- The `readers = 0` default in `BookFace.svelte:7`.
