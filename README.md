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
- **PayPal Checkout**: Integrated PayPal checkout flow with order creation, capture, and order details
- **Responsive Design**: Mobile-friendly layout that adapts to different screen sizes
- **Unit Tests**: Comprehensive test coverage for both backend and frontend

## Prerequisites

- Node.js (v18 or higher)
- npm (v9 or higher)
- PayPal Developer Account (for PayPal integration)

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

## PayPal Configuration

To enable PayPal checkout functionality, you need to set up PayPal credentials:

1. Create a `.env` file in the `backend` directory
2. Add your PayPal credentials:
```env
PAYPAL_CLIENT_ID=your_paypal_client_id
PAYPAL_CLIENT_SECRET=your_paypal_client_secret
NODE_ENV=development
```

For testing, use PayPal Sandbox credentials from [PayPal Developer Dashboard](https://developer.paypal.com/).

**Note**: The application uses `Environment.Sandbox` by default when `NODE_ENV` is not set to `production`.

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
- **Items Service**: Business logic for item operations
- **Items Controller**: REST API endpoints (`GET /items`, `GET /items/:id`)
- **PayPal Module**: Handles PayPal checkout integration
- **PayPal Service**: Business logic for PayPal operations (create order, capture order, get order details)
- **PayPal Controller**: REST API endpoints (`POST /paypal/orders`, `POST /paypal/orders/:orderId/capture`, `GET /paypal/orders/:orderId`)
- **DTOs**: Data transfer objects for type safety

### Frontend (Angular)
- **Carousel Component**: Displays items in a scrollable carousel
- **Item Details Component**: Shows selected item details with image and Buy Now button (triggers PayPal checkout)
- **Item Service**: Handles HTTP requests to the backend API
- **PayPal Service**: Handles PayPal checkout API calls
- **Models**: TypeScript interfaces for type safety

## PayPal Checkout Flow

The checkout flow consists of three steps:

1. **Create Order**: When the user clicks "Buy Now", the frontend calls the backend to create a PayPal order with item details and return/cancel URLs
2. **Capture Order**: After the user approves the payment on PayPal, they are redirected back with a token. The app automatically captures the payment
3. **Get Order Details**: After capturing, the app retrieves the full order details for confirmation

The user is redirected to PayPal for payment approval, then automatically returned to the application where the payment is processed.

## Code Quality

- TypeScript for type safety
- Modular architecture with separation of concerns
- Comprehensive unit tests
- Clean, maintainable code structure
- Responsive CSS with modern design

