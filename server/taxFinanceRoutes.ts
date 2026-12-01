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

export function registerTaxFinanceRoutes(app: express.Express, helpers: RouteHelpers): void {
  const { authenticate, staffOnly, logAudit } = helpers;

  // -------------------------------------------------------------------------
  // 1. Tax Income Routes
  // -------------------------------------------------------------------------
  app.get('/api/admin/tax/income', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const { startDate, endDate, category, paymentMode } = req.query;
      let query = 'SELECT * FROM tax_income WHERE 1=1';
      const params: any[] = [];

      if (startDate) {
        query += ' AND date >= ?';
        params.push(String(startDate));
      }
      if (endDate) {
        query += ' AND date <= ?';
        params.push(String(endDate));
      }
      if (category && category !== 'ALL') {
        query += ' AND service_category = ?';
        params.push(String(category));
      }
      if (paymentMode && paymentMode !== 'ALL') {
        query += ' AND payment_mode = ?';
        params.push(String(paymentMode));
      }

      query += ' ORDER BY date DESC, created_at DESC';
      const rows = await db.prepare(query).all(...params);
      res.json(rows);
    } catch (e: any) {
      console.error('[GET /api/admin/tax/income error]:', e);
      res.status(500).json({ error: 'Failed to fetch tax income entries' });
    }
  });

  app.post('/api/admin/tax/income', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const {
        transaction_id,
        date,
        client_name,
        client_email,
        client_phone,
        service_category,
        gross_amount,
        tax_rate = 0,
        payment_mode = 'UPI',
        reference_no,
        bank_account_id,
        invoice_id,
        notes
      } = req.body;

      if (!client_name || !gross_amount || Number(gross_amount) <= 0) {
        res.status(400).json({ error: 'Client name and valid gross amount are required' });
        return;
      }

      const gross = Number(gross_amount);
      const rate = Number(tax_rate) || 0;
      const taxAmount = rate > 0 ? Math.round(gross * (rate / 100) * 100) / 100 : 0;
      const netAmount = Math.round((gross - taxAmount) * 100) / 100;
      const id = 'inc_' + crypto.randomBytes(8).toString('hex');
      const now = new Date().toISOString();

      await db.prepare(`
        INSERT INTO tax_income (
          id, transaction_id, date, client_name, client_email, client_phone,
          service_category, gross_amount, tax_rate, tax_amount, net_amount,
          payment_mode, reference_no, bank_account_id, invoice_id, notes,
          created_at, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        transaction_id || ('TXN-' + Date.now()),
        date || now.split('T')[0],
        client_name.trim(),
        client_email?.trim() || null,
        client_phone?.trim() || null,
        service_category || 'General Digital Services',
        gross,
        rate,
        taxAmount,
        netAmount,
        payment_mode,
        reference_no || null,
        bank_account_id || null,
        invoice_id || null,
        notes || null,
        now,
        user?.id || 'admin'
      );

      // If bank account is specified, update bank balance and log transaction
      if (bank_account_id) {
        await db.prepare(`
          UPDATE bank_accounts
          SET current_balance = current_balance + ?
          WHERE id = ?
        `).run(gross, bank_account_id);

        const txId = 'btx_' + crypto.randomBytes(8).toString('hex');
        await db.prepare(`
          INSERT INTO bank_transactions (
            id, bank_account_id, transaction_date, type, amount,
            party_name, reference_no, linked_income_id, description, status, created_at
          ) VALUES (?, ?, ?, 'DEPOSIT', ?, ?, ?, ?, ?, 'CLEARED', ?)
        `).run(
          txId,
          bank_account_id,
          date || now.split('T')[0],
          gross,
          client_name.trim(),
          reference_no || null,
          id,
          `Income: ${service_category || 'Service'}`,
          now
        );
      }

      await logAudit(user?.id, user?.username || 'admin', 'CREATE_TAX_INCOME', 'tax_income', id, { gross, netAmount }, req);
      res.status(201).json({ success: true, id, gross_amount: gross, net_amount: netAmount });
    } catch (e: any) {
      console.error('[POST /api/admin/tax/income error]:', e);
      res.status(500).json({ error: 'Failed to record income entry' });
    }
  });

  app.put('/api/admin/tax/income/:id', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      const {
        date,
        client_name,
        client_email,
        client_phone,
        service_category,
        gross_amount,
        tax_rate = 0,
        payment_mode,
        reference_no,
        notes
      } = req.body;

      const gross = Number(gross_amount);
      const rate = Number(tax_rate) || 0;
      const taxAmount = rate > 0 ? Math.round(gross * (rate / 100) * 100) / 100 : 0;
      const netAmount = Math.round((gross - taxAmount) * 100) / 100;

      await db.prepare(`
        UPDATE tax_income
        SET date = ?, client_name = ?, client_email = ?, client_phone = ?,
            service_category = ?, gross_amount = ?, tax_rate = ?, tax_amount = ?,
            net_amount = ?, payment_mode = ?, reference_no = ?, notes = ?
        WHERE id = ?
      `).run(
        date,
        client_name,
        client_email,
        client_phone,
        service_category,
        gross,
        rate,
        taxAmount,
        netAmount,
        payment_mode,
        reference_no,
        notes,
        id
      );

      await logAudit(user?.id, user?.username || 'admin', 'UPDATE_TAX_INCOME', 'tax_income', id, { gross }, req);
      res.json({ success: true });
    } catch (e: any) {
      console.error('[PUT /api/admin/tax/income/:id error]:', e);
      res.status(500).json({ error: 'Failed to update income entry' });
    }
  });

  app.delete('/api/admin/tax/income/:id', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      await db.prepare('DELETE FROM tax_income WHERE id = ?').run(id);
      await logAudit(user?.id, user?.username || 'admin', 'DELETE_TAX_INCOME', 'tax_income', id, {}, req);
      res.json({ success: true });
    } catch (e: any) {
      console.error('[DELETE /api/admin/tax/income/:id error]:', e);
      res.status(500).json({ error: 'Failed to delete income entry' });
    }
  });

  // -------------------------------------------------------------------------
  // 2. Tax Expenses Routes
  // -------------------------------------------------------------------------
  app.get('/api/admin/tax/expenses', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const { startDate, endDate, category, vendor } = req.query;
      let query = 'SELECT * FROM tax_expenses WHERE 1=1';
      const params: any[] = [];

      if (startDate) {
        query += ' AND date >= ?';
        params.push(String(startDate));
      }
      if (endDate) {
        query += ' AND date <= ?';
        params.push(String(endDate));
      }
      if (category && category !== 'ALL') {
        query += ' AND category = ?';
        params.push(String(category));
      }
      if (vendor) {
        query += ' AND vendor_name LIKE ?';
        params.push(`%${vendor}%`);
      }

      query += ' ORDER BY date DESC, created_at DESC';
      const rows = await db.prepare(query).all(...params);
      res.json(rows);
    } catch (e: any) {
      console.error('[GET /api/admin/tax/expenses error]:', e);
      res.status(500).json({ error: 'Failed to fetch tax expense entries' });
    }
  });

  app.post('/api/admin/tax/expenses', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const {
        expense_id,
        date,
        vendor_name,
        category,
        subcategory,
        payment_mode = 'Bank Transfer',
        reference_no,
        gross_amount,
        tax_rate = 0,
        bank_account_id,
        invoice_receipt_url,
        notes,
        is_recurring = 0
      } = req.body;

      if (!vendor_name || !gross_amount || Number(gross_amount) <= 0) {
        res.status(400).json({ error: 'Vendor name and valid gross amount are required' });
        return;
      }

      const gross = Number(gross_amount);
      const rate = Number(tax_rate) || 0;
      const taxAmount = rate > 0 ? Math.round(gross * (rate / 100) * 100) / 100 : 0;
      const netAmount = Math.round((gross - taxAmount) * 100) / 100;
      const id = 'exp_' + crypto.randomBytes(8).toString('hex');
      const now = new Date().toISOString();

      await db.prepare(`
        INSERT INTO tax_expenses (
          id, expense_id, date, vendor_name, category, subcategory,
          payment_mode, reference_no, gross_amount, tax_rate, tax_amount,
          net_amount, bank_account_id, invoice_receipt_url, notes,
          is_recurring, created_at, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        expense_id || ('EXP-' + Date.now()),
        date || now.split('T')[0],
        vendor_name.trim(),
        category || 'Operating Expense',
        subcategory || null,
        payment_mode,
        reference_no || null,
        gross,
        rate,
        taxAmount,
        netAmount,
        bank_account_id || null,
        invoice_receipt_url || null,
        notes || null,
        is_recurring ? 1 : 0,
        now,
        user?.id || 'admin'
      );

      // If bank account is specified, decrement bank balance and log transaction
      if (bank_account_id) {
        await db.prepare(`
          UPDATE bank_accounts
          SET current_balance = current_balance - ?
          WHERE id = ?
        `).run(gross, bank_account_id);

        const txId = 'btx_' + crypto.randomBytes(8).toString('hex');
        await db.prepare(`
          INSERT INTO bank_transactions (
            id, bank_account_id, transaction_date, type, amount,
            party_name, reference_no, linked_expense_id, description, status, created_at
          ) VALUES (?, ?, ?, 'WITHDRAWAL', ?, ?, ?, ?, ?, 'CLEARED', ?)
        `).run(
          txId,
          bank_account_id,
          date || now.split('T')[0],
          gross,
          vendor_name.trim(),
          reference_no || null,
          id,
          `Expense: ${category}`,
          now
        );
      }

      await logAudit(user?.id, user?.username || 'admin', 'CREATE_TAX_EXPENSE', 'tax_expenses', id, { gross }, req);
      res.status(201).json({ success: true, id, gross_amount: gross });
    } catch (e: any) {
      console.error('[POST /api/admin/tax/expenses error]:', e);
      res.status(500).json({ error: 'Failed to record expense entry' });
    }
  });

  app.put('/api/admin/tax/expenses/:id', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      const {
        date,
        vendor_name,
        category,
        subcategory,
        payment_mode,
        reference_no,
        gross_amount,
        tax_rate = 0,
        notes,
        is_recurring
      } = req.body;

      const gross = Number(gross_amount);
      const rate = Number(tax_rate) || 0;
      const taxAmount = rate > 0 ? Math.round(gross * (rate / 100) * 100) / 100 : 0;
      const netAmount = Math.round((gross - taxAmount) * 100) / 100;

      await db.prepare(`
        UPDATE tax_expenses
        SET date = ?, vendor_name = ?, category = ?, subcategory = ?,
            payment_mode = ?, reference_no = ?, gross_amount = ?, tax_rate = ?,
            tax_amount = ?, net_amount = ?, notes = ?, is_recurring = ?
        WHERE id = ?
      `).run(
        date,
        vendor_name,
        category,
        subcategory,
        payment_mode,
        reference_no,
        gross,
        rate,
        taxAmount,
        netAmount,
        notes,
        is_recurring ? 1 : 0,
        id
      );

      await logAudit(user?.id, user?.username || 'admin', 'UPDATE_TAX_EXPENSE', 'tax_expenses', id, { gross }, req);
      res.json({ success: true });
    } catch (e: any) {
      console.error('[PUT /api/admin/tax/expenses/:id error]:', e);
      res.status(500).json({ error: 'Failed to update expense entry' });
    }
  });

  app.delete('/api/admin/tax/expenses/:id', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      await db.prepare('DELETE FROM tax_expenses WHERE id = ?').run(id);
      await logAudit(user?.id, user?.username || 'admin', 'DELETE_TAX_EXPENSE', 'tax_expenses', id, {}, req);
      res.json({ success: true });
    } catch (e: any) {
      console.error('[DELETE /api/admin/tax/expenses/:id error]:', e);
      res.status(500).json({ error: 'Failed to delete expense entry' });
    }
  });

  // -------------------------------------------------------------------------
  // 3. Tax Refunds Routes
  // -------------------------------------------------------------------------
  app.get('/api/admin/tax/refunds', authenticate, staffOnly, async (_req: Request, res: Response) => {
    try {
      const rows = await db.prepare('SELECT * FROM tax_refunds ORDER BY refund_date DESC, created_at DESC').all();
      res.json(rows);
    } catch (e: any) {
      console.error('[GET /api/admin/tax/refunds error]:', e);
      res.status(500).json({ error: 'Failed to fetch refunds' });
    }
  });

  app.post('/api/admin/tax/refunds', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const {
        original_income_id,
        original_invoice_id,
        client_name,
        refund_date,
        reason,
        original_amount,
        refund_amount,
        tax_adjustment_amount = 0,
        refund_mode = 'UPI',
        bank_transaction_ref,
        bank_account_id
      } = req.body;

      if (!client_name || !refund_amount || Number(refund_amount) <= 0) {
        res.status(400).json({ error: 'Client name and valid refund amount are required' });
        return;
      }

      const refAmt = Number(refund_amount);
      const taxAdj = Number(tax_adjustment_amount) || 0;
      const netDed = Math.round((refAmt - taxAdj) * 100) / 100;
      const id = 'ref_' + crypto.randomBytes(8).toString('hex');
      const now = new Date().toISOString();

      await db.prepare(`
        INSERT INTO tax_refunds (
          id, refund_id, original_income_id, original_invoice_id,
          client_name, refund_date, reason, original_amount, refund_amount,
          tax_adjustment_amount, net_refund_deduction, refund_mode,
          bank_transaction_ref, bank_account_id, status, created_at, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'COMPLETED', ?, ?)
      `).run(
        id,
        'REF-' + Date.now(),
        original_income_id || null,
        original_invoice_id || null,
        client_name.trim(),
        refund_date || now.split('T')[0],
        reason || 'Customer Refund',
        Number(original_amount) || refAmt,
        refAmt,
        taxAdj,
        netDed,
        refund_mode,
        bank_transaction_ref || null,
        bank_account_id || null,
        now,
        user?.id || 'admin'
      );

      // Decrement bank account if selected
      if (bank_account_id) {
        await db.prepare(`
          UPDATE bank_accounts
          SET current_balance = current_balance - ?
          WHERE id = ?
        `).run(refAmt, bank_account_id);

        const txId = 'btx_' + crypto.randomBytes(8).toString('hex');
        await db.prepare(`
          INSERT INTO bank_transactions (
            id, bank_account_id, transaction_date, type, amount,
            party_name, reference_no, linked_refund_id, description, status, created_at
          ) VALUES (?, ?, ?, 'WITHDRAWAL', ?, ?, ?, ?, ?, 'CLEARED', ?)
        `).run(
          txId,
          bank_account_id,
          refund_date || now.split('T')[0],
          refAmt,
          client_name.trim(),
          bank_transaction_ref || null,
          id,
          `Refund: ${reason || 'Customer refund'}`,
          now
        );
      }

      await logAudit(user?.id, user?.username || 'admin', 'CREATE_TAX_REFUND', 'tax_refunds', id, { refund_amount: refAmt }, req);
      res.status(201).json({ success: true, id, refund_amount: refAmt });
    } catch (e: any) {
      console.error('[POST /api/admin/tax/refunds error]:', e);
      res.status(500).json({ error: 'Failed to record refund' });
    }
  });

  // -------------------------------------------------------------------------
  // 4. Bank Tracker Routes
  // -------------------------------------------------------------------------
  app.get('/api/admin/tax/bank', authenticate, staffOnly, async (_req: Request, res: Response) => {
    try {
      const accounts = await db.prepare('SELECT * FROM bank_accounts ORDER BY is_primary DESC, created_at ASC').all();
      const transactions = await db.prepare('SELECT * FROM bank_transactions ORDER BY transaction_date DESC, created_at DESC LIMIT 200').all();
      res.json({ accounts, transactions });
    } catch (e: any) {
      console.error('[GET /api/admin/tax/bank error]:', e);
      res.status(500).json({ error: 'Failed to fetch bank data' });
    }
  });

  app.post('/api/admin/tax/bank/accounts', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const { bank_name, account_number, ifsc_code, branch, account_type = 'CURRENT', opening_balance = 0, is_primary = 0 } = req.body;
      if (!bank_name || !account_number || !ifsc_code) {
        res.status(400).json({ error: 'Bank name, account number, and IFSC code are required' });
        return;
      }

      const id = 'bank_' + crypto.randomBytes(6).toString('hex');
      const now = new Date().toISOString();
      const bal = Number(opening_balance) || 0;

      if (is_primary) {
        await db.prepare('UPDATE bank_accounts SET is_primary = 0').run();
      }

      await db.prepare(`
        INSERT INTO bank_accounts (
          id, bank_name, account_number, ifsc_code, branch,
          account_type, opening_balance, current_balance, currency,
          is_primary, is_active, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, 1, ?)
      `).run(id, bank_name.trim(), account_number.trim(), ifsc_code.trim(), branch || null, account_type, bal, bal, is_primary ? 1 : 0, now);

      res.status(201).json({ success: true, id });
    } catch (e: any) {
      console.error('[POST /api/admin/tax/bank/accounts error]:', e);
      res.status(500).json({ error: 'Failed to create bank account' });
    }
  });

  app.post('/api/admin/tax/bank/transactions', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const { bank_account_id, transaction_date, type, amount, party_name, reference_no, description } = req.body;
      if (!bank_account_id || !amount || !type) {
        res.status(400).json({ error: 'Bank account, type, and amount are required' });
        return;
      }

      const amt = Number(amount);
      const isDeposit = type === 'DEPOSIT' || type === 'INTEREST';
      const balanceDelta = isDeposit ? amt : -amt;
      const now = new Date().toISOString();

      await db.prepare('UPDATE bank_accounts SET current_balance = current_balance + ? WHERE id = ?').run(balanceDelta, bank_account_id);
      const acc = await db.prepare('SELECT current_balance FROM bank_accounts WHERE id = ?').get(bank_account_id) as any;

      const txId = 'btx_' + crypto.randomBytes(8).toString('hex');
      await db.prepare(`
        INSERT INTO bank_transactions (
          id, bank_account_id, transaction_date, type, amount,
          balance_after, party_name, reference_no, description, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'CLEARED', ?)
      `).run(txId, bank_account_id, transaction_date || now.split('T')[0], type, amt, acc?.current_balance || 0, party_name || null, reference_no || null, description || null, now);

      res.status(201).json({ success: true, id: txId });
    } catch (e: any) {
      console.error('[POST /api/admin/tax/bank/transactions error]:', e);
      res.status(500).json({ error: 'Failed to record transaction' });
    }
  });

  // -------------------------------------------------------------------------
  // 5. Tax & Finance Reports & Summaries
  // -------------------------------------------------------------------------
  app.get('/api/admin/tax/reports', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const { startDate, endDate } = req.query;
      let incomeSql = 'SELECT * FROM tax_income WHERE 1=1';
      let expenseSql = 'SELECT * FROM tax_expenses WHERE 1=1';
      let refundSql = 'SELECT * FROM tax_refunds WHERE 1=1';
      const incParams: any[] = [];
      const expParams: any[] = [];
      const refParams: any[] = [];

      if (startDate) {
        incomeSql += ' AND date >= ?';
        incParams.push(String(startDate));
        expenseSql += ' AND date >= ?';
        expParams.push(String(startDate));
        refundSql += ' AND refund_date >= ?';
        refParams.push(String(startDate));
      }
      if (endDate) {
        incomeSql += ' AND date <= ?';
        incParams.push(String(endDate));
        expenseSql += ' AND date <= ?';
        expParams.push(String(endDate));
        refundSql += ' AND refund_date <= ?';
        refParams.push(String(endDate));
      }

      const incomeRows = await db.prepare(incomeSql).all(...incParams) as any[];
      const expenseRows = await db.prepare(expenseSql).all(...expParams) as any[];
      const refundRows = await db.prepare(refundSql).all(...refParams) as any[];

      const grossIncome = incomeRows.reduce((sum, r) => sum + (Number(r.gross_amount) || 0), 0);
      const taxCollected = incomeRows.reduce((sum, r) => sum + (Number(r.tax_amount) || 0), 0);
      const totalRefunds = refundRows.reduce((sum, r) => sum + (Number(r.refund_amount) || 0), 0);
      const taxAdjustedOnRefunds = refundRows.reduce((sum, r) => sum + (Number(r.tax_adjustment_amount) || 0), 0);

      const netRevenue = Math.round((grossIncome - totalRefunds) * 100) / 100;
      const totalExpenses = expenseRows.reduce((sum, r) => sum + (Number(r.gross_amount) || 0), 0);
      const taxPaidOnExpenses = expenseRows.reduce((sum, r) => sum + (Number(r.tax_amount) || 0), 0);
      const netProfit = Math.round((netRevenue - totalExpenses) * 100) / 100;
      const netTaxPayable = Math.round((taxCollected - taxAdjustedOnRefunds - taxPaidOnExpenses) * 100) / 100;

      // Category breakdowns
      const categoryBreakdown: Record<string, number> = {};
      incomeRows.forEach((r) => {
        const cat = r.service_category || 'Other';
        categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + (Number(r.gross_amount) || 0);
      });

      const expenseCategoryBreakdown: Record<string, number> = {};
      expenseRows.forEach((r) => {
        const cat = r.category || 'Other';
        expenseCategoryBreakdown[cat] = (expenseCategoryBreakdown[cat] || 0) + (Number(r.gross_amount) || 0);
      });

      res.json({
        grossIncome,
        taxCollected,
        totalRefunds,
        taxAdjustedOnRefunds,
        netRevenue,
        totalExpenses,
        taxPaidOnExpenses,
        netProfit,
        netTaxPayable,
        incomeCount: incomeRows.length,
        expenseCount: expenseRows.length,
        refundCount: refundRows.length,
        categoryBreakdown,
        expenseCategoryBreakdown
      });
    } catch (e: any) {
      console.error('[GET /api/admin/tax/reports error]:', e);
      res.status(500).json({ error: 'Failed to compute reports' });
    }
  });

  // -------------------------------------------------------------------------
  // 6. Tax Settings & Invoice Templates
  // -------------------------------------------------------------------------
  app.get('/api/admin/tax/settings', authenticate, staffOnly, async (_req: Request, res: Response) => {
    try {
      let settings = await db.prepare('SELECT * FROM tax_settings LIMIT 1').get() as any;
      if (!settings) {
        const id = 'ts_default';
        const now = new Date().toISOString();
        await db.prepare(`
          INSERT INTO tax_settings (
            id, business_name, legal_entity, gstin, pan, state, state_code,
            registered_address, default_currency, fiscal_year_start, invoice_prefix,
            next_invoice_number, updated_at
          ) VALUES (?, 'VIB Digital Services', 'Proprietorship', '', '', 'Assam', '18', 'Guwahati, Assam, India', 'INR', '04-01', 'VIB-INV-', 1001, ?)
        `).run(id, now);
        settings = await db.prepare('SELECT * FROM tax_settings WHERE id = ?').get(id);
      }
      res.json(settings);
    } catch (e: any) {
      console.error('[GET /api/admin/tax/settings error]:', e);
      res.status(500).json({ error: 'Failed to fetch settings' });
    }
  });

  app.post('/api/admin/tax/settings', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const {
        business_name,
        legal_entity,
        gstin,
        pan,
        state,
        state_code,
        registered_address,
        default_currency,
        invoice_prefix,
        next_invoice_number,
        tax_rules_json
      } = req.body;

      const now = new Date().toISOString();
      await db.prepare(`
        UPDATE tax_settings
        SET business_name = ?, legal_entity = ?, gstin = ?, pan = ?,
            state = ?, state_code = ?, registered_address = ?,
            default_currency = ?, invoice_prefix = ?, next_invoice_number = ?,
            tax_rules_json = ?, updated_at = ?, updated_by = ?
      `).run(
        business_name,
        legal_entity,
        gstin,
        pan,
        state,
        state_code,
        registered_address,
        default_currency || 'INR',
        invoice_prefix || 'VIB-INV-',
        Number(next_invoice_number) || 1001,
        typeof tax_rules_json === 'string' ? tax_rules_json : JSON.stringify(tax_rules_json || {}),
        now,
        user?.id || 'admin'
      );

      res.json({ success: true });
    } catch (e: any) {
      console.error('[POST /api/admin/tax/settings error]:', e);
      res.status(500).json({ error: 'Failed to update settings' });
    }
  });

  app.get('/api/admin/tax/templates', authenticate, staffOnly, async (_req: Request, res: Response) => {
    try {
      const rows = await db.prepare('SELECT * FROM invoice_templates ORDER BY is_default DESC, created_at ASC').all();
      res.json(rows);
    } catch (e: any) {
      console.error('[GET /api/admin/tax/templates error]:', e);
      res.status(500).json({ error: 'Failed to fetch templates' });
    }
  });

  app.post('/api/admin/tax/templates', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const { name, template_type = 'standard', header_logo_url, show_tax_breakdown = 1, show_hsn_sac = 1, payment_terms_text, declaration_text, authorized_signatory_title, signature_image_url, primary_color, is_default = 0 } = req.body;
      const id = 'tmpl_' + crypto.randomBytes(6).toString('hex');
      const now = new Date().toISOString();

      if (is_default) {
        await db.prepare('UPDATE invoice_templates SET is_default = 0').run();
      }

      await db.prepare(`
        INSERT INTO invoice_templates (
          id, name, template_type, header_logo_url, show_tax_breakdown,
          show_hsn_sac, payment_terms_text, declaration_text,
          authorized_signatory_title, signature_image_url, primary_color,
          is_default, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        name || 'Standard Template',
        template_type,
        header_logo_url || null,
        show_tax_breakdown ? 1 : 0,
        show_hsn_sac ? 1 : 0,
        payment_terms_text || 'Payment is non-refundable upon delivery of digital access credentials.',
        declaration_text || 'We declare that this invoice shows the actual price of the goods/services described and that all particulars are true and correct.',
        authorized_signatory_title || 'Authorized Signatory',
        signature_image_url || null,
        primary_color || '#7c3aed',
        is_default ? 1 : 0,
        now
      );

      res.status(201).json({ success: true, id });
    } catch (e: any) {
      console.error('[POST /api/admin/tax/templates error]:', e);
      res.status(500).json({ error: 'Failed to create template' });
    }
  });

  // -------------------------------------------------------------------------
  // 7. Invoices Routes
  // -------------------------------------------------------------------------
  app.get('/api/admin/tax/invoices', authenticate, staffOnly, async (_req: Request, res: Response) => {
    try {
      const rows = await db.prepare('SELECT * FROM invoices ORDER BY invoice_date DESC, created_at DESC LIMIT 200').all();
      res.json(rows);
    } catch (e: any) {
      console.error('[GET /api/admin/tax/invoices error]:', e);
      res.status(500).json({ error: 'Failed to fetch invoices' });
    }
  });

  app.post('/api/admin/tax/invoices', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const {
        customer_name,
        customer_email,
        customer_phone,
        billing_address,
        client_state,
        product_name,
        description,
        quantity = 1,
        unit_price,
        tax_rate = 0,
        payment_method = 'UPI',
        payment_reference,
        template_id,
        notes
      } = req.body;

      if (!customer_name || !product_name || !unit_price) {
        res.status(400).json({ error: 'Customer name, product name, and unit price are required' });
        return;
      }

      const qty = Math.max(1, Number(quantity) || 1);
      const price = Number(unit_price);
      const subtotal = Math.round(qty * price * 100) / 100;
      const rate = Number(tax_rate) || 0;
      const taxAmount = rate > 0 ? Math.round(subtotal * (rate / 100) * 100) / 100 : 0;
      const finalTotal = Math.round((subtotal + taxAmount) * 100) / 100;

      // Tax splitting for GST (Assam is state code 18)
      const isAssam = client_state && (
        client_state.trim().toLowerCase() === 'assam' ||
        client_state.trim() === '18'
      );
      const cgst = (rate > 0 && isAssam) ? Math.round((taxAmount / 2) * 100) / 100 : 0;
      const sgst = (rate > 0 && isAssam) ? Math.round((taxAmount / 2) * 100) / 100 : 0;
      const igst = (rate > 0 && !isAssam) ? taxAmount : 0;

      // Get next invoice number
      let settings = await db.prepare('SELECT * FROM tax_settings LIMIT 1').get() as any;
      if (!settings) {
        settings = { invoice_prefix: 'VIB-INV-', next_invoice_number: 1001 };
      }
      const prefix = settings.invoice_prefix || 'VIB-INV-';
      const num = Number(settings.next_invoice_number) || 1001;
      const invoiceNumber = `${prefix}${num}`;

      // Update counter
      await db.prepare('UPDATE tax_settings SET next_invoice_number = ? WHERE id = ?').run(num + 1, settings.id || 'ts_default');

      const id = 'inv_' + crypto.randomBytes(8).toString('hex');
      const now = new Date().toISOString();
      const invoiceDate = now.split('T')[0];

      await db.prepare(`
        INSERT INTO invoices (
          id, customer_name, customer_email, customer_phone, billing_address,
          seller_name, product_name, description, quantity, unit_price,
          subtotal, platform_fee, tax_amount, discount_amount, final_total,
          currency, status, payment_method, payment_reference, notes,
          invoice_date, created_at, invoice_number, invoice_type,
          tax_rate, cgst_amount, sgst_amount, igst_amount, template_id
        ) VALUES (
          ?, ?, ?, ?, ?,
          'VIB Digital Services', ?, ?, ?, ?,
          ?, 0, ?, 0, ?,
          'INR', 'paid', ?, ?, ?,
          ?, ?, ?, 'tax_invoice',
          ?, ?, ?, ?, ?
        )
      `).run(
        id,
        customer_name.trim(),
        customer_email?.trim() || 'support@vib.in',
        customer_phone?.trim() || null,
        billing_address?.trim() || null,
        product_name.trim(),
        description?.trim() || null,
        qty,
        price,
        subtotal,
        taxAmount,
        finalTotal,
        payment_method,
        payment_reference?.trim() || null,
        notes?.trim() || null,
        invoiceDate,
        now,
        invoiceNumber,
        rate,
        cgst,
        sgst,
        igst,
        template_id || null
      );

      await logAudit(user?.id, user?.username || 'admin', 'CREATE_INVOICE', 'invoices', id, { invoiceNumber, finalTotal }, req);
      res.status(201).json({ success: true, id, invoice_number: invoiceNumber, final_total: finalTotal });
    } catch (e: any) {
      console.error('[POST /api/admin/tax/invoices error]:', e);
      res.status(500).json({ error: 'Failed to create invoice' });
    }
  });

  app.delete('/api/admin/tax/invoices/:id', authenticate, staffOnly, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      await db.prepare('DELETE FROM invoices WHERE id = ?').run(id);
      await logAudit(user?.id, user?.username || 'admin', 'DELETE_INVOICE', 'invoices', id, {}, req);
      res.json({ success: true });
    } catch (e: any) {
      console.error('[DELETE /api/admin/tax/invoices/:id error]:', e);
      res.status(500).json({ error: 'Failed to delete invoice' });
    }
  });
}
