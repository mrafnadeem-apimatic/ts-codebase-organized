# Carousel App

A full-stack TypeScript application built with NestJS (backend) and Angular (frontend) featuring an interactive carousel and item details view.

## Project Structure

```
.
├── backend/          # NestJS backend API
├── frontend/         # Angular frontend application
└── package.json      # Root package.json with convenience scripts
```

## Features

- **Carousel Component**: Interactive carousel displaying items in the top 30% of the page
- **Item Details**: Detailed view showing item information in the bottom 70% when an item is selected
- **PayPal Checkout**: Server-driven PayPal order creation, capture, and retrieval flow triggered by the Buy Now button
- **Responsive Design**: Mobile-friendly layout that adapts to different screen sizes
- **Unit Tests**: Comprehensive test coverage for both backend and frontend

## Prerequisites

- Node.js (v18 or higher)
- npm (v9 or higher)

## Installation

1. Install all dependencies:
```bash
npm run install:all
```

Or install separately:
```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

## Running the Application

### Start Backend (Terminal 1)
```bash
npm run start:backend
```
The backend will run on `http://localhost:3000`

### Start Frontend (Terminal 2)
```bash
npm run start:frontend
```
The frontend will run on `http://localhost:4200`

Open your browser and navigate to `http://localhost:4200`

## Testing

### Backend Tests
```bash
npm run test:backend
```

### Frontend Tests
```bash
npm run test:frontend
```

## Architecture

### Backend (NestJS)
- **Items Module**: Handles item-related API endpoints
- **Checkout Module**: Wraps PayPal Server SDK order APIs (create, capture, fetch)
- **DTOs/Services**: Data transfer objects and providers for type safety and encapsulation

### Frontend (Angular)
- **Carousel Component**: Displays items in a scrollable carousel
- **Item Details Component**: Shows selected item details and coordinates PayPal checkout
- **Services**: Separate data services for catalog data and checkout interactions
- **Models**: TypeScript interfaces for type safety

## PayPal Setup

1. Create (or reuse) a PayPal REST app in the [PayPal Developer Dashboard](https://developer.paypal.com/).
2. Copy your Sandbox (or Live) `client_id` and `client_secret`.
3. Create a `backend/.env` file based on `backend/.env.example`:
   ```
   PAYPAL_CLIENT_ID=your-sandbox-client-id
   PAYPAL_CLIENT_SECRET=your-sandbox-secret
   PAYPAL_ENVIRONMENT=SANDBOX
   PAYPAL_FRONTEND_BASE_URL=http://localhost:4200/
   ```
   Optional overrides:
   - `PAYPAL_BRAND_NAME`
   - `PAYPAL_RETURN_URL` / `PAYPAL_CANCEL_URL` (defaults point back to the Angular app with status query params)
4. Restart the NestJS server so the environment variables are picked up.

The Angular `Buy Now` button now:
- Calls `POST /checkout/orders` to create the PayPal order.
- Redirects the shopper to the PayPal approval link.
- After PayPal redirects back, automatically captures the order (`POST /checkout/orders/:orderId/capture`) and loads the final order details (`GET /checkout/orders/:orderId`) for display.

## Code Quality

- TypeScript for type safety
- Modular architecture with separation of concerns
- Comprehensive unit tests
- Clean, maintainable code structure
- Responsive CSS with modern design

