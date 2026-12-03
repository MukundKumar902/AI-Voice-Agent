import crypto from 'node:crypto';
import { Router, type Request } from 'express';
import Razorpay from 'razorpay';
import { capabilities, env } from '../config/env.js';
import { serializeUser } from '../lib/serializers.js';
import { db } from '../lib/store.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

export const billingRouter = Router();

// 1. Create Razorpay Order (or Demo Order if Razorpay keys not provided yet)
billingRouter.post('/create-order', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const billingCycle = req.body?.billingCycle === 'monthly' ? 'monthly' : 'yearly';
    const amountInr = billingCycle === 'yearly' ? 299 : 399;
    const amountPaise = amountInr * 100;

    if (capabilities.razorpay) {
      try {
        const rzp = new Razorpay({
          key_id: env.razorpayKeyId,
          key_secret: env.razorpayKeySecret,
        });
        const order = await rzp.orders.create({
          amount: amountPaise,
          currency: 'INR',
          receipt: `voiceai_${Date.now()}`,
          notes: { userId: req.auth!.userId, billingCycle, plan: 'pro' },
        });

        await db.createOrder({
          user_id: req.auth!.userId,
          provider: 'razorpay',
          order_id: order.id,
          plan: 'pro',
          billing_cycle: billingCycle,
          amount_inr: amountInr,
          status: 'created',
        });

        res.json({
          mode: 'live',
          keyId: env.razorpayKeyId,
          orderId: order.id,
          amountPaise,
          amountInr,
          currency: 'INR',
          billingCycle,
        });
        return;
      } catch (rzpErr: any) {
        console.warn(
          'Razorpay live order creation failed, falling back to demo checkout:',
          rzpErr?.error?.description || rzpErr?.message || rzpErr
        );
      }
    }

    // Demo Checkout fallback when RAZORPAY_KEY_ID/SECRET are empty
    const demoOrderId = `order_demo_${Date.now()}`;
    await db.createOrder({
      user_id: req.auth!.userId,
      provider: 'razorpay_demo',
      order_id: demoOrderId,
      plan: 'pro',
      billing_cycle: billingCycle,
      amount_inr: amountInr,
      status: 'created',
    });

    res.json({
      mode: 'demo',
      orderId: demoOrderId,
      amountPaise,
      amountInr,
      currency: 'INR',
      billingCycle,
    });
  } catch (err: any) {
    const msg = err?.error?.description || err?.message || JSON.stringify(err);
    res.status(500).json({ error: msg });
  }
});

// 2. Verify Payment Signature & Unlock Pro Plan
billingRouter.post('/verify', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const { orderId, paymentId, signature } = req.body ?? {};
    if (!orderId) {
      res.status(400).json({ error: 'orderId is required.' });
      return;
    }

    if (capabilities.razorpay && signature) {
      const expected = crypto
        .createHmac('sha256', env.razorpayKeySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      if (expected !== signature) {
        res.status(400).json({ error: 'Invalid Razorpay payment signature.' });
        return;
      }
    }

    await db.markOrderPaid(String(orderId), String(paymentId || `pay_demo_${Date.now()}`));
    const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });

    const updated = await db.updateUser(req.auth!.userId, {
      plan: 'pro',
      subscription_status: 'active',
      valid_until: nextYear,
    });

    if (!updated) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({ ok: true, user: serializeUser(updated) });
  } catch (err: any) {
    const msg = err?.error?.description || err?.message || JSON.stringify(err);
    res.status(500).json({ error: msg });
  }
});

// 3. Downgrade helper for Demo Testing
billingRouter.post('/downgrade-demo', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const updated = await db.updateUser(req.auth!.userId, {
      plan: 'free',
      subscription_status: 'active',
    });
    res.json({ ok: true, user: updated ? serializeUser(updated) : null });
  } catch (err: any) {
    const msg = err?.error?.description || err?.message || JSON.stringify(err);
    res.status(500).json({ error: msg });
  }
});

// 4. Razorpay Webhook Endpoint (server-to-server verification)
billingRouter.post('/webhook/razorpay', async (req: Request & { rawBody?: Buffer }, res) => {
  try {
    const sig = req.headers['x-razorpay-signature'];
    if (env.razorpayWebhookSecret && sig && req.rawBody) {
      const expected = crypto
        .createHmac('sha256', env.razorpayWebhookSecret)
        .update(req.rawBody)
        .digest('hex');
      if (expected !== sig) {
        res.status(400).json({ error: 'Invalid webhook signature' });
        return;
      }
    }

    const event = req.body?.event;
    const paymentEntity = req.body?.payload?.payment?.entity;
    if (event === 'payment.captured' && paymentEntity?.order_id) {
      const order = await db.markOrderPaid(paymentEntity.order_id, paymentEntity.id);
      if (order?.user_id) {
        await db.updateUser(order.user_id, { plan: 'pro', subscription_status: 'active' });
      }
    }
    res.json({ received: true });
  } catch (err: any) {
    const msg = err?.error?.description || err?.message || JSON.stringify(err);
    res.status(500).json({ error: msg });
  }
});
