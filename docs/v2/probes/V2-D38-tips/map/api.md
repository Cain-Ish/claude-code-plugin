---
name: api
description: Calls to the shop backend. Read it when adding or changing a request.
---
# API

### Timeouts
> every request sets a 10-second timeout

- id: request-timeout
- source: the lead developer, 2026-11-18
- when: ["requests"]
- verified: 2026-11-18 stated by the lead developer

### Errors
> API errors are shown as a toast, never as an alert

- id: api-errors-toast
- source: the product owner, 2026-11-18
- when: ["error handling"]
- verified: 2026-11-18 stated by the product owner

### Retries
> GET requests retry twice; writes never retry

- id: request-retries
- source: the lead developer, 2026-11-18
- when: ["requests"]
- verified: 2026-11-18 stated by the lead developer
