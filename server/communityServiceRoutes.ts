import express, { Request, Response } from 'express';
import crypto from 'node:crypto';
import { db, validateImageMagicBytes, saveUploadedAsset } from './db.js';

interface RouteHelpers {
  authenticate: any;
  staffOnly: any;
  adminOnly: any;
  superAdminOnly: any;
  logAudit: (actorId: string, actorName: string, action: string, targetType: string, targetId: string, details: any, ipOrReq: any) => Promise<void> | void;
}

function maskPhoneNumber(phone?: string): string {
  if (!phone) return 'Verified User';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return digits;
  const start = digits.slice(0, 3);
  const mid = 'xx';
  const mid2 = digits.slice(5, 7);
  const end = 'xx' + digits.slice(-1);
  return `${start}${mid}${mid2}${end}`;
}

export function registerCommunityServiceRoutes(app: express.Express, helpers: RouteHelpers): void {
  const { authenticate, staffOnly, logAudit } = helpers;

  // =========================================================================
  // 1. Customer Reviews Routes
  // =========================================================================
  app.get('/api/reviews', async (req: Request, res: Response) => {
    try {
      const { serviceType } = req.query;
      let query = 'SELECT * FROM customer_reviews WHERE is_approved = 1';
      const params: any[] = [];
      if (serviceType && serviceType !== 'ALL') {
        query += ' AND service_type = ?';
        params.push(String(serviceType));
      }
      query += ' ORDER BY created_at DESC LIMIT 100';
      const rows = await db.prepare(query).all(...params) as any[];

      // Mask sensitive phone information for public privacy
      const sanitized = rows.map((r) => ({
        id: r.id,
        service_type: r.service_type,
        rating: r.rating,
        review_text: r.review_text,
        reviewer_name: r.reviewer_name,
        reviewer_phone_masked: r.reviewer_phone_masked || maskPhoneNumber(r.reviewer_phone),
        reviewer_ign: r.reviewer_ign,
        screenshot_url: r.screenshot_url,
        is_verified: r.is_verified,
        created_at: r.created_at
      }));

      res.json(sanitized);
    } catch (e: any) {
      console.error('[GET /api/reviews error]:', e);
      res.status(500).json({ error: 'Failed to fetch reviews' });
    }
  });

  app.post('/api/reviews', async (req: Request, res: Response) => {
    try {
      const { order_id, service_type = 'Esports Profiles', rating = 5, review_text, reviewer_name, reviewer_phone, reviewer_ign, screenshot_url } = req.body;
      if (!review_text || !reviewer_name) {
        res.status(400).json({ error: 'Review text and reviewer name are required' });
        return;
      }

      const id = 'rev_' + crypto.randomBytes(8).toString('hex');
      const now = new Date().toISOString();
      const masked = maskPhoneNumber(reviewer_phone);

      await db.prepare(`
        INSERT INTO customer_reviews (
          id, order_id, service_type, rating, review_text,
          reviewer_name, reviewer_phone_masked, reviewer_ign,
          screenshot_url, is_verified, is_approved, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)
      `).run(
        id,
        order_id || null,
        service_type,
        Math.min(5, Math.max(1, Number(rating) || 5)),
        review_text.trim(),
        reviewer_name.trim(),
        masked,
        reviewer_ign ? reviewer_ign.trim() : null,
        screenshot_url || null,
        now
      );

      res.status(201).json({ success: true, id });
    } catch (e: any) {
      console.error('[POST /api/reviews error]:', e);
      res.status(500).json({ error: 'Failed to submit review' });
    }
  });

  app.get('/api/admin/reviews', authenticate, staffOnly, async (_req: Request, res: Response) => {
    try {
      const rows = await db.prepare('SELECT * FROM customer_reviews ORDER BY created_at DESC LIMIT 200').all();
      res.json(rows);
    } catch (e: any) {
      console.error('[GET /api/admin/reviews error]:', e);
      res.status(500).json({ error: 'Failed to fetch admin reviews' });
    }
  });

  app.put('/api/admin/reviews/:id', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { is_approved, admin_notes } = req.body;
      await db.prepare(`
        UPDATE customer_reviews
        SET is_approved = ?, admin_notes = ?
        WHERE id = ?
      `).run(is_approved ? 1 : 0, admin_notes || null, id);
      res.json({ success: true });
    } catch (e: any) {
      console.error('[PUT /api/admin/reviews/:id error]:', e);
      res.status(500).json({ error: 'Failed to update review status' });
    }
  });

  app.delete('/api/admin/reviews/:id', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await db.prepare('DELETE FROM customer_reviews WHERE id = ?').run(id);
      res.json({ success: true });
    } catch (e: any) {
      console.error('[DELETE /api/admin/reviews/:id error]:', e);
      res.status(500).json({ error: 'Failed to delete review' });
    }
  });

  // =========================================================================
  // 2. Custom Profile Request (Demands) Routes
  // =========================================================================
  app.post('/api/demands', async (req: Request, res: Response) => {
    try {
      const {
        contact_name,
        contact_whatsapp,
        contact_email,
        target_rank,
        desired_skins,
        budget_inr,
        tier = 'standard',
        advance_amount_paid = 0,
        payment_reference,
        screenshot_url,
        user_id
      } = req.body;

      if (!contact_name || !contact_whatsapp) {
        res.status(400).json({ error: 'Contact name and WhatsApp number are required' });
        return;
      }

      const id = 'dmd_' + crypto.randomBytes(8).toString('hex');
      const now = new Date().toISOString();

      await db.prepare(`
        INSERT INTO customer_demands (
          id, user_id, contact_name, contact_whatsapp, contact_email,
          target_rank, desired_skins, budget_inr, tier,
          advance_amount_paid, payment_reference, screenshot_url,
          status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
      `).run(
        id,
        user_id || null,
        contact_name.trim(),
        contact_whatsapp.trim(),
        contact_email?.trim() || null,
        target_rank || null,
        desired_skins || null,
        Number(budget_inr) || 0,
        tier === 'priority' ? 'priority' : 'standard',
        Number(advance_amount_paid) || 0,
        payment_reference || null,
        screenshot_url || null,
        now
      );

      res.status(201).json({ success: true, id });
    } catch (e: any) {
      console.error('[POST /api/demands error]:', e);
      res.status(500).json({ error: 'Failed to submit profile demand' });
    }
  });

  app.get('/api/admin/demands', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const { status } = req.query;
      let query = 'SELECT * FROM customer_demands WHERE 1=1';
      const params: any[] = [];
      if (status && status !== 'ALL') {
        query += ' AND status = ?';
        params.push(String(status));
      }
      query += ' ORDER BY CASE tier WHEN "priority" THEN 1 ELSE 2 END, created_at DESC';
      const rows = await db.prepare(query).all(...params);
      res.json(rows);
    } catch (e: any) {
      console.error('[GET /api/admin/demands error]:', e);
      res.status(500).json({ error: 'Failed to fetch demands' });
    }
  });

  app.put('/api/admin/demands/:id', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status, admin_notes } = req.body;
      await db.prepare(`
        UPDATE customer_demands
        SET status = ?, admin_notes = ?
        WHERE id = ?
      `).run(status || 'pending', admin_notes || null, id);
      res.json({ success: true });
    } catch (e: any) {
      console.error('[PUT /api/admin/demands/:id error]:', e);
      res.status(500).json({ error: 'Failed to update demand status' });
    }
  });

  // =========================================================================
  // 3. VIB Trading Club Routes
  // =========================================================================
  app.get('/api/trading-club/messages', async (_req: Request, res: Response) => {
    try {
      const rows = await db.prepare(`
        SELECT * FROM trading_club_messages
        ORDER BY created_at DESC
        LIMIT 100
      `).all() as any[];
      res.json(rows.reverse());
    } catch (e: any) {
      console.error('[GET /api/trading-club/messages error]:', e);
      res.status(500).json({ error: 'Failed to fetch club messages' });
    }
  });

  app.post('/api/trading-club/messages', async (req: Request, res: Response) => {
    try {
      const { member_id, tag_name, display_name, content, image_url, message_type = 'chat', trade_details_json } = req.body;
      if (!content || !tag_name) {
        res.status(400).json({ error: 'Message content and tag name are required' });
        return;
      }

      const id = 'msg_' + crypto.randomBytes(8).toString('hex');
      const now = new Date().toISOString();

      await db.prepare(`
        INSERT INTO trading_club_messages (
          id, member_id, tag_name, display_name, content,
          image_url, message_type, trade_details_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        member_id || null,
        tag_name.trim(),
        display_name ? display_name.trim() : tag_name.trim(),
        content.trim(),
        image_url || null,
        message_type,
        typeof trade_details_json === 'string' ? trade_details_json : JSON.stringify(trade_details_json || {}),
        now
      );

      res.status(201).json({ success: true, id });
    } catch (e: any) {
      console.error('[POST /api/trading-club/messages error]:', e);
      res.status(500).json({ error: 'Failed to post message' });
    }
  });

  app.post('/api/trading-club/join', async (req: Request, res: Response) => {
    try {
      const { user_id, tag_name, display_name, phone_number, discord_id, payment_ref } = req.body;
      if (!tag_name || !phone_number) {
        res.status(400).json({ error: 'Tag name and phone number are required' });
        return;
      }

      const id = 'club_' + crypto.randomBytes(6).toString('hex');
      const now = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

      await db.prepare(`
        INSERT OR REPLACE INTO trading_club_members (
          id, user_id, tag_name, display_name, phone_number,
          discord_id, membership_status, membership_fee_paid,
          payment_ref, joined_at, expires_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'active', 199, ?, ?, ?)
      `).run(
        id,
        user_id || null,
        tag_name.trim(),
        display_name ? display_name.trim() : tag_name.trim(),
        phone_number.trim(),
        discord_id || null,
        payment_ref || null,
        now,
        expiresAt
      );

      res.status(201).json({ success: true, id, tag_name });
    } catch (e: any) {
      console.error('[POST /api/trading-club/join error]:', e);
      res.status(500).json({ error: 'Failed to join trading club' });
    }
  });

  // =========================================================================
  // 4. Refer & Earn Routes
  // =========================================================================
  app.post('/api/referrals/register', async (req: Request, res: Response) => {
    try {
      const { user_id, referrer_name, referrer_phone, referrer_upi, role_type = 'affiliate' } = req.body;
      if (!referrer_name || !referrer_phone) {
        res.status(400).json({ error: 'Name and phone number are required' });
        return;
      }

      // Generate clean referral code like VIB-JOHN-482
      const baseClean = referrer_name.replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'VIB';
      const randDigits = Math.floor(100 + Math.random() * 900);
      const referralCode = `VIB-${baseClean}-${randDigits}`;

      const id = 'ref_' + crypto.randomBytes(6).toString('hex');
      const now = new Date().toISOString();

      await db.prepare(`
        INSERT INTO referrals (
          id, user_id, referral_code, referrer_name, referrer_phone,
          referrer_upi, role_type, total_sales_count, total_sales_inr,
          total_earnings_inr, paid_earnings_inr, pending_earnings_inr,
          status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 0, 'active', ?)
      `).run(
        id,
        user_id || null,
        referralCode,
        referrer_name.trim(),
        referrer_phone.trim(),
        referrer_upi || null,
        role_type,
        now
      );

      res.status(201).json({ success: true, referral_code: referralCode });
    } catch (e: any) {
      console.error('[POST /api/referrals/register error]:', e);
      res.status(500).json({ error: 'Failed to register referral code' });
    }
  });

  app.get('/api/referrals/:code', async (req: Request, res: Response) => {
    try {
      const { code } = req.params;
      const row = await db.prepare('SELECT * FROM referrals WHERE referral_code = ?').get(code.toUpperCase());
      if (!row) {
        res.status(404).json({ error: 'Referral code not found' });
        return;
      }
      res.json(row);
    } catch (e: any) {
      console.error('[GET /api/referrals/:code error]:', e);
      res.status(500).json({ error: 'Failed to look up referral code' });
    }
  });
}
