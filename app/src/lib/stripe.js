import Stripe from 'stripe';

const stripeKey = process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder_missing_env';

export const stripe = new Stripe(stripeKey);
