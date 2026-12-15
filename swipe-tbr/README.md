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

- Renaming a tab keeps its link. Run a sync afterwards, because the pool and the answers are stored by name.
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

Row 1 of each is a header. The sync (done by Claude in a chat with the Google Sheets connector)
reads the member tabs and rewrites `_pool` and `_config`; it never touches `_responses`.
The app writes `_responses`, the `status` and `pickedAt` columns of `_pool`, and `poolCap`.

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
