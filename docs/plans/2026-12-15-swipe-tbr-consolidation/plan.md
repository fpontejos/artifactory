# Swipe TBR Consolidation Implementation Plan

**Source spec:** `docs/plans/2026-12-15-swipe-tbr-consolidation/design.md` (status: approved)
**Goal:** Remove the unreachable copy of each duplicated behaviour in `swipe-tbr/`, and route every failed request through one function that states the server's reason.
**Architecture:** Client-only change to a Svelte 5 single-file app. 4 of the 7 commits delete code. 1 commit adds logic: a `why(e)` function in the store and 2 fields on `ApiError`. The server function is not changed.
**Out of scope:** any change to `netlify/functions/api.mjs`; the sync toast reporting merges and uncertain moods; the old-hash redirect in `route.svelte.ts`; the "Still loading" guard; the Members caption in sample mode; a client test runner; the 7 `disabled={!S.canAct}` attributes; the `claims` map; the `readers = 0` default.
**Execution handoff:** inline execution in the lead session. 7 sequential tasks, 1 to 4 files each, with overlapping writes to `store.svelte.ts` and `App.svelte`.

All paths are relative to `swipe-tbr/`. Commands run from `swipe-tbr/`. Line numbers are from `b9f8d2e` and shift as tasks land. Each step quotes the text to change, so match on the text.

## Conventions for every task

- **No test-first step.** The project has no client test runner and the design keeps it that way (decision 5). The gate for each task is `npm run build`, run as its own command, with the exit status and the svelte-check summary line read before the commit.
- **Gate pass condition:** exit 0, `0 ERRORS 0 WARNINGS`, and `dist/index.html` written.
- **Commits:** one per task, staged by explicit path, on `feat/swipe-tbr-ui-refinements`. No push.
- **No approval gates.** No task adds a dependency, an endpoint, or a public contract.

## Files

| File | Tasks | What changes |
|---|---|---|
| `src/lib/store.svelte.ts` | 1, 3, 4, 5 | Toast type and `say`; `ApiError`, `api`, `why`, 5 catch blocks, `problemWhy`; `claimedBy`, `synced`; the sample guard in `requestSync` |
| `src/App.svelte` | 1, 2, 3, 5 | Toast action button; no-books branch; full-screen reason; "Acting as" banner |
| `src/lib/ui/SyncButton.svelte` | 5 | Render condition |
| `src/lib/screens/Organiser.svelte` | 5 | "Club link" section condition |
| `src/lib/ui/BookSheet.svelte` | 6, 7 | Prompt text; `via` test |
| `README.md` | 6 | Rename note; `name` key note |
| `src/lib/logic.ts` | 7 | `Support.via`; 2 `export` keywords |
| `src/app.css` | 7 | `a.row` selector |
| `src/lib/types.ts` | 7 | 3 comments |

## Task 0: Baseline

**Files:** none
**Depends on:** none
**Status:** ○ pending

- [ ] Step 1: `npm test`. Record the exit status. This is the server baseline.
- [ ] Step 2: `npm run build`. Record the exit status and the size of `dist/index.html`.

No commit.

## Task 1: Remove the unused toast action

**Files:** Modify `src/lib/store.svelte.ts:9-16,156-158`; Modify `src/App.svelte:93-98`
**Depends on:** Task 0
**Status:** ○ pending

- [ ] Step 1: In `store.svelte.ts`, replace the Toast type and the two constants.

```ts
// before
/** A toast may carry one action, such as Undo after a Queue answer. */
export interface Toast {
  text: string;
  action?: { label: string; run: () => void };
}

const TOAST_MS = 30_000;
const TOAST_ACTION_MS = 10_000;

// after
export interface Toast {
  text: string;
}

const TOAST_MS = 30_000;
```

- [ ] Step 2: In `store.svelte.ts`, replace the head of `say`.

```ts
// before
  /** Shows a toast that closes after `ms`: 30 seconds by default, 10 when it carries an action such as Undo. */
  say(text: string, action?: Toast["action"], ms = action ? TOAST_ACTION_MS : TOAST_MS) {
    const t: Toast = { text, action };

// after
  /** Shows a toast that closes after `ms`, 30 seconds by default, or when the member closes it. */
  say(text: string, ms = TOAST_MS) {
    const t: Toast = { text };
```

- [ ] Step 3: In `App.svelte`, delete the action block inside the toast. The text span and the close button stay.

```svelte
      {#if S.toast.action}
        {@const action = S.toast.action}
        <button type="button" class="min-h-11 flex-none border-0 bg-transparent px-3 text-[14px] font-semibold text-card underline" onclick={() => { action.run(); S.toast = null; }}>
          {action.label}
        </button>
      {/if}
```

- [ ] Step 4: `grep -rn "action" src/App.svelte src/lib/store.svelte.ts`. Expected: only the `action` parameter of `api()` and its uses.
- [ ] Step 5: Verify gate: `npm run build`.
- [ ] Step 6: Commit: `git add src/lib/store.svelte.ts src/App.svelte` and `git commit -m "refactor: remove the unused toast action"`.

## Task 2: Remove the unreachable no-books screen

**Files:** Modify `src/App.svelte:7,79-82`
**Depends on:** Task 1
**Status:** ○ pending

- [ ] Step 1: Delete the `{:else}` branch that follows the `nodb` block. The `{/if}` that closes the chain stays.

```svelte
      {:else}
        <p class="m-0 text-[16px] leading-[1.45] text-muted"><strong>No books yet.</strong> A sync fills the pool from the members' tabs of the sheet.</p>
        <SyncButton primary />
```

- [ ] Step 2: Delete the import at line 7: `import SyncButton from "./lib/ui/SyncButton.svelte";`.
- [ ] Step 3: `grep -n "SyncButton" src/App.svelte`. Expected: no output.
- [ ] Step 4: Verify gate: `npm run build`.
- [ ] Step 5: Commit: `git add src/App.svelte` and `git commit -m "refactor: remove the unreachable no-books screen"`.

## Task 3: Show the server's reason when a request fails

**Files:** Modify `src/lib/store.svelte.ts:83-96,101,183-187,250-252,260-262,288-297,373-380`; Modify `src/App.svelte:75`
**Depends on:** Task 2
**Status:** ○ pending

- [ ] Step 1: Replace `ApiError` and the failure line of `api()`, and add `why` after `api()`.

```ts
class ApiError extends Error {
  constructor(
    public status: number,
    public code = "",
    public retryIn = 0,
  ) {
    super("api " + status);
  }
}
```

```ts
// before
  if (!res.ok) throw new ApiError(res.status);

// after
  if (!res.ok) {
    const b = obj(await res.json().catch(() => null));
    throw new ApiError(res.status, str(b.error), Number(b.retryIn) || 0);
  }
```

```ts
/** Why a request failed, in words the reader can act on. */
function why(e: unknown): string {
  if (!(e instanceof ApiError)) return "Check your connection.";
  if (e.status === 401) return "This link no longer works. Ask the organiser for a new one.";
  if (e.status === 403) return "This link does not allow it; ask the organiser for your own link.";
  if (e.code === "too_soon") return `The sheet was synced less than a minute ago. Try again in ${e.retryIn} seconds.`;
  if (e.code === "not_configured") return "The club's server is not set up yet. Tell the organiser.";
  if (e.code === "sheet_unreachable") return "The club's sheet can't be reached right now.";
  return "Try again in a moment.";
}
```

- [ ] Step 2: Add a field below `problem` in the `Store` class.

```ts
  /** The reason shown on the full-screen state when the first load fails. */
  problemWhy = $state("");
```

- [ ] Step 3: Replace the catch in `put` (the block at `:183-187`).

```ts
// before
      .catch((e: unknown) => {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          this.say("That was not saved. This link does not allow it; ask the organiser for your own link.");
        } else this.say("That was not saved. Check your connection and try again.");
      })

// after
      .catch((e: unknown) => this.say("That was not saved. " + why(e)))
```

- [ ] Step 4: Replace the catch in `loadLinks` and in `replaceLink`.

```ts
// loadLinks
    } catch (e) {
      this.say("The links could not be loaded. " + why(e));
    }

// replaceLink
    } catch (e) {
      this.say("The link was not replaced. " + why(e));
    }
```

- [ ] Step 5: Replace the catch in `requestSync` (the block at `:288-297`).

```ts
    } catch (e) {
      this.say("The sync did not finish. " + why(e));
    } finally {
```

- [ ] Step 6: In `refresh`, store the reason in the branch that sets `offline`.

```ts
      } else if (this.status !== "ready") {
        this.problem = "offline";
        this.problemWhy = why(e);
        this.status = "nodb";
      }
```

- [ ] Step 7: In `App.svelte`, replace the fixed text in the last branch of the `nodb` block.

```svelte
<!-- before -->
            <strong>The club's data can't be reached.</strong> Check your connection; the app keeps trying while this page is open.

<!-- after -->
            <strong>The club's data can't be reached.</strong> {S.problemWhy} The app keeps trying while this page is open.
```

- [ ] Step 8: `grep -n "Check your connection" src/lib/store.svelte.ts src/App.svelte`. Expected: 1 line, inside `why`.
- [ ] Step 9: Verify gate: `npm run build`.
- [ ] Step 10: Commit: `git add src/lib/store.svelte.ts src/App.svelte` and `git commit -m "feat: show the server's reason when a request fails"`.

## Task 4: Delete claimedBy and make synced a boolean

**Files:** Modify `src/lib/store.svelte.ts:79,151-153,196,358`
**Depends on:** Task 3
**Status:** ○ pending

- [ ] Step 1: Delete the method.

```ts
  claimedBy(name: string): string | null {
    return Object.keys(this.claims).find((id) => this.claims[id] === name) ?? null;
  }
```

- [ ] Step 2: Replace the 3 uses of the set.

```ts
// before
const synced = new Set<string>();
    if (!this.sample && !synced.has("prefs")) {
    synced.add("prefs");

// after
let synced = false;
    if (!this.sample && !synced) {
    synced = true;
```

- [ ] Step 3: `grep -rn "claimedBy\|synced\." src`. Expected: no output.
- [ ] Step 4: Verify gate: `npm run build`.
- [ ] Step 5: Commit: `git add src/lib/store.svelte.ts` and `git commit -m "refactor: delete claimedBy and make synced a boolean"`.

## Task 5: Hide server-only controls in the sample club

**Files:** Modify `src/lib/ui/SyncButton.svelte:7`; Modify `src/lib/store.svelte.ts:277-279`; Modify `src/App.svelte:32`; Modify `src/lib/screens/Organiser.svelte:149-161`
**Depends on:** Task 4
**Status:** ○ pending

- [ ] Step 1: In `SyncButton.svelte`, change the condition.

```svelte
<!-- before -->
{#if !S.readOnly}
<!-- after -->
{#if !S.readOnly && !S.sample}
```

- [ ] Step 2: In `requestSync`, fold the sample message into the guard. The sample check stays in the guard: a device can hold a live link while it shows the sample club, and the sample must not sync the real sheet.

```ts
// before
    if (this.syncing) return;
    if (this.sample) return this.say("The sample club has no sheet to sync.");
    if (!token || this.readOnly) return;

// after
    if (this.syncing || this.sample || !token || this.readOnly) return;
```

- [ ] Step 3: In `App.svelte`, make the "Acting as" banner its own block so it shows under the sample banner.

```svelte
<!-- before -->
  {:else if S.actAs}
<!-- after -->
  {/if}
  {#if S.actAs}
```

- [ ] Step 4: In `Organiser.svelte`, wrap the last `<details>` block, the one whose summary is "Club link", in `{#if !S.sample}` and `{/if}`.
- [ ] Step 5: Verify gate: `npm run build`.
- [ ] Step 6: Commit: `git add src/lib/ui/SyncButton.svelte src/lib/store.svelte.ts src/App.svelte src/lib/screens/Organiser.svelte` and `git commit -m "fix: hide server-only controls in the sample club"`.

## Task 6: Correct the answer prompt and the README

**Files:** Modify `src/lib/ui/BookSheet.svelte:73`; Modify `README.md:20,31`
**Depends on:** Task 5
**Status:** ○ pending

- [ ] Step 1: In `BookSheet.svelte`, replace the prompt text.

```
before: Pick your name under Queue or Mine to answer.
after:  Answering needs your own member link. Ask the organiser for it.
```

- [ ] Step 2: In `README.md`, replace line 20.

```markdown
<!-- before -->
- Renaming a tab keeps its link. Run a sync afterwards, because the pool and the answers are stored by name.

<!-- after -->
- Renaming a tab keeps its link. Run a sync afterwards so the pool lists the new name. The member's earlier answers stay under the old name in `_responses` and stop counting; rename that row by hand to keep them.
```

- [ ] Step 3: In `README.md`, add one sentence after the table that holds the `_config` row at line 31.

```markdown
`name` is the club's name. No part of the app writes it: type it into `_config` by hand, or the app shows "Book club".
```

- [ ] Step 4: Verify gate: `npm run build`.
- [ ] Step 5: Commit: `git add src/lib/ui/BookSheet.svelte README.md` and `git commit -m "docs: correct the answer prompt and the README on renames and the club name"`.

## Task 7: Delete unused exports, selector and comments

**Files:** Modify `src/lib/logic.ts:37,44-52,56,85`; Modify `src/lib/ui/BookSheet.svelte:69`; Modify `src/app.css:227-228`; Modify `src/lib/types.ts:6,15,29`
**Depends on:** Task 6
**Status:** ○ pending

- [ ] Step 1: In `logic.ts`, delete the `via` line from the `Support` interface, and delete the `via: "...",` property from each of the 6 `return` statements in `support()` at `:44-52`.
- [ ] Step 2: In `BookSheet.svelte`, replace the test.

```svelte
<!-- before -->
            {#if mine && mine.via !== "none"}
<!-- after -->
            {#if mine && mine.value !== null}
```

- [ ] Step 3: In `logic.ts`, change `export interface Suggestion` to `interface Suggestion` and `export interface Row` to `interface Row`.
- [ ] Step 4: In `app.css`, reduce the selector.

```css
/* before */
button.row,
a.row {
/* after */
button.row {
```

- [ ] Step 5: In `types.ts`, replace the 3 comments.

```ts
/** The club's settings, from the `_config` tab. */
/** One book: a row of the `_pool` tab. */
/** One member's row of the `_responses` tab: everything they have said. Nothing in it expires. */
```

- [ ] Step 6: `grep -rn "\.via\|via:" src`. Expected: no output.
- [ ] Step 7: Verify gate: `npm run build`.
- [ ] Step 8: Commit: `git add src/lib/logic.ts src/lib/ui/BookSheet.svelte src/app.css src/lib/types.ts` and `git commit -m "chore: delete unused exports, selector and comments"`.

## Task 8: Final verification

**Files:** none
**Depends on:** Task 7
**Status:** ○ pending

- [ ] Step 1: `npm test`. The exit status must equal the Task 0 baseline.
- [ ] Step 2: `npm run build`, then start `node test/preview.mjs` in the background. It prints 4 links: Organiser, Club, Ana, Ben.
- [ ] Step 3: Browser pass, one screenshot per check:

| Check | Link | Expected |
|---|---|---|
| Sync reason | Ana, "Request sync" twice within a minute | Second toast reads "The sync did not finish. The sheet was synced less than a minute ago. Try again in N seconds." |
| Toast | Ana, after any toast | Close button present. No action button. |
| Book sheet prompt | Club, open a book | "Answering needs your own member link. Ask the organiser for it." |
| Sample sync | Any, "Look around a sample club" | No "Request sync" button on Mine, Pool or Organiser. |
| Sample act-as | Sample, Organiser, "Act as" | "Acting as" banner with "Hand back" shows under the sample banner. "Hand back" returns to Organiser. |
| Sample club link | Sample, Organiser | No "Club link" section. |
| Sample answers | Sample, Queue and Mine | Ana's answers show. "Go back" reverses the last answer. |
| Bad link | Address with a changed token | "This link no longer works." screen. |

- [ ] Step 4: Stop the preview process by its task id.
- [ ] Step 5: Report. State each check as passed, failed, or not run. The `not_configured` and `sheet_unreachable` texts are reported as not exercised unless the preview could be started in that state.

A failure found here is fixed in its own commit.

## Self-review

| Check | Result |
|---|---|
| Every design group maps to a task | D1 Task 1, D2 Task 2, D3 Task 3, D5 Task 4, G1 to G3 Task 5, G4 to G6 Task 6, section 3.3 Task 7. D4 is out of scope by decision 6. |
| No placeholders | Every code step carries the text to change. |
| Names match across tasks | `why`, `problemWhy`, `ApiError.code`, `ApiError.retryIn` are defined in Task 3 and used only there. |
| Approval gates | None needed: no endpoint, dependency, schema or public contract changes. |
| Every task has a verify step | `npm run build` in Tasks 1 to 7. Task 8 adds `npm test` and the browser pass. |
| Every deferral is in Out of scope | 9 items, matching design section 8. |
