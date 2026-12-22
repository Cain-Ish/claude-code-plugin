---
name: shop
description: Prices, discounts and limits in the shop. Read before changing the cart, an order or a price.
---
# Shop

### amounts of money
> Amounts are integer cents everywhere until they are displayed. No euro amounts in calculations or in stored data.

- id: money-integer-cents
- source: the lead developer, 2026-08-03
- when: ["calculating or storing a price"]
- verified: 2026-08-03 stated by the lead developer

### discounts
> Discounts never stack. When a customer qualifies for more than one, the larger one applies.

- id: discounts-never-stack
- source: the product manager, 2026-09-02
- when: ["adding or changing a discount"]
- verified: 2026-09-02 stated by the product manager

### items per customer
> During the launch month a customer can buy at most 5 of an item.

- id: launch-item-limit
- source: the product manager, 2026-10-01
- when: ["changing the cart"]
- review: 2026-11-01
- status: expired 2026-11-02: the launch month is over, nothing still holds
- verified: 2026-10-01 stated by the product manager
