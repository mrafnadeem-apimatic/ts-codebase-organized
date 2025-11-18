# Backend (NestJS)

## Installation

```bash
npm install
```

## Environment Variables

Create a `.env` file (or export variables) with at least:

```
PAYPAL_CLIENT_ID=your-sandbox-client-id
PAYPAL_CLIENT_SECRET=your-sandbox-client-secret
PAYPAL_ENVIRONMENT=SANDBOX   # or LIVE
PAYPAL_FRONTEND_BASE_URL=http://localhost:4200/
```

Optional overrides:

- `PAYPAL_BRAND_NAME`
- `PAYPAL_RETURN_URL`
- `PAYPAL_CANCEL_URL`

## Running the app

```bash
# development
npm run start:dev

# production mode
npm run start:prod
```

## Test

```bash
# unit tests
npm run test

# test coverage
npm run test:cov
```

## PayPal Checkout API surface

| Endpoint | Description |
| --- | --- |
| `POST /checkout/orders` | Creates a PayPal order for a given catalog item ID |
| `POST /checkout/orders/:orderId/capture` | Captures an approved PayPal order |
| `GET /checkout/orders/:orderId` | Retrieves PayPal order details |

All endpoints require valid PayPal credentials configured via environment variables.

