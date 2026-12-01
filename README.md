# VOIDD Hub

Public Pages portal + machine-readable catalog.

Live (after Pages is on): https://kawhooped.github.io/voidd-hub/

- `api/feed.json` — any AI can GET this. No key.
- `apps/` — drop `apps/name/index.html` then add a row to the feed.
- Shop stays at https://kawhooped.github.io/voidd-sales/
- Private shelf stays at Kawhooped/voidd-shelf

Branch: **dd-main**

## VOID Network Control Center

Run `python3 -m http.server 8000` in the repository root and open
`http://localhost:8000/apps/command-center/`. The page also runs on GitHub
Pages without a build step or backend. It reads every entry in
[`api/feed.json`](api/feed.json) and supports search and filtering by
catalog type and URL check status.

### Verification limits

**Check URL** makes a browser GET to the exact registered URL, follows
redirects, and shows the final HTTP status when the browser can read it.
**Reachable** means the final response was HTTP 2xx. **Failed** means the
browser read a non-2xx response. **Unknown** means there is no usable URL
or the browser could not read the response, for example due to CORS,
mixed content restrictions, a network error, or the eight-second timeout.
Cross-origin checks, including checks from localhost, require the response
to allow the page's origin. A blocked response leaves availability unknown.

Each completed attempt displays its UTC timestamp and a redirected URL
when available. Results reflect one browser at one point in time and reset
on reload. A successful HTTP response does not verify page content,
deployment identity, or individual app features. Descriptions and capabilities
come from the catalog. Hub source paths derived from deployment URLs are
labeled as inferred.

### Add a project or update the task board

Choose a [Foundry starter](templates/README.md) and follow its checklist.
For a hub app, place the entry page at `apps/<slug>/index.html`. Add a
record to [`api/feed.json`](api/feed.json) with a unique `id`, `title`,
`type`, `tags`, public `url`, and `description`. Optional `sourcePath`
is relative to this repository and `capabilities` is an array of strings.

Edit [`api/tasks.json`](api/tasks.json) in Git or use **Propose a task update
on GitHub** from the board. Keep `version` at 1 for this format. Each task
has a unique `id`, a `title`, a `status` of `todo`, `in-progress`, or
`done`, and an optional `projectId` from the catalog. Commit or merge the JSON
change to publish it with the site.
