---
name: data
description: Cart and price data. Read it when changing cart or price logic.
---
# Data

### Prices
> prices are integers in cents

- id: prices-in-cents
- source: the lead developer, 2026-11-12
- when: ["prices"]
- verified: 2026-11-12 stated by the lead developer

### Cart size
> a cart holds at most 50 lines

- id: cart-max-lines
- source: the product owner, 2026-11-12
- when: ["cart"]
- verified: 2026-11-12 stated by the product owner

### Currency
> the shop sells in USD only

- id: usd-only
- source: the product owner, 2026-11-12
- when: ["prices"]
- verified: 2026-11-12 stated by the product owner
