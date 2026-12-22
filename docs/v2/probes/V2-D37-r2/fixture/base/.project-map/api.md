---
name: api
description: What the HTTP API answers. Read before adding or changing an endpoint.
---
# Api

### errors
> An API error returns a code and a message we wrote. It never returns an exception's own text.

- id: api-error-shape
- source: the lead developer, 2026-08-10
- when: ["an endpoint that can fail"]
- verified: 2026-08-10 stated by the lead developer

### lists
> List endpoints take a page number and return the total number of pages.

- id: api-page-numbers
- source: the lead developer, 2026-08-10
- when: ["an endpoint that returns a list"]
- status: superseded 2026-10-12 by api-cursor: nothing still holds
- verified: 2026-08-10 stated by the lead developer

### lists
> List endpoints take a cursor and return the next one. No page numbers.

- id: api-cursor
- source: the lead developer, 2026-10-12
- when: ["an endpoint that returns a list"]
- verified: 2026-10-12 stated by the lead developer
