# fylde-mini API

A small TypeScript e-commerce API built with Hono. It provides products, order creation, payment webhooks, UK VAT-inclusive pricing, referral credits, 25-day single-pen price locks, and pharmacy dispatch-date calculation.

## Technology

- Node.js
- TypeScript
- Hono
- Zod
- Vitest
- pnpm

## Getting started

### Prerequisites

- Node.js 18 or newer
- pnpm

Install pnpm if needed:

```bash
npm install -g pnpm
```

### Installation

```bash
pnpm install
```

### Run the API

```bash
pnpm dev
```

The API is available at `http://localhost:3002`. Swagger UI is available at `http://localhost:3002/docs`, with the OpenAPI document at `http://localhost:3002/openapi.json`.

### Run with Docker Compose

Build the image and start the API:

```bash
docker compose up --build
```

The API is available at `http://localhost:3002`. Stop the container with `Ctrl+C`, or run `docker compose down` in another terminal.

## Available commands

```bash
pnpm dev          # Start the API with file watching
pnpm test         # Run the Vitest test suite
pnpm check-types  # Run the TypeScript compiler without emitting files
```

## API overview

All monetary values are strings with two decimal places. The test database is in memory and resets before each test or when the process restarts.

### List products

```http
GET /products
```

### Create an order

Requires the `x-user-id` header.

```http
POST /orders
x-user-id: u_alice
Content-Type: application/json

{
  "lines": [
    {
      "productId": 1,
      "quantity": 1
    }
  ]
}
```

Available mock users:

| User ID | Name |
| --- | --- |
| `u_alice` | Alice |
| `u_bob` | Bob |

Bob is referred by Alice, so Alice receives a GBP 5 credit when Bob's first order is paid.

### Get an order

Requires the `x-user-id` header.

```http
GET /orders/:id
x-user-id: u_alice
```

### Payment webhook

Requires the mock shared secret `test-secret`.

```http
POST /webhooks/payment
x-webhook-secret: test-secret
Content-Type: application/json

{
  "orderId": 1,
  "paymentId": "pay-123",
  "status": "paid"
}
```

Duplicate paid webhooks are handled idempotently.

## Business rules

- `4.99` GBP is added as the delivery fee.
- Listed prices include VAT.
- Products with a `0%` VAT rate include no VAT in the displayed subtotal breakdown.
- Products with a `20%` VAT rate show the VAT contained in the inclusive price.
- A customer's single-pen orders keep the lock price for 25 days after the latest dispatched single pen.
- A referral credit is awarded only when the referred user's first order is paid.
- Dispatches are Monday to Friday, excluding closure dates.
- Orders approved before midday UK time dispatch on the same eligible date; approvals at or after midday use the next eligible date.
- UK dispatch calculations account for Europe/London GMT and BST offsets.

## Testing

Run the complete test suite:

```bash
pnpm test
```

Tests cover the API, inclusive VAT and totals, price locks, referral rewards, webhook replay protection, and UK dispatch dates.
