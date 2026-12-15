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
`BM_SECRET`, the sheet ID and the tab's internal ID. No codes are stored anywhere.

- Renaming a tab keeps its link. Run a sync afterwards, because the pool and the answers are stored by name.
- "Replace" in the Organiser screen gives one member a new link and turns the old one off.
- Changing `BM_SECRET` turns off every link at once, the organiser's included.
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

1. **Google service account.** In Google Cloud Console: create a project, enable the Google Sheets
   API, create a service account, and add a JSON key. Note `client_email` and `private_key` from the
   key file.
2. **Share the sheet** with the service account's email address as an Editor.
3. **Netlify site.** The app deploys with the artifactory-apps site, which builds from the
   repository's root `netlify.toml`. `landing/src/artifacts.json` lists this folder; the site build
   copies the page to `/swipe-tbr/` and the server function from `netlify/functions/` into the
   site's functions, where it answers at `/swipe-tbr/api`.
4. **Environment variables** on the artifactory-apps site (scope: Functions):

   | Name | Value |
   |---|---|
   | `BM_SHEET_ID` | The sheet's ID, the long part of its address between `/d/` and `/edit` |
   | `BM_SECRET` | A long random string, for example from `openssl rand -base64 32` |
   | `GOOGLE_CLIENT_EMAIL` | `client_email` from the key file |
   | `GOOGLE_PRIVATE_KEY` | `private_key` from the key file, including the BEGIN and END lines |

   Redeploy after setting them.
5. **Get your links.** With the same two values in your shell:

   ```
   BM_SHEET_ID=... BM_SECRET=... npm run links -- https://your-site.netlify.app/swipe-tbr
   ```

   Open the organiser link, then Organiser, Members to copy each member's link.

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
