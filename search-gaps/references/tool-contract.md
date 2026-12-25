# search-gaps: server contract

One request per run, from `scripts/server.js`. The script makes no other call.

```
PUT /api/skill/wiki/gaps-page
Authorization: Bearer <OPENCLAW_GATEWAY_TOKEN>
Content-Type: application/json

{"days": 30, "tools": ["search_transcripts", "wiki_search"]}
```

- The user comes from the token. The body has rules and nothing else; the server
  refuses any other field with 422.
- `list_tasks` is left out on purpose: a failed task search is a wrong name, not
  something missing from memory.
- javis-server picks the searches, groups the repeats, and writes or removes the
  page. A run that is repeated gives the same page.

## Reply

Counts and what was done, never the words. The script reads these fields and
drops everything else:

| field | value |
|---|---|
| `status` | what was done: `written`, `removed` or `none`. The script prints it as `action`, and anything else as `unknown`; its own `status` is `ok` or `error` |
| `searches` | integer, the failed searches in the window |
| `items` | integer, the different searches among them |
| `listed` | integer, the lines on the page (the server lists 100 at most) |

## Failures

The code comes from the HTTP status only. The server's error text is never
printed, and neither is the message of a failed connection.

| answer | code |
|---|---|
| 401, 403 | `unauthorized` |
| 404, 405 | `endpoint_missing` |
| 413, 422 | `invalid_request` |
| 5xx | `internal_error` |
| any other status that is not a success | `http_error` |
| no connection, a redirect, or no full answer in 30 seconds | `network_error` |
| a success that is not a JSON object | `unparseable_response` |

There is no retry. The next daily run is the retry.
