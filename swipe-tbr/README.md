# Swipe TBR

Swipe TBR as an ordinary website, served at `/swipe-tbr/` on the artifactory-apps Netlify site. The club's Google Sheet is the only store: members list books on
their own tabs, the pool and everyone's answers live on three tabs the app owns, and a server
function stands between the browser and Google.

## Links

Nobody signs in. The link says who is looking.

| Link | Opens | Can do |
|---|---|---|
| Club link | Pool and ranking | Read only |
| Member link, one per tab | The whole app as that member | Answer books, set vibes and genres, read flags |
| Organiser link | Organiser screen | Pick a book, change the pool cap, copy or replace member links, act as a member |

A link is `https://your-site/swipe-tbr/#` followed by a 22-character code. The code is computed from
`TBR_SECRET`, the sheet ID and the tab's internal ID. No codes are stored anywhere.

- Renaming a tab keeps its link. Run a sync afterwards so the pool lists the new name. The member's earlier answers stay under the old name in `_responses` and stop counting; rename that row by hand to keep them.
- "Replace" in the Organiser screen gives one member a new link and turns the old one off.
- Changing `TBR_SECRET` turns off every link at once, the organiser's included.
- A member link works like a password: whoever has it answers as that member.

## Sheet layout

Every tab whose name does not start with `_` is a member. The app owns these tabs:

| Tab | Columns |
|---|---|
| `_config` | `key`, `value`. Keys: `name`, `poolCap`, `lastSync`, `added`, `merged`, `uncertainMoods`, and `rev.<tab id>` for replaced links |
| `_pool` | `id`, `title`, `author`, `goodreadsUrl`, `genre`, `mood`, `note`, `listers` (JSON list of names), `status` (`active`, `picked`, `removed`), `pickedAt` |
| `_responses` | `member`, `upFor`, `notNow`, `marks`, `read` (JSON), `updatedAt`. One row per member |

`name` is the club's name. No part of the app writes it: type it into `_config` by hand, or the app shows "Book club".

Row 1 of each is a header. A member tab has the columns `Title`, `Author`, `Goodreads link`,
`Genre`, `Notes`, with books from row 2 down; only Title is required.

## Sync

"Request sync" in the app (Mine, the empty Pool, and Organiser) runs the sync in the server
function. Any member link and the organiser link can request one; the club link cannot. At most
one sync runs per minute.

A sync reads the first `poolCap` books of every member tab and rewrites `_pool` and four keys of
`_config` (`lastSync`, `added`, `merged`, `uncertainMoods`). It never touches `_responses`.

- **Same book, several members:** rows merge into one book with several listers when they share a
  Goodreads book number, or the same title and author ignoring case, accents, punctuation and a
  leading "The". A title with a subtitle ("Dune: Book One") joins the plain title ("Dune") by the
  same author.
- **Books already in the pool** keep their row, id, title, genre, mood, status and picked date.
  Their listers and note are refreshed from the tabs.
- **New books** get the id `gr<number>` from the Goodreads link, or `t-<title>-<author>` without
  one. Genre comes from the member's Genre column when it names one of the app's genres (common
  short forms such as "Sci-fi" are recognised). Claude sets the mood, and the genre when the member
  typed none; books whose mood Claude is unsure of are counted in `uncertainMoods`. Correct a
  genre or mood by hand in `_pool`; later syncs keep it.
- **Without Claude** (no `ANTHROPIC_API_KEY`, or the request fails) the sync still completes: an
  untyped genre becomes "Other", the mood is the genre's usual mood, and every new book is counted
  in `uncertainMoods`.
- **Books nobody lists any more** get the status `removed`. Their row and id stay, so answers
  return if the book is listed again.

The request to Claude carries only the title, author and typed genre of books new to the pool, at
most 60 per sync, and asks for a structured output: one genre from the app's list, one of the four
moods, and whether the mood is confident. Its packages (`@anthropic-ai/sdk`, `zod`) are listed in
`landing/package.json` as well, because Netlify bundles the function from the `landing` folder.

The app also writes `_responses`, the `status` and `pickedAt` columns of `_pool`, and `poolCap`.

Anyone who can edit the sheet can edit these tabs by hand. Share the sheet accordingly.

## Set up

1. **Google service account.** Follow [Google Cloud setup](#google-cloud-setup) below. It produces
   a key file with the `client_email` and `private_key` used in step 4.
2. **Share the sheet** with the service account's email address as an Editor (the last step of the
   section below).
3. **Netlify site.** The app deploys with the artifactory-apps site, which builds from the
   repository's root `netlify.toml`. `landing/src/artifacts.json` lists this folder; the site build
   copies the page to `/swipe-tbr/` and the server function from `netlify/functions/` into the
   site's functions, where it answers at `/swipe-tbr/api`.
4. **Environment variables** on the artifactory-apps site (scope: Functions):

   | Name | Value |
   |---|---|
   | `TBR_SHEET_ID` | The sheet's ID, the long part of its address between `/d/` and `/edit` |
   | `TBR_SECRET` | A long random string, for example from `openssl rand -base64 32` |
   | `GOOGLE_CLIENT_EMAIL` | `client_email` from the key file |
   | `GOOGLE_PRIVATE_KEY` | `private_key` from the key file, including the BEGIN and END lines |
   | `ANTHROPIC_API_KEY` | Optional. A Claude API key from <https://platform.claude.com>; lets the sync ask Claude for the genre and mood of new books |
   | `TBR_MODEL` | Optional. The Claude model the sync uses; `claude-opus-5-5` when unset |

   Redeploy after setting them.
5. **Get your links.** With the same two values in your shell:

   ```
   TBR_SHEET_ID=... TBR_SECRET=... npm run links -- https://your-site.netlify.app/swipe-tbr
   ```

   Open the organiser link, then Organiser, Members to copy each member's link.

## Google Cloud setup

The server function reads and writes the sheet as a Google service account: a robot account with
its own email address and a private key. It sees only the sheets shared with that address. The
steps need a Google account that can create Cloud projects; the Sheets API has no charge and the
project needs no billing account.

1. **Create a project.** Open <https://console.cloud.google.com/projectcreate>, name the project
   (for example `swipe-tbr`) and select Create. Select the new project in the project picker at the
   top of the console before the next steps.
2. **Enable the Google Sheets API.** Open APIs & Services, Library, search for "Google Sheets API",
   open it and select Enable. Direct address:
   <https://console.cloud.google.com/apis/library/sheets.googleapis.com>.
3. **Create the service account.** Open IAM & Admin, Service Accounts
   (<https://console.cloud.google.com/iam-admin/serviceaccounts>) and select Create service
   account. Give it a name (for example `swipe-tbr-sheets`) and select Create and continue. Skip
   the two optional steps (project roles and user access) and select Done: the account needs no
   role in the project, because its access comes from sharing the sheet.
4. **Create a key.** In the list of service accounts, open the new account, then Keys, Add key,
   Create new key, JSON, Create. The browser downloads a `.json` file. Google keeps no copy of it;
   a lost key is replaced by creating a new one.

   If the console refuses with a message about the organisation policy
   `iam.disableServiceAccountKeyCreation`, the Google account belongs to a Workspace or Cloud
   organisation that blocks key files. Either an organisation administrator lifts that policy for
   the project, or the project is created under a personal Google account instead.
5. **Copy two values from the key file** into the Netlify environment variables (step 4 of Set up):

   | Key file field | Netlify variable | How to paste it |
   |---|---|---|
   | `client_email` | `GOOGLE_CLIENT_EMAIL` | The address, ending in `.iam.gserviceaccount.com` |
   | `private_key` | `GOOGLE_PRIVATE_KEY` | Everything between the quotation marks, from `-----BEGIN PRIVATE KEY-----` to `-----END PRIVATE KEY-----\n`, without the quotation marks. The `\n` sequences can stay as they are; the function turns them into line breaks |

   The function requests the scope `https://www.googleapis.com/auth/spreadsheets` and nothing else.
6. **Share the sheet.** In the Google Sheet select Share, paste the `client_email` address, set the
   role to Editor, untick "Notify people" and select Share. Editor is required because the app
   writes answers and pool status.

Keep the key file out of the repository and out of chat messages. Once the two values are in
Netlify, the file can be deleted. To withdraw the app's access, remove the service account from the
sheet's sharing list, or delete the key under Keys in the console.

### If it does not work

The function's log in Netlify (Logs, Functions, `swipe-tbr-api`) shows the `google auth` and `sheets`
errors; `not_configured` is in the response to `/swipe-tbr/api?do=state`.

| Message | Cause |
|---|---|
| `not_configured` with a variable name | That environment variable is missing, or the site was not redeployed after it was set |
| `google auth 400` or `google auth 401` | `GOOGLE_CLIENT_EMAIL` and `GOOGLE_PRIVATE_KEY` are not from the same key file, the key was deleted, or the private key was pasted incompletely |
| `sheets 403` | The sheet is not shared with the service account, or the Google Sheets API is not enabled in the project |
| `sheets 404` | `TBR_SHEET_ID` is not the ID of the sheet |

## Check it without Google

```
npm ci
npm test                                 # the server function against an in-memory sheet
npm run build && node test/preview.mjs   # the app and the function on localhost, sample of two books
```

## Limits

- Other people's answers arrive by polling every 20 seconds while the page is in view, not instantly.
- Two devices on one member link saving within the same moment: the later save replaces the earlier one.
- The Sheets API allows a limited number of requests per minute. A club of a few dozen people is far
  inside it; this is not built for hundreds of simultaneous users.
