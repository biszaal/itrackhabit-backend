# Stripe Backend Integration for iTrackHabit

This document outlines the backend API endpoints needed for Stripe payment processing.

## Environment Variables

```env
STRIPE_SECRET_KEY=sk_test_YOUR_SECRET_KEY_HERE
STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_PUBLISHABLE_KEY_HERE  
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

## API Endpoints

### 1. Create Payment Intent
```
POST /api/payments/create-intent
```

**Body:**
```json
{
  "planId": "premium_monthly",
  "userId": "user_123",
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "id": "pi_3OzQGYJ8qdRQM04J0123456789",
  "client_secret": "pi_3OzQGYJ8qdRQM04J0123456789_secret_abc123",
  "status": "requires_payment_method",
  "amount": 399,
  "currency": "gbp"
}
```

### 2. Subscribe to Premium
```
POST /api/payments/subscribe
```

**Body:**
```json
{
  "planId": "premium_monthly",
  "paymentMethodId": "pm_1234567890",
  "userId": "user_123",
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "subscriptionId": "sub_1234567890",
  "paymentIntentId": "pi_1234567890",
  "status": "active"
}
```

### 3. Start Free Trial
```
POST /api/payments/start-trial
```

**Body:**
```json
{
  "userId": "user_123",
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "trialEnd": "2024-12-15T00:00:00.000Z",
  "status": "trial"
}
```

### 4. Cancel Subscription
```
POST /api/payments/cancel-subscription
```

**Body:**
```json
{
  "userId": "user_123"
}
```

**Response:**
```json
{
  "success": true,
  "canceledAt": "2024-12-08T00:00:00.000Z",
  "status": "canceled"
}
```

### 5. Get Subscription Status
```
GET /api/payments/subscription-status
Headers: Authorization: Bearer <token>
```

**Response:**
```json
{
  "status": "active",
  "planId": "premium_monthly",
  "currentPeriodEnd": "2024-12-31T00:00:00.000Z",
  "trialEnd": null
}
```

### 6. Get Pricing
```
GET /api/payments/pricing
```

**Response:**
```json
{
  "monthly": {
    "price": 3.99,
    "currency": "GBP",
    "priceId": "price_1OzQGYJ8qdRQM04J01234567"
  },
  "yearly": {
    "price": 29.99,
    "currency": "GBP",
    "priceId": "price_1OzQGYJ8qdRQM04J01234568"
  }
}
```

### 7. Restore Purchases
```
POST /api/payments/restore-purchases
```

**Body:**
```json
{
  "userId": "user_123",
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "restored": true,
  "status": "active",
  "planId": "premium_yearly"
}
```

### 8. Test Purchase (Development Only)
```
POST /api/payments/test-purchase
```

**Body:**
```json
{
  "planId": "premium_monthly",
  "userId": "user_123",
  "testCard": "4242424242424242"
}
```

**Response:**
```json
{
  "success": true,
  "subscriptionId": "test_sub_1234567890",
  "paymentIntentId": "test_pi_1234567890"
}
```

## Backend Implementation Example (Node.js/Express)

```javascript
const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const app = express();

// Middleware
app.use(express.json());

// Create Payment Intent
app.post('/api/payments/create-intent', async (req, res) => {
  try {
    const { planId, userId, email } = req.body;
    
    // Get plan details
    const planPrices = {
      'premium_monthly': 399, // £3.99 in pence
      'premium_yearly': 2999,  // £29.99 in pence
    };
    
    const paymentIntent = await stripe.paymentIntents.create({
      amount: planPrices[planId],
      currency: 'gbp',
      customer_email: email,
      metadata: {
        userId,
        planId,
      },
    });
    
    res.json({
      id: paymentIntent.id,
      client_secret: paymentIntent.client_secret,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Subscribe to Premium
app.post('/api/payments/subscribe', async (req, res) => {
  try {
    const { planId, paymentMethodId, userId, email } = req.body;
    
    // Create or get customer
    const customers = await stripe.customers.list({
      email: email,
      limit: 1,
    });
    
    let customer;
    if (customers.data.length > 0) {
      customer = customers.data[0];
    } else {
      customer = await stripe.customers.create({
        email: email,
        metadata: { userId },
      });
    }
    
    // Attach payment method to customer
    await stripe.paymentMethods.attach(paymentMethodId, {
      customer: customer.id,
    });
    
    // Set as default payment method
    await stripe.customers.update(customer.id, {
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });
    
    // Create subscription
    const subscription = await stripe.subscriptions.create({
      customer: customer.id,
      items: [{ price: getPriceId(planId) }],
      payment_settings: {
        payment_method_types: ['card'],
        save_default_payment_method: 'on_subscription',
      },
      expand: ['latest_invoice.payment_intent'],
    });
    
    // Update user in database
    await updateUserSubscription(userId, {
      status: 'premium',
      subscriptionId: subscription.id,
      planId: planId,
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    });
    
    res.json({
      success: true,
      subscriptionId: subscription.id,
      status: subscription.status,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Start Free Trial
app.post('/api/payments/start-trial', async (req, res) => {
  try {
    const { userId, email } = req.body;
    
    // Create customer for future billing
    const customer = await stripe.customers.create({
      email: email,
      metadata: { userId },
    });
    
    // Update user in database
    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + 7); // 7-day trial
    
    await updateUserSubscription(userId, {
      status: 'trial',
      trialStartDate: new Date(),
      trialEndDate: trialEnd,
      stripeCustomerId: customer.id,
    });
    
    res.json({
      success: true,
      trialEnd: trialEnd.toISOString(),
      status: 'trial',
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Webhook handler
app.post('/api/payments/webhook', express.raw({type: 'application/json'}), (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.log('Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  
  // Handle the event
  switch (event.type) {
    case 'invoice.payment_succeeded':
      handleSuccessfulPayment(event.data.object);
      break;
    case 'customer.subscription.deleted':
      handleSubscriptionCanceled(event.data.object);
      break;
    case 'customer.subscription.updated':
      handleSubscriptionUpdated(event.data.object);
      break;
    default:
      console.log(`Unhandled event type ${event.type}`);
  }
  
  res.json({received: true});
});

// Helper functions
function getPriceId(planId) {
  const priceIds = {
    'premium_monthly': 'price_1OzQGYJ8qdRQM04J01234567',
    'premium_yearly': 'price_1OzQGYJ8qdRQM04J01234568',
  };
  return priceIds[planId];
}

async function updateUserSubscription(userId, subscriptionData) {
  // Update user in your database
  // This would integrate with your user management system
  console.log('Updating user subscription:', userId, subscriptionData);
}

async function handleSuccessfulPayment(invoice) {
  // Handle successful payment
  const customerId = invoice.customer;
  const subscriptionId = invoice.subscription;
  
  // Update user status to premium
  console.log('Payment succeeded for subscription:', subscriptionId);
}

async function handleSubscriptionCanceled(subscription) {
  // Handle subscription cancellation
  const customerId = subscription.customer;
  
  // Update user status to free
  console.log('Subscription canceled:', subscription.id);
}

async function handleSubscriptionUpdated(subscription) {
  // Handle subscription updates
  console.log('Subscription updated:', subscription.id);
}

app.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

## Stripe Products and Prices Setup

Create these products and prices in your Stripe dashboard:

### Premium Monthly
- Product Name: "iTrackHabit Premium Monthly"
- Price: £3.99 GBP
- Billing: Monthly
- Price ID: `price_1OzQGYJ8qdRQM04J01234567`

### Premium Yearly
- Product Name: "iTrackHabit Premium Yearly"
- Price: £29.99 GBP
- Billing: Yearly
- Price ID: `price_1OzQGYJ8qdRQM04J01234568`

## Database Schema Updates

Add these fields to your users table:

```sql
ALTER TABLE users ADD COLUMN subscription_status VARCHAR(50) DEFAULT 'free';
ALTER TABLE users ADD COLUMN stripe_customer_id VARCHAR(255);
ALTER TABLE users ADD COLUMN subscription_id VARCHAR(255);
ALTER TABLE users ADD COLUMN plan_id VARCHAR(100);
ALTER TABLE users ADD COLUMN current_period_end TIMESTAMP;
ALTER TABLE users ADD COLUMN trial_start_date TIMESTAMP;
ALTER TABLE users ADD COLUMN trial_end_date TIMESTAMP;
ALTER TABLE users ADD COLUMN has_used_trial BOOLEAN DEFAULT FALSE;
```

## Security Considerations

1. **API Keys**: Never expose secret keys on the frontend
2. **Webhooks**: Verify webhook signatures
3. **Authentication**: Protect all endpoints with proper authentication
4. **HTTPS**: Use HTTPS in production
5. **Input Validation**: Validate all input data
6. **Rate Limiting**: Implement rate limiting on payment endpoints

## Testing

Use Stripe's test cards:
- Success: `4242424242424242`
- Decline: `4000000000000002`
- Requires Authentication: `4000002500003155`

## Production Deployment

1. Replace test keys with live keys
2. Set up webhook endpoints in Stripe dashboard
3. Implement proper error handling and logging
4. Set up monitoring and alerts
5. Configure CORS properly
6. Implement request validation and sanitization