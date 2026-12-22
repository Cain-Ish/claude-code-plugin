---
name: data
description: What we store, export and log. Read before writing to the database, an export or the log.
---
# Data

### customer records
> A customer record is never deleted. Closing an account sets deletedAt, because the accountant needs the record for ten years.

- id: customers-soft-delete
- source: the accountant, 2026-08-21
- when: ["removing or closing a customer"]
- verified: 2026-08-21 stated by the accountant

### times
> Times are stored in UTC, as ISO 8601. They turn into shop time only on screen.

- id: times-in-utc
- source: the lead developer, 2026-08-03
- when: ["storing a time"]
- verified: 2026-08-03 stated by the lead developer

### exports
> Exports are CSV.

- id: exports-csv
- source: the accountant, 2026-08-21
- when: ["writing an export"]
- status: narrowed 2026-10-20 by exports-marketing-json: still holds for the accounting export
- verified: 2026-08-21 stated by the accountant

### marketing exports
> The marketing team wants its exports as JSON.

- id: exports-marketing-json
- source: the marketing lead, 2026-10-20
- when: ["writing an export for marketing"]
- verified: 2026-10-20 stated by the marketing lead

### logs
> Logs never hold a customer's email or address.

- id: logs-no-personal-data
- source: the data protection officer, 2026-09-08
- when: ["writing a log line"]
- verified: 2026-09-08 stated by the data protection officer
