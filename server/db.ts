import { DatabaseSync } from 'node:sqlite';
import { createClient as createLibsqlClient, type Client as LibsqlClient, type InValue, type ResultSet as LibsqlResultSet, type Transaction as LibsqlTransaction } from '@libsql/client/web';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { VALORANT_RANKS } from '../src/data/rank-pricing.js';

const isVercel = Boolean(process.env.VERCEL);
const dataDir = isVercel ? '/tmp/data' : path.resolve(process.cwd(), 'data');
const dbPath = process.env.VIB_DATABASE_PATH
  ? path.resolve(process.env.VIB_DATABASE_PATH)
  : path.join(dataDir, 'vib.db');
export const databaseDirectory = path.dirname(dbPath);
if (!fs.existsSync(databaseDirectory)) {
  fs.mkdirSync(databaseDirectory, { recursive: true });
}

export interface DbRunResult {
  changes: number;
  lastInsertRowid?: number | bigint;
}

export interface DbStatement {
  get<T = any>(...params: any[]): Promise<T | undefined>;
  all<T = any>(...params: any[]): Promise<T[]>;
  run(...params: any[]): Promise<DbRunResult>;
}

export interface DbExecutor {
  prepare(sql: string): DbStatement;
  exec(sql: string): Promise<void>;
}

export interface DbClient extends DbExecutor {
  batch(statements: Array<{ sql: string; args?: any[] }>): Promise<void>;
  transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T>;
  close(): void;
}

export interface PersistenceInfo {
  mode: 'turso_cloud' | 'local_sqlite' | 'ephemeral_tmp';
  isVercel: boolean;
  remoteConfigured: boolean;
  warning?: string;
}

const remoteDbUrl = (process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL || '').trim();
const remoteAuthToken = (process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN || '').trim() || undefined;
const useRemoteDb = /^(libsql|https?|wss?):\/\//i.test(remoteDbUrl);
if (remoteDbUrl && !useRemoteDb) {
  console.error(`[Database] Unsupported TURSO_DATABASE_URL scheme: ${remoteDbUrl.split(':')[0]}`);
}

export function getPersistenceInfo(): PersistenceInfo {
  if (useRemoteDb) {
    return {
      mode: 'turso_cloud',
      isVercel,
      remoteConfigured: true,
    };
  }
  if (isVercel) {
    return {
      mode: 'ephemeral_tmp',
      isVercel: true,
      remoteConfigured: false,
      warning: 'Vercel is using ephemeral /tmp/data/vib.db because TURSO_DATABASE_URL is not configured. Cross-browser sync requires TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.',
    };
  }
  return {
    mode: 'local_sqlite',
    isVercel: false,
    remoteConfigured: false,
  };
}

function normalizeBindArgs(rawArgs: any[]): InValue[] {
  const flat = rawArgs.length === 1 && Array.isArray(rawArgs[0]) ? rawArgs[0] : rawArgs;
  return flat.map((v) => {
    if (v === undefined) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (v instanceof Date) return v.toISOString();
    return v as InValue;
  });
}

function resultSetToRows<T = any>(rs: LibsqlResultSet): T[] {
  const cols = rs.columns || [];
  return rs.rows.map((row) => {
    const out: Record<string, any> = {};
    for (let i = 0; i < cols.length; i++) {
      const col = cols[i];
      if (col && !(col in out)) {
        out[col] = row[col] !== undefined ? row[col] : row[i];
      }
    }
    return out as T;
  });
}

function createLibsqlExecutor(runner: {
  execute(stmt: { sql: string; args?: InValue[] }): Promise<LibsqlResultSet>;
  executeMultiple(sql: string): Promise<void>;
}): DbExecutor {
  return {
    prepare(sql: string): DbStatement {
      return {
        async get<T = any>(...params: any[]): Promise<T | undefined> {
          const rs = await runner.execute({ sql, args: normalizeBindArgs(params) });
          return resultSetToRows<T>(rs)[0];
        },
        async all<T = any>(...params: any[]): Promise<T[]> {
          const rs = await runner.execute({ sql, args: normalizeBindArgs(params) });
          return resultSetToRows<T>(rs);
        },
        async run(...params: any[]): Promise<DbRunResult> {
          const rs = await runner.execute({ sql, args: normalizeBindArgs(params) });
          return {
            changes: Number(rs.rowsAffected ?? 0),
            lastInsertRowid: rs.lastInsertRowid,
          };
        },
      };
    },
    async exec(sql: string): Promise<void> {
      await runner.executeMultiple(sql);
    },
  };
}

function createRemoteDbClient(url: string, authToken?: string): DbClient {
  const client: LibsqlClient = createLibsqlClient({ url, authToken });
  const base = createLibsqlExecutor(client);
  return {
    ...base,
    async batch(statements) {
      if (statements.length === 0) return;
      await client.batch(
        statements.map((s) => ({
          sql: s.sql,
          args: normalizeBindArgs(s.args || []),
        })),
        'write'
      );
    },
    async transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
      const tx: LibsqlTransaction = await client.transaction('write');
      try {
        const result = await fn(createLibsqlExecutor(tx));
        await tx.commit();
        return result;
      } catch (err) {
        try {
          await tx.rollback();
        } catch {}
        throw err;
      } finally {
        tx.close();
      }
    },
    close() {
      client.close();
    },
  };
}

function createLocalSqliteClient(raw: DatabaseSync): DbClient {
  if (isVercel) {
    raw.exec('PRAGMA journal_mode = MEMORY;');
  } else {
    raw.exec('PRAGMA journal_mode = WAL;');
  }
  raw.exec('PRAGMA foreign_keys = ON;');

  let txChain: Promise<void> = Promise.resolve();
  const base: DbExecutor = {
    prepare(sql: string): DbStatement {
      return {
        async get<T = any>(...params: any[]): Promise<T | undefined> {
          const stmt = raw.prepare(sql);
          return stmt.get(...(normalizeBindArgs(params) as any[])) as T | undefined;
        },
        async all<T = any>(...params: any[]): Promise<T[]> {
          const stmt = raw.prepare(sql);
          return stmt.all(...(normalizeBindArgs(params) as any[])) as T[];
        },
        async run(...params: any[]): Promise<DbRunResult> {
          const stmt = raw.prepare(sql);
          const info = stmt.run(...(normalizeBindArgs(params) as any[])) as any;
          return {
            changes: Number(info?.changes ?? 0),
            lastInsertRowid: info?.lastInsertRowid,
          };
        },
      };
    },
    async exec(sql: string): Promise<void> {
      raw.exec(sql);
    },
  };

  async function runSerializedTx<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
    let release!: () => void;
    const prev = txChain;
    txChain = new Promise<void>((resolve) => {
      release = resolve;
    });
    await prev;
    try {
      raw.exec('BEGIN IMMEDIATE;');
      try {
        const result = await fn(base);
        raw.exec('COMMIT;');
        return result;
      } catch (err) {
        try {
          raw.exec('ROLLBACK;');
        } catch {}
        throw err;
      }
    } finally {
      release();
    }
  }

  return {
    ...base,
    async batch(statements) {
      if (statements.length === 0) return;
      await runSerializedTx(async (tx) => {
        for (const s of statements) {
          await tx.prepare(s.sql).run(...(s.args || []));
        }
      });
    },
    transaction: runSerializedTx,
    close() {
      raw.close();
    },
  };
}

function createManagedDb(): DbClient {
  const cacheKey = useRemoteDb ? `remote:${remoteDbUrl}` : `local:${dbPath}`;
  const g = globalThis as typeof globalThis & { __vibDbRegistry?: Map<string, DbClient> };
  const registry = (g.__vibDbRegistry ??= new Map<string, DbClient>());
  const existing = registry.get(cacheKey);
  if (existing) return existing;

  // If running in Vercel serverless without remote Turso DB, copy canonical template to /tmp/data/vib.db
  if (!useRemoteDb && isVercel && !fs.existsSync(dbPath)) {
    const templateDb = path.resolve(process.cwd(), 'data', 'vib.db');
    if (fs.existsSync(templateDb)) {
      try {
        fs.copyFileSync(templateDb, dbPath);
        console.log(`[Database] Successfully copied canonical template database to ${dbPath}`);
      } catch (err) {
        console.warn('[Database] Warning: Failed to copy template database to /tmp:', err);
      }
    }
  }

  if (isVercel && !useRemoteDb && !process.env.VIB_DATABASE_PATH) {
    console.warn('[Database] Running on Vercel without TURSO_DATABASE_URL — using ephemeral /tmp/data/vib.db.');
  }

  const inner = useRemoteDb
    ? createRemoteDbClient(remoteDbUrl, remoteAuthToken)
    : createLocalSqliteClient(new DatabaseSync(dbPath));

  const managed: DbClient = {
    prepare: (sql: string) => inner.prepare(sql),
    exec: (sql: string) => inner.exec(sql),
    batch: (statements) => inner.batch(statements),
    transaction: (fn) => inner.transaction(fn),
    close() {
      registry.delete(cacheKey);
      inner.close();
    },
  };
  registry.set(cacheKey, managed);
  return managed;
}

export const db: DbClient = createManagedDb();

// Core platform schema DDL executed by ensureDbReady()
const CORE_SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS uploaded_assets (
    filename TEXT PRIMARY KEY,
    mime_type TEXT NOT NULL,
    data_base64 TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    riot_id TEXT,
    role TEXT DEFAULT 'user',
    status TEXT DEFAULT 'active',
    email_verified INTEGER DEFAULT 1,
    verification_code TEXT,
    reset_token TEXT,
    reset_token_expires_at TEXT,
    terms_accepted_at TEXT,
    terms_version TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS profiles (
    user_id TEXT PRIMARY KEY,
    bio TEXT,
    avatar TEXT,
    discord_tag TEXT,
    wallet_balance REAL DEFAULT 0,
    kyc_status TEXT DEFAULT 'unverified',
    total_orders INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT NOT NULL,
    status TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    details_json TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    order_id TEXT,
    type TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT NOT NULL,
    status TEXT NOT NULL,
    reference_no TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS support_tickets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    subject TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL,
    priority TEXT NOT NULL,
    messages_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT,
    details_json TEXT,
    ip_address TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL,
    read INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    price_inr REAL NOT NULL,
    original_price_inr REAL,
    badge TEXT,
    description TEXT,
    details_json TEXT,
    stock INTEGER DEFAULT -1,
    active INTEGER DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS order_messages (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL,
    message TEXT NOT NULL,
    attachment_url TEXT,
    flagged INTEGER DEFAULT 0,
    flag_reason TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    order_id TEXT,
    customer_id TEXT,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT,
    billing_address TEXT,
    seller_name TEXT,
    product_name TEXT NOT NULL,
    description TEXT,
    quantity INTEGER DEFAULT 1,
    unit_price REAL NOT NULL,
    subtotal REAL NOT NULL,
    platform_fee REAL DEFAULT 0,
    tax_amount REAL DEFAULT 0,
    discount_amount REAL DEFAULT 0,
    final_total REAL NOT NULL,
    currency TEXT DEFAULT 'INR',
    status TEXT DEFAULT 'paid',
    payment_method TEXT NOT NULL,
    payment_reference TEXT,
    notes TEXT,
    invoice_date TEXT NOT NULL,
    due_date TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'INR',
    payment_method TEXT NOT NULL,
    reference_no TEXT,
    recorded_by TEXT NOT NULL,
    expense_date TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS staff_tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    department TEXT NOT NULL,
    priority TEXT NOT NULL,
    status TEXT NOT NULL,
    assigned_to TEXT,
    created_by TEXT NOT NULL,
    due_date TEXT,
    notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_crm_notes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    staff_id TEXT NOT NULL,
    staff_name TEXT NOT NULL,
    note TEXT NOT NULL,
    risk_level TEXT DEFAULT 'low',
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS email_templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    category TEXT NOT NULL,
    body TEXT NOT NULL,
    variables_json TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS payment_settings (
    id TEXT PRIMARY KEY,
    upi_id TEXT NOT NULL,
    payee_name TEXT NOT NULL,
    qr_image_url TEXT NOT NULL,
    instructions TEXT NOT NULL,
    currency TEXT DEFAULT 'INR',
    support_whatsapp TEXT DEFAULT '+918099641606',
    support_email TEXT DEFAULT 'thevibofficial@gmail.com',
    manual_payment_enabled INTEGER DEFAULT 1,
    verification_instructions TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS vp_codes (
    id TEXT PRIMARY KEY,
    package_id TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    status TEXT DEFAULT 'available',
    order_id TEXT,
    reserved_at TEXT,
    issued_at TEXT,
    batch_no TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_vp_codes_pkg_status ON vp_codes(package_id, status);

  CREATE TABLE IF NOT EXISTS listings (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    seller_name TEXT NOT NULL,
    seller_role TEXT DEFAULT 'community',
    guarantee_type TEXT DEFAULT 'escrow_protected',
    title TEXT NOT NULL,
    description TEXT,
    price_inr REAL NOT NULL,
    rank TEXT NOT NULL,
    peak_rank TEXT,
    level INTEGER DEFAULT 1,
    region TEXT DEFAULT 'AP / Mumbai',
    skin_count INTEGER DEFAULT 0,
    knife_count INTEGER DEFAULT 0,
    featured INTEGER DEFAULT 0,
    vip_plan TEXT DEFAULT 'none',
    vip_expires_at TEXT,
    images_json TEXT,
    skins_json TEXT,
    status TEXT DEFAULT 'draft',
    rejection_reason TEXT,
    inquiry_contact TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);

  CREATE TABLE IF NOT EXISTS vip_plans (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    duration_days INTEGER NOT NULL,
    price_inr REAL NOT NULL,
    badge_label TEXT NOT NULL,
    features_json TEXT NOT NULL,
    active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS skins (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    weapon TEXT NOT NULL,
    collection TEXT NOT NULL,
    tier TEXT DEFAULT 'Exclusive',
    image_url TEXT NOT NULL,
    video_url TEXT,
    variants_json TEXT,
    active INTEGER DEFAULT 1,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_skins_weapon ON skins(weapon);
  CREATE INDEX IF NOT EXISTS idx_skins_collection ON skins(collection);

  CREATE TABLE IF NOT EXISTS email_logs (
    id TEXT PRIMARY KEY,
    recipient TEXT NOT NULL,
    subject TEXT NOT NULL,
    template_name TEXT NOT NULL,
    status TEXT NOT NULL,
    error_message TEXT,
    context_json TEXT,
    sent_at TEXT NOT NULL,
    retry_count INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS auction_lots (
    id TEXT PRIMARY KEY,
    lot_number TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    starting_bid REAL NOT NULL,
    current_bid REAL NOT NULL,
    bid_increment REAL DEFAULT 150,
    bid_count INTEGER DEFAULT 0,
    highest_bidder_id TEXT,
    highest_bidder_name TEXT,
    ends_at TEXT NOT NULL,
    image_url TEXT,
    status TEXT DEFAULT 'active',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS auction_bids (
    id TEXT PRIMARY KEY,
    lot_id TEXT NOT NULL,
    user_id TEXT,
    bidder_name TEXT NOT NULL,
    amount REAL NOT NULL,
    status TEXT DEFAULT 'winning',
    deposit_required REAL DEFAULT 0,
    deposit_paid REAL DEFAULT 0,
    deposit_status TEXT DEFAULT 'held',
    deposit_tx_id TEXT,
    deposit_refund_tx_id TEXT,
    deposit_refunded_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT,
    FOREIGN KEY(lot_id) REFERENCES auction_lots(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_auction_bids_lot ON auction_bids(lot_id);

  CREATE TABLE IF NOT EXISTS auction_deposits (
    id TEXT PRIMARY KEY,
    lot_id TEXT NOT NULL,
    bid_id TEXT,
    user_id TEXT NOT NULL,
    amount REAL NOT NULL,
    payment_method TEXT DEFAULT 'upi',
    gateway_ref TEXT,
    status TEXT DEFAULT 'held',
    refund_amount REAL DEFAULT 0,
    refund_ref TEXT,
    refund_reason TEXT,
    created_at TEXT NOT NULL,
    settled_at TEXT,
    FOREIGN KEY(lot_id) REFERENCES auction_lots(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_auction_deposits_lot ON auction_deposits(lot_id);
  CREATE INDEX IF NOT EXISTS idx_auction_deposits_user ON auction_deposits(user_id);

  CREATE TABLE IF NOT EXISTS rental_listings (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    image_url TEXT NOT NULL,
    gallery_json TEXT DEFAULT '[]',
    account_identifier TEXT,
    rank TEXT DEFAULT 'Ascendant',
    region TEXT DEFAULT 'AP / Mumbai',
    featured_skins_json TEXT DEFAULT '[]',
    price_24h REAL NOT NULL,
    price_3d REAL NOT NULL,
    price_7d REAL NOT NULL,
    price_30d REAL NOT NULL,
    security_deposit REAL DEFAULT 0,
    terms_conditions TEXT,
    status TEXT DEFAULT 'available',
    current_rental_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_rental_status ON rental_listings(status);

  CREATE TABLE IF NOT EXISTS rental_bookings (
    id TEXT PRIMARY KEY,
    listing_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    order_id TEXT,
    duration TEXT NOT NULL,
    price_inr REAL NOT NULL,
    deposit_inr REAL DEFAULT 0,
    total_paid REAL NOT NULL,
    status TEXT DEFAULT 'pending_approval',
    credentials_vault_json TEXT,
    starts_at TEXT,
    expires_at TEXT,
    renewals_count INTEGER DEFAULT 0,
    admin_notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(listing_id) REFERENCES rental_listings(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_rental_bookings_user ON rental_bookings(user_id);
  CREATE INDEX IF NOT EXISTS idx_rental_bookings_listing ON rental_bookings(listing_id);

  CREATE TABLE IF NOT EXISTS legal_policies (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    current_version TEXT NOT NULL DEFAULT '1.0',
    status TEXT DEFAULT 'published',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS legal_policy_versions (
    id TEXT PRIMARY KEY,
    policy_id TEXT NOT NULL,
    version TEXT NOT NULL,
    title TEXT NOT NULL,
    content_md TEXT NOT NULL,
    summary_of_changes TEXT,
    effective_date TEXT NOT NULL,
    published_at TEXT NOT NULL,
    published_by TEXT NOT NULL,
    status TEXT DEFAULT 'published',
    created_at TEXT NOT NULL,
    FOREIGN KEY(policy_id) REFERENCES legal_policies(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_legal_policy_versions ON legal_policy_versions(policy_id, version);

  CREATE TABLE IF NOT EXISTS user_consents (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    policy_id TEXT NOT NULL,
    policy_version TEXT NOT NULL,
    consent_type TEXT NOT NULL,
    context_type TEXT,
    context_id TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_user_consents_user ON user_consents(user_id);
  CREATE INDEX IF NOT EXISTS idx_user_consents_policy ON user_consents(policy_id);

  CREATE TABLE IF NOT EXISTS advertisement_plans (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL DEFAULT 'standard',
    name TEXT NOT NULL,
    price INTEGER NOT NULL DEFAULT 0,
    description TEXT,
    badge TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    instagram_story INTEGER NOT NULL DEFAULT 0,
    instagram_post INTEGER NOT NULL DEFAULT 0,
    highlight_placement INTEGER NOT NULL DEFAULT 0,
    story_count TEXT DEFAULT 'None',
    website_listing INTEGER NOT NULL DEFAULT 0,
    inventory_editing INTEGER NOT NULL DEFAULT 0,
    promotion_duration TEXT DEFAULT 'Standard',
    buyer_assistance INTEGER NOT NULL DEFAULT 0,
    priority_placement INTEGER NOT NULL DEFAULT 0,
    dedicated_agent INTEGER NOT NULL DEFAULT 0,
    lifetime_guaranteed INTEGER NOT NULL DEFAULT 0,
    benefits_json TEXT DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_ad_plans_order ON advertisement_plans(display_order);

  CREATE TABLE IF NOT EXISTS advertisement_orders (
    id TEXT PRIMARY KEY,
    plan_id TEXT NOT NULL,
    plan_name TEXT NOT NULL,
    plan_price INTEGER NOT NULL DEFAULT 0,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_payment',
    rejection_reason TEXT,
    payment_method TEXT DEFAULT 'upi',
    payment_reference TEXT,
    payment_screenshot TEXT,
    submission_token TEXT NOT NULL,
    instagram_username TEXT,
    selling_price TEXT,
    current_rank TEXT,
    premium_skins TEXT,
    other_valuable_items TEXT,
    inventory_screenshot TEXT,
    admin_notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    approved_at TEXT,
    submitted_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_ad_orders_status ON advertisement_orders(status);
  CREATE INDEX IF NOT EXISTS idx_ad_orders_token ON advertisement_orders(submission_token);

  CREATE TABLE IF NOT EXISTS email_otps (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    otp_code TEXT NOT NULL,
    purpose TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_email_otps_lookup ON email_otps(email, purpose);

  CREATE TABLE IF NOT EXISTS staff_permissions (
    user_id TEXT PRIMARY KEY,
    permissions_json TEXT NOT NULL,
    assigned_by TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS riot_accounts (
    id TEXT PRIMARY KEY,
    game_name TEXT NOT NULL COLLATE NOCASE,
    tag_line TEXT NOT NULL COLLATE NOCASE,
    riot_id TEXT NOT NULL UNIQUE COLLATE NOCASE,
    puuid TEXT,
    region TEXT DEFAULT 'global',
    account_level INTEGER DEFAULT 1,
    card_small TEXT,
    verified INTEGER DEFAULT 1,
    source TEXT DEFAULT 'verified',
    verified_at TEXT NOT NULL,
    last_checked_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_riot_id ON riot_accounts(riot_id);
  CREATE INDEX IF NOT EXISTS idx_riot_name_tag ON riot_accounts(game_name, tag_line);

  CREATE TABLE IF NOT EXISTS kyc_submissions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    full_name TEXT NOT NULL,
    dob TEXT,
    address TEXT,
    id_type TEXT NOT NULL,
    id_number TEXT NOT NULL,
    documents_json TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    rejection_reason TEXT,
    admin_notes TEXT,
    submitted_at TEXT NOT NULL,
    reviewed_at TEXT,
    reviewed_by TEXT,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_kyc_user ON kyc_submissions(user_id);
  CREATE INDEX IF NOT EXISTS idx_kyc_status ON kyc_submissions(status);

  CREATE TABLE IF NOT EXISTS emi_applications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    order_id TEXT,
    product_title TEXT NOT NULL,
    total_amount REAL NOT NULL,
    initial_payment REAL NOT NULL DEFAULT 0,
    amount_financed REAL NOT NULL,
    tenure_months INTEGER NOT NULL,
    interest_rate_pct REAL NOT NULL DEFAULT 0,
    emi_amount REAL NOT NULL,
    total_installments INTEGER NOT NULL,
    installments_paid INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending_approval',
    rejection_reason TEXT,
    start_date TEXT,
    next_due_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    reviewed_at TEXT,
    reviewed_by TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_emi_user ON emi_applications(user_id);
  CREATE INDEX IF NOT EXISTS idx_emi_status ON emi_applications(status);

  CREATE TABLE IF NOT EXISTS emi_payments (
    id TEXT PRIMARY KEY,
    application_id TEXT NOT NULL,
    installment_no INTEGER NOT NULL,
    amount REAL NOT NULL,
    due_date TEXT NOT NULL,
    paid_at TEXT,
    payment_method TEXT DEFAULT 'UPI_QR',
    utr TEXT,
    evidence_image TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    verified_by TEXT,
    verified_at TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_emi_pay_app ON emi_payments(application_id);
  CREATE INDEX IF NOT EXISTS idx_emi_pay_status ON emi_payments(status);

  CREATE TABLE IF NOT EXISTS emi_settings (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL UNIQUE,
    settings_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    updated_by TEXT
  );

  CREATE TABLE IF NOT EXISTS tax_income (
    id TEXT PRIMARY KEY,
    transaction_id TEXT,
    date TEXT NOT NULL,
    client_name TEXT NOT NULL,
    client_email TEXT,
    client_phone TEXT,
    service_category TEXT NOT NULL,
    gross_amount REAL NOT NULL,
    tax_rate REAL DEFAULT 0,
    tax_amount REAL DEFAULT 0,
    net_amount REAL NOT NULL,
    payment_mode TEXT NOT NULL DEFAULT 'UPI',
    reference_no TEXT,
    bank_account_id TEXT,
    invoice_id TEXT,
    notes TEXT,
    created_at TEXT NOT NULL,
    created_by TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_tax_inc_date ON tax_income(date);

  CREATE TABLE IF NOT EXISTS tax_expenses (
    id TEXT PRIMARY KEY,
    expense_id TEXT,
    date TEXT NOT NULL,
    vendor_name TEXT NOT NULL,
    category TEXT NOT NULL,
    subcategory TEXT,
    payment_mode TEXT NOT NULL DEFAULT 'Bank Transfer',
    reference_no TEXT,
    gross_amount REAL NOT NULL,
    tax_rate REAL DEFAULT 0,
    tax_amount REAL DEFAULT 0,
    net_amount REAL NOT NULL,
    bank_account_id TEXT,
    invoice_receipt_url TEXT,
    notes TEXT,
    is_recurring INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    created_by TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_tax_exp_date ON tax_expenses(date);

  CREATE TABLE IF NOT EXISTS tax_refunds (
    id TEXT PRIMARY KEY,
    refund_id TEXT,
    original_income_id TEXT,
    original_invoice_id TEXT,
    client_name TEXT NOT NULL,
    refund_date TEXT NOT NULL,
    reason TEXT NOT NULL,
    original_amount REAL NOT NULL,
    refund_amount REAL NOT NULL,
    tax_adjustment_amount REAL DEFAULT 0,
    net_refund_deduction REAL NOT NULL,
    refund_mode TEXT NOT NULL DEFAULT 'UPI',
    bank_transaction_ref TEXT,
    bank_account_id TEXT,
    status TEXT NOT NULL DEFAULT 'COMPLETED',
    created_at TEXT NOT NULL,
    created_by TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_tax_ref_date ON tax_refunds(refund_date);

  CREATE TABLE IF NOT EXISTS bank_accounts (
    id TEXT PRIMARY KEY,
    bank_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    ifsc_code TEXT NOT NULL,
    branch TEXT,
    account_type TEXT DEFAULT 'CURRENT',
    opening_balance REAL DEFAULT 0,
    current_balance REAL DEFAULT 0,
    currency TEXT DEFAULT 'INR',
    is_primary INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bank_transactions (
    id TEXT PRIMARY KEY,
    bank_account_id TEXT NOT NULL,
    transaction_date TEXT NOT NULL,
    value_date TEXT,
    type TEXT NOT NULL,
    amount REAL NOT NULL,
    balance_after REAL,
    party_name TEXT,
    reference_no TEXT,
    linked_income_id TEXT,
    linked_expense_id TEXT,
    linked_refund_id TEXT,
    description TEXT,
    status TEXT DEFAULT 'CLEARED',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_bank_tx_date ON bank_transactions(transaction_date);

  CREATE TABLE IF NOT EXISTS tax_settings (
    id TEXT PRIMARY KEY,
    business_name TEXT NOT NULL DEFAULT 'VIB Digital Services',
    legal_entity TEXT NOT NULL DEFAULT 'Sole Proprietorship',
    gstin TEXT,
    pan TEXT,
    state TEXT DEFAULT 'Assam',
    state_code TEXT DEFAULT '18',
    registered_address TEXT,
    default_currency TEXT DEFAULT 'INR',
    fiscal_year_start TEXT DEFAULT '04-01',
    bank_details_json TEXT DEFAULT '{}',
    invoice_prefix TEXT DEFAULT 'VIB-INV-',
    next_invoice_number INTEGER DEFAULT 1001,
    tax_rules_json TEXT DEFAULT '{}',
    updated_at TEXT NOT NULL,
    updated_by TEXT
  );

  CREATE TABLE IF NOT EXISTS invoice_templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    template_type TEXT DEFAULT 'standard',
    header_logo_url TEXT,
    show_tax_breakdown INTEGER DEFAULT 1,
    show_hsn_sac INTEGER DEFAULT 1,
    payment_terms_text TEXT,
    declaration_text TEXT,
    authorized_signatory_title TEXT DEFAULT 'Authorized Signatory',
    signature_image_url TEXT,
    primary_color TEXT DEFAULT '#7c3aed',
    font_family TEXT DEFAULT 'Inter',
    is_default INTEGER DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS customer_reviews (
    id TEXT PRIMARY KEY,
    order_id TEXT,
    service_type TEXT NOT NULL,
    rating INTEGER NOT NULL DEFAULT 5,
    review_text TEXT NOT NULL,
    reviewer_name TEXT NOT NULL,
    reviewer_phone_masked TEXT,
    reviewer_ign TEXT,
    screenshot_url TEXT,
    is_verified INTEGER DEFAULT 1,
    is_approved INTEGER DEFAULT 1,
    admin_notes TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_reviews_app ON customer_reviews(is_approved);

  CREATE TABLE IF NOT EXISTS customer_demands (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    contact_name TEXT NOT NULL,
    contact_whatsapp TEXT NOT NULL,
    contact_email TEXT,
    target_rank TEXT,
    desired_skins TEXT,
    budget_inr REAL,
    tier TEXT NOT NULL DEFAULT 'standard',
    advance_amount_paid REAL DEFAULT 0,
    payment_reference TEXT,
    screenshot_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    admin_notes TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_demands_status ON customer_demands(status);

  CREATE TABLE IF NOT EXISTS trading_club_members (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    tag_name TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    discord_id TEXT,
    membership_status TEXT NOT NULL DEFAULT 'active',
    membership_fee_paid REAL DEFAULT 199,
    payment_ref TEXT,
    joined_at TEXT NOT NULL,
    expires_at TEXT
  );

  CREATE TABLE IF NOT EXISTS trading_club_messages (
    id TEXT PRIMARY KEY,
    member_id TEXT,
    tag_name TEXT NOT NULL,
    display_name TEXT,
    content TEXT NOT NULL,
    image_url TEXT,
    message_type TEXT NOT NULL DEFAULT 'chat',
    trade_details_json TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_club_msg_time ON trading_club_messages(created_at);

  CREATE TABLE IF NOT EXISTS referrals (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    referral_code TEXT NOT NULL UNIQUE,
    referrer_name TEXT NOT NULL,
    referrer_phone TEXT NOT NULL,
    referrer_upi TEXT,
    role_type TEXT DEFAULT 'affiliate',
    total_sales_count INTEGER DEFAULT 0,
    total_sales_inr REAL DEFAULT 0,
    total_earnings_inr REAL DEFAULT 0,
    paid_earnings_inr REAL DEFAULT 0,
    pending_earnings_inr REAL DEFAULT 0,
    status TEXT DEFAULT 'active',
    created_at TEXT NOT NULL
  );
`;

const COLUMN_MIGRATIONS: Array<[string, string, string]> = [
  ['users', 'firebase_uid', 'TEXT'],
  ['users', 'auth_provider', "TEXT DEFAULT 'local'"],
  ['users', 'riot_verified', 'INTEGER DEFAULT 0'],
  ['users', 'terms_accepted_at', 'TEXT'],
  ['users', 'terms_version', 'TEXT'],
  ['users', 'reset_token_expires_at', 'TEXT'],
  ['users', 'first_name', 'TEXT'],
  ['users', 'last_name', 'TEXT'],
  ['users', 'city', 'TEXT'],
  ['users', 'state', 'TEXT'],
  ['users', 'pincode', 'TEXT'],
  ['users', 'account_number', 'TEXT'],
  ['advertisement_plans', 'documentation_text', 'TEXT'],
  ['advertisement_plans', 'ai_draft_json', 'TEXT'],
  ['advertisement_plans', 'custom_faq_json', 'TEXT'],
  ['advertisement_plans', 'conditions_json', 'TEXT'],
  ['advertisement_plans', 'reach_estimate', 'TEXT'],
  ['advertisement_plans', 'placement_tag', 'TEXT'],
  ['advertisement_plans', 'hero_icon', 'TEXT'],
  ['advertisement_orders', 'customer_first_name', 'TEXT'],
  ['advertisement_orders', 'customer_last_name', 'TEXT'],
  ['advertisement_orders', 'customer_city', 'TEXT'],
  ['advertisement_orders', 'customer_state', 'TEXT'],
  ['advertisement_orders', 'customer_pincode', 'TEXT'],
  ['advertisement_orders', 'customer_account_number', 'TEXT'],
  ['advertisement_orders', 'user_id', 'TEXT'],
  ['advertisement_orders', 'whatsapp_contact_enabled', 'INTEGER DEFAULT 1'],
  ['advertisement_orders', 'inventory_screenshots_json', 'TEXT'],
  ['advertisement_orders', 'reviewed_by', 'TEXT'],
  ['advertisement_orders', 'reviewed_by_name', 'TEXT'],
  ['advertisement_orders', 'reviewed_at', 'TEXT'],
  ['advertisement_orders', 'approval_email_status', 'TEXT'],
  ['advertisement_orders', 'approval_email_error', 'TEXT'],
  ['advertisement_orders', 'last_email_at', 'TEXT'],
  ['orders', 'payment_status', "TEXT DEFAULT 'AWAITING_PAYMENT'"],
  ['orders', 'fulfillment_status', "TEXT DEFAULT 'PENDING'"],
  ['orders', 'payment_evidence_ref', 'TEXT'],
  ['orders', 'payment_evidence_image', 'TEXT'],
  ['orders', 'admin_notes', 'TEXT'],
  ['orders', 'verified_by', 'TEXT'],
  ['orders', 'verified_at', 'TEXT'],
  ['orders', 'timeline_json', 'TEXT'],
  ['orders', 'issued_code', 'TEXT'],
  ['orders', 'code_issued_at', 'TEXT'],
  ['orders', 'regional_notes', 'TEXT'],
  ['orders', 'delivery_data_json', 'TEXT'],
  ['auction_lots', 'category', "TEXT DEFAULT 'valorant_profile'"],
  ['auction_lots', 'account_type', "TEXT DEFAULT 'radiant_full_access'"],
  ['auction_lots', 'visibility', "TEXT DEFAULT 'public'"],
  ['auction_lots', 'account_name', 'TEXT'],
  ['auction_lots', 'server_region', "TEXT DEFAULT 'AP / Mumbai'"],
  ['auction_lots', 'account_level', 'INTEGER DEFAULT 1'],
  ['auction_lots', 'inventory_details', 'TEXT'],
  ['auction_lots', 'included_benefits', 'TEXT'],
  ['auction_lots', 'restrictions', 'TEXT'],
  ['auction_lots', 'transfer_info', 'TEXT'],
  ['auction_lots', 'additional_info_json', "TEXT DEFAULT '{}'"],
  ['auction_lots', 'gallery_images_json', "TEXT DEFAULT '[]'"],
  ['auction_lots', 'starts_at', 'TEXT'],
  ['auction_lots', 'reserve_price', 'REAL'],
  ['auction_lots', 'instant_buy_price', 'REAL'],
  ['auction_lots', 'deposit_pct', 'REAL DEFAULT 50.0'],
  ['auction_lots', 'min_deposit_amount', 'REAL DEFAULT 500'],
  ['auction_lots', 'winner_payment_deadline_hours', 'INTEGER DEFAULT 24'],
  ['auction_lots', 'winner_payment_deadline', 'TEXT'],
  ['auction_lots', 'currency', "TEXT DEFAULT 'INR'"],
  ['auction_lots', 'tax_rate_pct', 'REAL DEFAULT 0'],
  ['auction_lots', 'platform_fee_pct', 'REAL DEFAULT 0'],
  ['auction_lots', 'delivery_method', "TEXT DEFAULT 'escrow_instant_transfer'"],
  ['auction_lots', 'delivery_eta', "TEXT DEFAULT 'Instant (< 15 mins)'"],
  ['auction_lots', 'transfer_instructions', 'TEXT'],
  ['auction_lots', 'delivery_conditions', 'TEXT'],
  ['auction_lots', 'customer_info_required', 'TEXT'],
  ['auction_lots', 'post_purchase_support', 'TEXT'],
  ['auction_lots', 'min_eligibility', "TEXT DEFAULT 'verified_email'"],
  ['auction_lots', 'verification_required', 'INTEGER DEFAULT 1'],
  ['auction_lots', 'allow_bid_raise', 'INTEGER DEFAULT 1'],
  ['auction_lots', 'allow_cancellation', 'INTEGER DEFAULT 0'],
  ['auction_lots', 'deposit_refund_rules', 'TEXT'],
  ['auction_lots', 'forfeiture_rules', 'TEXT'],
  ['auction_lots', 'winner_user_id', 'TEXT'],
  ['auction_lots', 'winner_name', 'TEXT'],
  ['auction_lots', 'winning_bid_amount', 'REAL'],
  ['auction_lots', 'winner_payment_status', "TEXT DEFAULT 'unpaid'"],
  ['auction_lots', 'delivery_status', "TEXT DEFAULT 'pending'"],
  ['auction_lots', 'paused_at', 'TEXT'],
  ['auction_lots', 'pause_reason', 'TEXT'],
  ['payment_settings', 'account_name', 'TEXT'],
  ['payment_settings', 'bank_name', 'TEXT'],
  ['payment_settings', 'account_number', 'TEXT'],
  ['payment_settings', 'ifsc_code', 'TEXT'],
  ['payment_settings', 'status', "TEXT DEFAULT 'active'"],
  ['payment_settings', 'payment_methods_json', 'TEXT'],
  ['payment_settings', 'is_active', 'INTEGER DEFAULT 1'],
  ['rental_listings', 'seller_whatsapp', 'TEXT'],
  ['rental_listings', 'handover_instructions', 'TEXT'],
  ['rental_listings', 'whatsapp_handover_enabled', 'INTEGER DEFAULT 1'],
  ['rental_bookings', 'handover_status', "TEXT DEFAULT 'pending'"],
  ['rental_bookings', 'whatsapp_contacted_at', 'TEXT'],
  ['emi_applications', 'service_type', 'TEXT DEFAULT "account"'],
  ['emi_applications', 'region', 'TEXT'],
  ['emi_applications', 'listing_id', 'TEXT'],
  ['emi_applications', 'plan_type', 'TEXT'],
  ['emi_applications', 'payment_frequency', 'TEXT DEFAULT "monthly"'],
  ['emi_applications', 'fixed_profit', 'REAL DEFAULT 0'],
  ['emi_applications', 'total_payable', 'REAL DEFAULT 0'],
  ['emi_applications', 'agreement_ref', 'TEXT'],
  ['emi_applications', 'agreement_version', 'TEXT'],
  ['emi_applications', 'agreement_html', 'TEXT'],
  ['emi_applications', 'customer_signature', 'TEXT'],
  ['emi_applications', 'signed_at', 'TEXT'],
  ['emi_applications', 'ip_address', 'TEXT'],
  ['emi_applications', 'customer_details_json', 'TEXT'],
  ['emi_applications', 'kyc_submission_id', 'TEXT'],
  ['emi_applications', 'admin_remarks', 'TEXT'],
  ['auction_deposits', 'payment_evidence_image', 'TEXT'],
  ['auction_deposits', 'pending_bid_amount', 'REAL'],
  ['auction_deposits', 'rejection_reason', 'TEXT'],
  ['auction_deposits', 'verified_by', 'TEXT'],
  ['auction_deposits', 'verified_at', 'TEXT'],
  ['auction_deposits', 'submitted_at', 'TEXT'],
  ['invoices', 'invoice_number', 'TEXT'],
  ['invoices', 'invoice_type', "TEXT DEFAULT 'tax_invoice'"],
  ['invoices', 'hsn_sac', 'TEXT'],
  ['invoices', 'tax_rate', 'REAL DEFAULT 0'],
  ['invoices', 'cgst_amount', 'REAL DEFAULT 0'],
  ['invoices', 'sgst_amount', 'REAL DEFAULT 0'],
  ['invoices', 'igst_amount', 'REAL DEFAULT 0'],
  ['invoices', 'template_id', 'TEXT'],
  ['invoices', 'terms_text', 'TEXT'],
];

const BOOTSTRAP_TABLE_ORDER = [
  'users',
  'sessions',
  'profiles',
  'products',
  'vp_codes',
  'listings',
  'vip_plans',
  'skins',
  'payment_settings',
  'email_templates',
  'advertisement_plans',
  'legal_policies',
  'legal_policy_versions',
  'emi_settings',
  'tax_settings',
  'invoice_templates',
  'bank_accounts',
  'staff_permissions',
  'riot_accounts',
  'orders',
  'transactions',
  'order_messages',
  'invoices',
  'tax_income',
  'tax_expenses',
  'tax_refunds',
  'bank_transactions',
  'customer_reviews',
  'customer_demands',
  'trading_club_members',
  'trading_club_messages',
  'referrals',
  'notifications',
  'audit_logs',
  'support_tickets',
  'expenses',
  'staff_tasks',
  'user_crm_notes',
  'email_logs',
  'email_otps',
  'auction_lots',
  'auction_bids',
  'auction_deposits',
  'rental_listings',
  'rental_bookings',
  'user_consents',
  'advertisement_orders',
  'kyc_submissions',
  'emi_applications',
  'emi_payments',
  'uploaded_assets',
];

async function ensureColumnMigrations() {
  const tableRows = await db
    .prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND sql IS NOT NULL")
    .all<{ name: string; sql: string }>();
  const ddlByTable = new Map(tableRows.map((r) => [r.name, r.sql || '']));
  const verifiedCols = new Map<string, Set<string>>();

  for (const [table, col, typeDef] of COLUMN_MIGRATIONS) {
    const ddl = ddlByTable.get(table) || '';
    if (new RegExp(`\\b${col}\\b`, 'i').test(ddl)) continue;

    let cols = verifiedCols.get(table);
    if (!cols) {
      const infoRows = await db.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>();
      cols = new Set(infoRows.map((c) => c.name));
      verifiedCols.set(table, cols);
    }
    if (!cols.has(col)) {
      try {
        await db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${typeDef}`);
        cols.add(col);
      } catch (err) {
        console.warn(`[DB Migration Warning] ${table}.${col}:`, err);
      }
    }
  }
}

async function runLegacyConsistencyRepairs() {
  await db.batch([
    {
      sql: `
        UPDATE audit_logs
        SET target_id = actor_id
        WHERE target_type = 'session'
          AND action IN ('USER_LOGIN', 'FIREBASE_GOOGLE_LOGIN')
          AND target_id != actor_id
      `,
    },
    {
      sql: `
        UPDATE orders
        SET payment_status = 'PAYMENT_VERIFIED'
        WHERE status = 'completed'
          AND payment_status = 'AWAITING_PAYMENT'
          AND EXISTS (SELECT 1 FROM transactions t WHERE t.order_id = orders.id AND t.status = 'success')
          AND EXISTS (SELECT 1 FROM invoices i WHERE i.order_id = orders.id AND i.status = 'paid')
      `,
    },
    {
      sql: `
        UPDATE orders SET fulfillment_status = 'COMPLETED'
        WHERE status = 'completed'
          AND payment_status = 'PAYMENT_VERIFIED'
          AND fulfillment_status = 'PENDING'
      `,
    },
    {
      sql: `
        UPDATE transactions
        SET status = 'pending'
        WHERE status = 'success'
          AND order_id IN (
            SELECT id FROM orders
            WHERE payment_status IN ('AWAITING_PAYMENT', 'SUBMITTED_FOR_VERIFICATION', 'PAYMENT_REJECTED')
          )
      `,
    },
    {
      sql: `
        UPDATE invoices
        SET status = 'pending'
        WHERE status = 'paid'
          AND order_id IN (
            SELECT id FROM orders
            WHERE payment_status IN ('AWAITING_PAYMENT', 'SUBMITTED_FOR_VERIFICATION', 'PAYMENT_REJECTED')
          )
      `,
    },
    {
      sql: `
        UPDATE orders
        SET status = 'pending'
        WHERE status = 'processing'
          AND fulfillment_status = 'PENDING'
          AND payment_status IN ('AWAITING_PAYMENT', 'SUBMITTED_FOR_VERIFICATION', 'PAYMENT_REJECTED')
      `,
    },
  ]);
}

async function bootstrapTursoFromBundledDb() {
  if (!useRemoteDb) return;
  const existingUsers = await db.prepare('SELECT COUNT(*) as count FROM users').get<{ count: number }>();
  if ((existingUsers?.count ?? 0) > 0) return;

  const templateDb = path.resolve(process.cwd(), 'data', 'vib.db');
  if (!fs.existsSync(templateDb)) return;

  console.log('[Database] Empty Turso database detected — bootstrapping initial snapshot from bundled data/vib.db...');
  // Vercel mounts /var/task read-only, so SQLite throws errcode 14 opening data/vib.db directly. Copy to tmp first.
  const tmpCopy = path.join(os.tmpdir(), `vib-bootstrap-${process.pid}-${Date.now()}.db`);
  fs.copyFileSync(templateDb, tmpCopy);
  for (const suffix of ['-wal', '-shm']) {
    if (fs.existsSync(templateDb + suffix)) {
      fs.copyFileSync(templateDb + suffix, tmpCopy + suffix);
    }
  }
  const src = new DatabaseSync(tmpCopy);
  try {
    const srcTables = new Set(
      (src.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as any[]).map((r) => String(r.name))
    );

    for (const table of BOOTSTRAP_TABLE_ORDER) {
      if (!srcTables.has(table)) continue;
      const countRow = src.prepare(`SELECT COUNT(*) as count FROM ${table}`).get() as { count: number };
      if (!countRow || countRow.count === 0) continue;

      const srcCols = (src.prepare(`PRAGMA table_info(${table})`).all() as any[]).map((c) => String(c.name));
      const dstCols = new Set((await db.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>()).map((c) => c.name));
      const cols = srcCols.filter((c) => dstCols.has(c));
      if (cols.length === 0) continue;

      const colList = cols.map((c) => `"${c}"`).join(', ');
      const placeholders = cols.map(() => '?').join(', ');
      const sql = `INSERT OR IGNORE INTO ${table} (${colList}) VALUES (${placeholders})`;
      const rows = src.prepare(`SELECT ${colList} FROM ${table}`).all() as any[];

      const chunkSize = table === 'uploaded_assets' ? 5 : 40;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize);
        await db.batch(
          chunk.map((row) => ({
            sql,
            args: cols.map((c) => (row[c] === undefined ? null : row[c])),
          }))
        );
      }
    }
    console.log('[Database] Initial snapshot bootstrap into Turso completed.');
  } finally {
    try {
      src.close();
    } catch {}
    for (const p of [tmpCopy, tmpCopy + '-wal', tmpCopy + '-shm']) {
      try {
        if (fs.existsSync(p)) fs.unlinkSync(p);
      } catch {}
    }
  }
}

let dbInitPromise: Promise<void> | null = null;

async function initializeDatabaseInternal(): Promise<void> {
  await db.exec(CORE_SCHEMA_SQL);
  await ensureColumnMigrations();
  await bootstrapTursoFromBundledDb();
  await runLegacyConsistencyRepairs();
  await seedDatabaseInternal();
}

export async function ensureDbReady(): Promise<void> {
  if (!dbInitPromise) {
    dbInitPromise = initializeDatabaseInternal().catch((err) => {
      dbInitPromise = null;
      throw err;
    });
  }
  await dbInitPromise;
}


// Password hashing utility using scrypt
export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  try {
    const computedHash = crypto.scryptSync(password, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(computedHash, 'hex'), Buffer.from(hash, 'hex'));
  } catch {
    return false;
  }
}

/**
 * Magic-byte validation for uploaded images/documents (P3-F4).
 *
 * Verifies that the decoded bytes actually match the declared MIME/extension so
 * that a spoofed data URL (e.g. text bytes declared as image/png) cannot be
 * stored as an image. `mime` may be either a full MIME type
 * ("image/png", "application/pdf") or a bare extension ("png", "jpg").
 */
export function validateImageMagicBytes(buffer: Buffer, mime: string): boolean {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return false;
  const m = String(mime || '').toLowerCase();

  if (m === 'image/png' || m === 'png') {
    return buffer.length >= 8 &&
      buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e &&
      buffer[3] === 0x47 && buffer[4] === 0x0d && buffer[5] === 0x0a &&
      buffer[6] === 0x1a && buffer[7] === 0x0a;
  }

  if (m === 'image/jpeg' || m === 'image/jpg' || m === 'jpeg' || m === 'jpg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (m === 'image/webp' || m === 'webp') {
    if (buffer.length < 12) return false;
    return buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP';
  }

  if (m === 'image/gif' || m === 'gif') {
    const head = buffer.toString('ascii', 0, Math.min(6, buffer.length));
    return head === 'GIF87a' || head === 'GIF89a';
  }

  if (m === 'application/pdf' || m === 'pdf') {
    return buffer.slice(0, 5).toString('ascii') === '%PDF-';
  }

  // Unknown declared type: reject rather than accept unsniffed bytes.
  return false;
}

const UPLOAD_MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
};

export function inferUploadMimeType(filename: string, fallback = 'application/octet-stream'): string {
  const ext = path.extname(filename).toLowerCase();
  return UPLOAD_MIME_BY_EXT[ext] || fallback;
}

export async function saveUploadedAsset(filename: string, mimeType: string, buffer: Buffer): Promise<string> {
  const safeName = path.basename(filename);
  const resolvedMime = mimeType || inferUploadMimeType(safeName);
  const uploadsDir = path.join(databaseDirectory, 'uploads');

  try {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    fs.writeFileSync(path.join(uploadsDir, safeName), buffer);
  } catch (fsErr) {
    if (!useRemoteDb) {
      throw fsErr;
    }
  }

  await db.prepare(`
    INSERT INTO uploaded_assets (filename, mime_type, data_base64, created_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(filename) DO UPDATE SET
      mime_type = excluded.mime_type,
      data_base64 = excluded.data_base64,
      created_at = excluded.created_at
  `).run(safeName, resolvedMime, buffer.toString('base64'), new Date().toISOString());

  return `/api/uploads/${safeName}`;
}

export async function readUploadedAsset(rawName: string): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const safeName = path.basename(String(rawName || '').split('?')[0].split('#')[0]);
  if (!safeName || safeName === '.' || safeName === '..') return null;

  try {
    const row = await db
      .prepare('SELECT mime_type, data_base64 FROM uploaded_assets WHERE filename = ?')
      .get<{ mime_type: string; data_base64: string }>(safeName);

    if (row?.data_base64) {
      return {
        buffer: Buffer.from(row.data_base64, 'base64'),
        mimeType: row.mime_type || inferUploadMimeType(safeName),
      };
    }
  } catch {
    // Ignore DB read issues and fall back to disk
  }

  const candidatePaths = [
    path.join(databaseDirectory, 'uploads', safeName),
    path.join(process.cwd(), 'data', 'uploads', safeName),
  ];

  for (const filePath of candidatePaths) {
    try {
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        return {
          buffer: fs.readFileSync(filePath),
          mimeType: inferUploadMimeType(safeName),
        };
      }
    } catch {
      // Try next candidate
    }
  }

  return null;
}

export async function deleteUploadedAsset(urlOrName: string): Promise<void> {
  const safeName = path.basename(String(urlOrName || '').split('?')[0].split('#')[0]);
  if (!safeName || safeName === '.' || safeName === '..') return;

  try {
    const filePath = path.join(databaseDirectory, 'uploads', safeName);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch { /* best-effort cleanup */ }

  try {
    await db.prepare('DELETE FROM uploaded_assets WHERE filename = ?').run(safeName);
  } catch { /* best-effort cleanup */ }
}

if ((process.env.NODE_ENV === 'production' || process.env.VERCEL) && !process.env.SESSION_SECRET) {
  console.warn('[Security Warning] SESSION_SECRET environment variable is not set on Vercel/Production. Using default platform session secret.');
}
const TOKEN_SECRET = process.env.SESSION_SECRET || 'vib-platform-production-fallback-secret-2026';

export interface TokenPayload {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  exp: number;
  iat: number;
}

export function createSignedToken(payload: {
  id: string;
  email: string;
  name: string;
  role: string;
  status?: string;
}): string {
  const data: TokenPayload = {
    id: payload.id,
    email: payload.email,
    name: payload.name,
    role: payload.role,
    status: payload.status || 'active',
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days
    iat: Date.now(),
  };
  const encodedData = Buffer.from(JSON.stringify(data)).toString('base64url');
  const hmac = crypto.createHmac('sha256', TOKEN_SECRET).update(encodedData).digest('base64url');
  return `${encodedData}.${hmac}`;
}

export function verifySignedToken(token: string): TokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedData, signature] = parts;
  if (!encodedData || !signature) return null;

  try {
    const expectedSignature = crypto.createHmac('sha256', TOKEN_SECRET).update(encodedData).digest('base64url');
    if (signature.length !== expectedSignature.length) return null;

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSignature);
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

    const payload = JSON.parse(Buffer.from(encodedData, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.id || !payload.role) return null;
    if (payload.exp && payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function generateToken(user?: { id: string; email: string; name: string; role: string; status?: string }): string {
  if (user) {
    return createSignedToken(user);
  }
  return crypto.randomBytes(32).toString('hex');
}

// Seed default accounts if database is empty
async function seedDatabaseInternal() {
  const result = await db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };

  if (result.count === 0) {
    console.log('[Database] Seeding default accounts...');
    const now = new Date().toISOString();

    const adminPass = hashPassword('AdminPassword@123');
    const adminId = 'usr_superadmin_01';
    const modPass = hashPassword('Moderator@123');
    const modId = 'usr_admin_02';
    const sellerPass = hashPassword('SellerPassword@123');
    const sellerId = 'usr_seller_03';
    const userPass = hashPassword('CustomerPassword@123');
    const userId = 'usr_customer_04';

    await db.batch([
      {
        sql: `
          INSERT INTO users (id, email, password_hash, salt, name, phone, riot_id, role, status, email_verified, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          adminId,
          'admin@vib.gg',
          adminPass.hash,
          adminPass.salt,
          'VIB Executive Superadmin',
          '+91 80996 41606',
          'VIB_Director#EXEC',
          'superadmin',
          'active',
          1,
          now,
          now,
        ],
      },
      {
        sql: `
          INSERT INTO profiles (user_id, bio, avatar, discord_tag, wallet_balance, kyc_status, total_orders, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          adminId,
          'Chief Operations & Security Officer for VIB Digital Services Platform.',
          null,
          null,
          0.0,
          'verified',
          0,
          now,
        ],
      },
      {
        sql: `
          INSERT INTO users (id, email, password_hash, salt, name, phone, riot_id, role, status, email_verified, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          modId,
          'moderator@vib.gg',
          modPass.hash,
          modPass.salt,
          'VIB Operations Moderator',
          '+91 91818 01767',
          'VIB_Officer#9999',
          'moderator',
          'active',
          1,
          now,
          now,
        ],
      },
      {
        sql: `
          INSERT INTO profiles (user_id, bio, avatar, discord_tag, wallet_balance, kyc_status, total_orders, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          modId,
          'Escrow Officer & Customer Care Lead.',
          null,
          'VIB_Escrow#7777',
          5000.0,
          'verified',
          0,
          now,
        ],
      },
      {
        sql: `
          INSERT INTO users (id, email, password_hash, salt, name, phone, riot_id, role, status, email_verified, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          sellerId,
          'seller@vib.gg',
          sellerPass.hash,
          sellerPass.salt,
          'Radiant Market Seller',
          '+91 98765 43210',
          'RadiantSeller#PRO',
          'seller',
          'active',
          1,
          now,
          now,
        ],
      },
      {
        sql: `
          INSERT INTO profiles (user_id, bio, avatar, discord_tag, wallet_balance, kyc_status, total_orders, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          sellerId,
          'Top rated digital profile provider and high-tier account collector.',
          null,
          'RadiantSeller#1337',
          18450.0,
          'verified',
          0,
          now,
        ],
      },
      {
        sql: `
          INSERT INTO users (id, email, password_hash, salt, name, phone, riot_id, role, status, email_verified, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          userId,
          'customer@vib.gg',
          userPass.hash,
          userPass.salt,
          'Alex Mercer',
          '+91 91234 56789',
          'AlexMercer#VAL',
          'user',
          'active',
          1,
          now,
          now,
        ],
      },
      {
        sql: `
          INSERT INTO profiles (user_id, bio, avatar, discord_tag, wallet_balance, kyc_status, total_orders, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          userId,
          'Ascendant 2 player, aiming for Immortal rank this season.',
          null,
          'AlexM#1234',
          1200.0,
          'verified',
          2,
          now,
        ],
      },
      {
        sql: `
          INSERT INTO orders (id, user_id, type, title, amount, currency, status, payment_status, fulfillment_status, payment_method, details_json, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          'ord_1001',
          userId,
          'vp',
          '5,350 VP Indian Region Pack',
          4499,
          'INR',
          'completed',
          'PAYMENT_VERIFIED',
          'COMPLETED',
          'UPI / PhonePe',
          JSON.stringify({ riotId: 'AlexMercer#VAL', deliveryTime: 'Instant (14 mins)' }),
          now,
          now,
        ],
      },
      {
        sql: `
          INSERT INTO transactions (id, user_id, order_id, type, amount, currency, status, reference_no, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          'txn_1001',
          userId,
          'ord_1001',
          'payment',
          4499,
          'INR',
          'success',
          'VIB-UPI-20261013-0941',
          now,
        ],
      },
      {
        sql: `
          INSERT INTO invoices (
            id, order_id, customer_id, customer_name, customer_email, customer_phone, billing_address,
            seller_name, product_name, description, quantity, unit_price, subtotal, platform_fee,
            tax_amount, discount_amount, final_total, currency, status, payment_method, payment_reference,
            invoice_date, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          'VIB-INV-0001',
          'ord_1001',
          userId,
          'Alex Mercer',
          'customer@vib.gg',
          '+91 91234 56789',
          'Bangalore, Karnataka, India',
          'VIB Official Store',
          '5,350 VP Indian Region Pack',
          'Indian Region Valorant Points Top-Up via Riot direct gateway.',
          1,
          4499.0,
          4499.0,
          0,
          0,
          0,
          4499.0,
          'INR',
          'paid',
          'UPI / PhonePe',
          'VIB-UPI-20261013-0941',
          now.split('T')[0],
          now,
        ],
      },
      {
        sql: `
          INSERT INTO orders (id, user_id, type, title, amount, currency, status, payment_status, fulfillment_status, payment_method, details_json, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          'ord_1002',
          userId,
          'rankup',
          'Platinum 2 to Diamond 1 Journey Assistance',
          2999,
          'INR',
          'pending',
          'AWAITING_PAYMENT',
          'PENDING',
          'UPI',
          JSON.stringify({ currentRank: 'Platinum 2', targetRank: 'Diamond 1' }),
          now,
          now,
        ],
      },
      {
        sql: `
          INSERT INTO transactions (id, user_id, order_id, type, amount, currency, status, reference_no, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          'txn_1002',
          userId,
          'ord_1002',
          'payment',
          2999,
          'INR',
          'pending',
          'VIB-UPI-20261015-1822',
          now,
        ],
      },
      {
        sql: `
          INSERT INTO audit_logs (id, actor_id, actor_name, action, target_type, target_id, details_json, ip_address, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          'audit_001',
          adminId,
          'VIB Executive Superadmin',
          'INITIALIZE_SYSTEM',
          'system',
          'vib_platform',
          JSON.stringify({ status: 'Operational', securityProtocol: 'v2.4' }),
          '127.0.0.1',
          now,
        ],
      },
    ]);

    console.log('[Database] Seeding default accounts completed.');
  }

  await seedCatalogAndBilling();
}

export async function seedDatabase() {
  await ensureDbReady();
  await seedDatabaseInternal();
}

export async function seedCatalogAndBilling() {
  const now = new Date().toISOString();

  // 1. Seed Products if empty
  const productCount = ((await db.prepare('SELECT COUNT(*) as count FROM products').get()) as any).count;
  if (productCount === 0) {
    console.log('[Database] Seeding real catalog products...');
    const insertProductSql = `
      INSERT INTO products (id, title, category, price_inr, original_price_inr, badge, description, details_json, stock, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `;

    const products = [
      { id: 'vp-475', title: '475 Valorant Points Pack', category: 'vp', price: 460, orig: 599, badge: 'POPULAR', desc: 'Viper tier quick top-up pack with instant Riot PIN redemption.', details: { vp: 475, agent: 'VIPER', delivery: 'Instant PIN / Direct Top-Up' } },
      { id: 'vp-1000', title: '1,000 Valorant Points Pack', category: 'vp', price: 890, orig: 1199, badge: 'HOT', desc: 'Neon tier battlepass unlock pack with bioelectric delivery speed.', details: { vp: 1000, agent: 'NEON', delivery: 'Instant PIN' } },
      { id: 'vp-2050', title: '2,050 Valorant Points Pack', category: 'vp', price: 1850, orig: 2399, badge: 'POPULAR', desc: 'Phoenix tier premium skins top-up with bonus VP points.', details: { vp: 2050, agent: 'PHOENIX', delivery: 'Instant PIN' } },
      { id: 'vp-3650', title: '3,650 Valorant Points Pack', category: 'vp', price: 3200, orig: 4199, badge: 'BEST VALUE', desc: 'Jett tier exclusive collection pack for premium weapon skins.', details: { vp: 3650, agent: 'JETT', delivery: 'Instant PIN' } },
      { id: 'vp-5350', title: '5,350 Valorant Points Pack', category: 'vp', price: 4600, orig: 5999, badge: 'EPIC', desc: 'Chamber tier luxury bundle pack for elite collectors.', details: { vp: 5350, agent: 'CHAMBER', delivery: 'Instant Direct Riot Top-Up' } },
      { id: 'vp-11000', title: '11,000 Valorant Points Pack', category: 'vp', price: 8950, orig: 11999, badge: 'ULTIMATE', desc: 'Reyna tier master vault collection with maximum savings.', details: { vp: 11000, agent: 'REYNA', delivery: 'VIP Instant Direct' } },
      { id: 'viper', title: '475 VP (Viper Edition)', category: 'vp', price: 460, orig: 599, badge: 'POPULAR', desc: '475 Valorant Points instant top-up pack.', details: { vp: 475, agent: 'VIPER' } },
      { id: 'neon', title: '1,000 VP (Neon Edition)', category: 'vp', price: 890, orig: 1199, badge: 'HOT', desc: '1,000 Valorant Points instant top-up pack.', details: { vp: 1000, agent: 'NEON' } },
      { id: 'reyna', title: '2,050 VP (Reyna Edition)', category: 'vp', price: 1850, orig: 2399, badge: 'POPULAR', desc: '2,050 Valorant Points instant top-up pack.', details: { vp: 2050, agent: 'REYNA' } },
      { id: 'fade', title: '3,650 VP (Fade Edition)', category: 'vp', price: 3200, orig: 4199, badge: 'BEST VALUE', desc: '3,650 Valorant Points instant top-up pack.', details: { vp: 3650, agent: 'FADE' } },
      { id: 'jett', title: '5,350 VP (Jett Edition)', category: 'vp', price: 4600, orig: 5999, badge: 'EPIC', desc: '5,350 Valorant Points instant top-up pack.', details: { vp: 5350, agent: 'JETT' } },
      { id: 'iso', title: '11,000 VP (Iso Edition)', category: 'vp', price: 8950, orig: 11999, badge: 'ULTIMATE', desc: '11,000 Valorant Points instant top-up pack.', details: { vp: 11000, agent: 'ISO' } },
      { id: 'coaching-radiant-duo', title: 'Radiant Masterclass & Live Match Review', category: 'coaching', price: 1499, orig: 1999, badge: 'VERIFIED', desc: '1-on-1 private coaching session with tier-1 Radiant analyst, vod review, aim training schedule, and position playbook.', details: { durationHours: 2, coach: 'Assigned Radiant Analyst', discordSession: true } },
      { id: 'rankup-plat-to-dia', title: 'Platinum to Diamond Rankup Journey', category: 'rankup', price: 2999, orig: 3999, badge: 'FAST', desc: 'Professional duo queue assistance from Platinum to Diamond with guaranteed win rate and middleman safety.', details: { guaranteed: true, duoMode: true, streamAvailable: true } }
    ];

    await db.batch(
      products.map((p) => ({
        sql: insertProductSql,
        args: [p.id, p.title, p.category, p.price, p.orig, p.badge, p.desc, JSON.stringify(p.details), -1, now],
      }))
    );
  }

  // Region-specific packs have distinct prices and must not share the generic
  // VP IDs, otherwise the storefront's displayed PHP/INR quote can be spoofed
  // or rejected against the wrong regional price.
  const regionalVpPacks = [
    // Official Indian VP Packs (from VIB project documents)
    { id: 'vp-in-475', vp: 475, price: 460 },
    { id: 'vp-in-1000', vp: 1000, price: 890 },
    { id: 'vp-in-2050', vp: 2050, price: 1850 },
    { id: 'vp-in-3650', vp: 3650, price: 3200 },
    { id: 'vp-in-5350', vp: 5350, price: 4600 },
    { id: 'vp-in-11000', vp: 11000, price: 8950 },
    // Official Philippines VP Packs (#2 Price Chart Default from VIB project documents)
    { id: 'vp-ph-475', vp: 475, price: 395 },
    { id: 'vp-ph-1000', vp: 1000, price: 860 },
    { id: 'vp-ph-1475', vp: 1475, price: 1325 },
    { id: 'vp-ph-2050', vp: 2050, price: 1740 },
    { id: 'vp-ph-2525', vp: 2525, price: 2105 },
    { id: 'vp-ph-3050', vp: 3050, price: 2620 },
    { id: 'vp-ph-3650', vp: 3650, price: 2995 },
    { id: 'vp-ph-5350', vp: 5350, price: 4030 },
    { id: 'vp-ph-7400', vp: 7400, price: 5440 },
    { id: 'vp-ph-8400', vp: 8400, price: 6270 },
    { id: 'vp-ph-10700', vp: 10700, price: 7695 },
    { id: 'vp-ph-11000', vp: 11000, price: 7950 },
    { id: 'vp-ph-14650', vp: 14650, price: 10630 },
    { id: 'vp-ph-22000', vp: 22000, price: 15915 },
  ];
  const insertRegionalVpPackSql = `
    INSERT OR REPLACE INTO products (id, title, category, price_inr, original_price_inr, badge, description, details_json, stock, active, created_at)
    VALUES (?, ?, 'vp', ?, NULL, NULL, ?, ?, -1, 1, ?)
  `;

  // Persist the fixed price points shown by customer service cards. Keeping
  // these in the same catalog lets checkout ignore browser supplied prices.
  const fixedServices = [
    { id: 'service-profile-advertisement', title: 'VIB Profile Advertisement Plan', price: 1499 },
    { id: 'service-region-migration', title: 'Region Change: IND to PHP Migration', price: 1299 },
    { id: 'service-region-conversion', title: 'Region Conversion Support', price: 999 },
    { id: 'service-region-conversion-ind-php', title: 'Region Conversion Support: IND to PHP', price: 1299 },
    { id: 'service-trading-escrow', title: 'Trading & Escrow Facilitation', price: 499 },
    { id: 'service-fresh-ph-profile', title: 'Fresh Philippines (PHP) Profile Provisioning', price: 499 },
    { id: 'service-derank-consult', title: 'Valorant Derank Service Consultation', price: 499 },
    { id: 'service-promotion-plan', title: 'Digital Profile Promotion Plan', price: 1499 },
    { id: 'service-coaching-single', title: 'Coaching: Single 1-Hour Session', price: 799 },
    { id: 'service-coaching-bootcamp', title: 'Coaching: 5-Session Mastery Bootcamp', price: 3499 },
    { id: 'service-coaching-duo', title: 'Coaching: Duo Coaching Package', price: 1499 },
    { id: 'service-coaching-legacy-single', title: 'Valorant 1-on-1 Coaching (Single 1-Hour Session)', price: 799 },
    { id: 'service-coaching-legacy-bootcamp', title: 'Valorant 5-Session Mastery Bootcamp', price: 3499 },
  ];
  const insertFixedServiceSql = `
    INSERT OR IGNORE INTO products (id, title, category, price_inr, original_price_inr, badge, description, details_json, stock, active, created_at)
    VALUES (?, ?, 'service', ?, NULL, NULL, 'Fixed price service available through customer checkout.', '{}', -1, 1, ?)
  `;

  const insertRankRateSql = `
    INSERT OR IGNORE INTO products (id, title, category, price_inr, original_price_inr, badge, description, details_json, stock, active, created_at)
    VALUES (?, ?, 'rank_rate', ?, NULL, NULL, ?, ?, -1, 1, ?)
  `;

  await db.batch([
    ...regionalVpPacks.map((pack) => {
      const region = pack.id.startsWith('vp-in-') ? 'Indian' : 'Philippines';
      return {
        sql: insertRegionalVpPackSql,
        args: [
          pack.id,
          `${pack.vp.toLocaleString('en-IN')} VP (${region} Region Top-Up)`,
          pack.price,
          `${pack.vp.toLocaleString('en-IN')} Valorant Points for the ${region} region.`,
          JSON.stringify({ vp: pack.vp, region }),
          now,
        ],
      };
    }),
    ...fixedServices.map((service) => ({
      sql: insertFixedServiceSql,
      args: [service.id, service.title, service.price, now],
    })),
    ...VALORANT_RANKS.slice(0, -1).map((tier) => ({
      sql: insertRankRateSql,
      args: [
        `rankrate_${tier.id}`,
        `Rank progression rate: ${tier.name} to next tier`,
        tier.costToNext,
        `Persisted INR rate for the transition starting at ${tier.name}.`,
        JSON.stringify({
          rankId: tier.id,
          tierIndex: tier.tierIndex,
          stdDeliveryHours: tier.stdDeliveryHours,
          priorityDeliveryHours: tier.priorityDeliveryHours,
        }),
        now,
      ],
    })),
    {
      sql: "DELETE FROM products WHERE category = 'rental' AND id LIKE 'service-rent-%'",
      args: [],
    },
    {
      sql: "DELETE FROM products WHERE id IN ('vp-in-7400', 'vp-in-14650', 'vp-in-22000', 'vp-in-44000', 'vp-in-66000', 'vp-in-110000', 'vp-in-220000')",
      args: [],
    },
    {
      sql: `
        INSERT OR IGNORE INTO products (id, title, category, price_inr, original_price_inr, badge, description, details_json, stock, active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `,
      args: [
        'vp-7400',
        '7,400 Valorant Points Pack',
        'vp',
        6199,
        7199,
        'HOT',
        'Sova tier reconnaissance master pack with instant Riot PIN redemption.',
        JSON.stringify({ vp: 7400, agent: 'SOVA', delivery: 'Instant PIN' }),
        -1,
        now,
      ],
    },
  ]);

  // 6. Seed Email Templates if empty
  const tplCount = ((await db.prepare('SELECT COUNT(*) as count FROM email_templates').get()) as any).count;
  if (tplCount === 0) {
    console.log('[Database] Seeding communication email templates...');
    const insertTplSql = `
      INSERT INTO email_templates (id, name, subject, category, body, variables_json, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await db.batch([
      {
        sql: insertTplSql,
        args: [
          'tpl_welcome',
          'Welcome to VIB Platform',
          'Welcome to VIB Digital Services Platform!',
          'onboarding',
          'Hello {{name}},\n\nWelcome to VIB! Your account has been registered under Riot ID: {{riot_id}}. All digital assets are protected through official escrow middleman security.\n\nBest regards,\nVIB Operations Team',
          JSON.stringify(['name', 'riot_id']),
          now,
          now,
        ],
      },
      {
        sql: insertTplSql,
        args: [
          'tpl_order_confirmed',
          'Order Confirmation & Dispatch Notice',
          'Order Received: {{order_id}}',
          'orders',
          'Hello {{name}},\n\nYour order #{{order_id}} for {{title}} has been received and entered our automated dispatch queue. Payment method: {{payment_method}}.\n\nTrack your live order status in your VIB Dashboard.',
          JSON.stringify(['name', 'order_id', 'title', 'payment_method']),
          now,
          now,
        ],
      },
      {
        sql: insertTplSql,
        args: [
          'tpl_kyc_approved',
          'Seller Verification Approved',
          'Verification Complete: Verified Seller',
          'verification',
          'Hello {{name}},\n\nCongratulations! Your seller verification has been reviewed and approved by compliance staff. Your listings are now eligible for instant dispatch.',
          JSON.stringify(['name']),
          now,
          now,
        ],
      },
      {
        sql: insertTplSql,
        args: [
          'tpl_maintenance',
          'Scheduled Maintenance Notification',
          'Scheduled System Maintenance Notice',
          'system',
          'Hello {{name}},\n\nOur platform will undergo scheduled regional payment gateway maintenance from 02:00 AM to 04:00 AM IST. Orders placed during this period will be queued automatically.',
          JSON.stringify(['name']),
          now,
          now,
        ],
      },
    ]);
  }

  // 7. Seed Payment Settings if empty
  const paymentSettingCount = ((await db.prepare('SELECT COUNT(*) as count FROM payment_settings').get()) as any).count;
  if (paymentSettingCount === 0) {
    console.log('[Database] Seeding manual QR payment settings...');
    await db.prepare(`
      INSERT INTO payment_settings (
        id, upi_id, payee_name, qr_image_url, instructions, currency,
        support_whatsapp, support_email, manual_payment_enabled, verification_instructions, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(
      'default',
      'thevibofficial@okhdfcbank',
      'VIB Digital Services Platform',
      '',
      'Please scan the official VIB UPI QR code or transfer to UPI ID: thevibofficial@okhdfcbank using any UPI app (GPay, PhonePe, Paytm, BHIM). Enter the exact bill amount and submit your 12-digit Bank Reference / UTR Number with screenshot proof for rapid verification.',
      'INR',
      '+918099641606',
      'thevibofficial@gmail.com',
      'Payment verification typically completes within 5 to 15 minutes. Once verified by our financial staff, your VP code or profile credentials will be issued immediately.',
      now
    );
  } else {
    // Sanitize any legacy slice reference mistakenly stored in qr_image_url
    try {
      await db.prepare("UPDATE payment_settings SET qr_image_url = '' WHERE qr_image_url LIKE '%part_01%'").run();
    } catch {}
  }

  // 8. Seed VIP / Promotional Listing Plans if empty
  const vipCount = ((await db.prepare('SELECT COUNT(*) as count FROM vip_plans').get()) as any).count;
  if (vipCount === 0) {
    console.log('[Database] Seeding VIP promotion plans...');
    const insertVipSql = `
      INSERT INTO vip_plans (id, name, duration_days, price_inr, badge_label, features_json, active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `;
    await db.batch([
      {
        sql: insertVipSql,
        args: [
          'plan_silver',
          'Silver Feature Plan',
          7,
          499,
          'VIP SILVER',
          JSON.stringify(['Featured placement on Marketplace for 7 days', 'Silver verified badge', 'Standard middleman escrow priority']),
        ],
      },
      {
        sql: insertVipSql,
        args: [
          'plan_gold',
          'Gold High-Impact Plan',
          14,
          899,
          'VIP GOLD',
          JSON.stringify(['Top search results position for 14 days', 'Golden border highlight', 'Priority middleman dispatch', 'Verified seller badge']),
        ],
      },
      {
        sql: insertVipSql,
        args: [
          'plan_platinum',
          'Spotlight Pro Masterplan',
          30,
          1499,
          'SPOTLIGHT PRO',
          JSON.stringify(['Homepage spotlight carousel for 30 days', 'Instant broadcast to VIB Discord community', 'Zero seller transaction fees', 'Dedicated escrow manager']),
        ],
      },
    ]);
  }

  // Never seed redeemable VP PINs. Inventory must be supplier-provided through
  // the authenticated vault import flow; fake placeholders could be delivered
  // to customers as if they were real codes.

  // 10. Seed Authentic Valorant Skin Catalog with Official Riot Assets
  console.log('[Database] Checking & Updating Valorant skin catalog with official Riot API assets...');
  const insertOrUpdateSkinSql = `
    INSERT INTO skins (id, name, weapon, collection, tier, image_url, video_url, variants_json, active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(id) DO UPDATE SET
      image_url = excluded.image_url,
      video_url = excluded.video_url,
      variants_json = excluded.variants_json
  `;

  const skinsList = [
    {
      id: 'sk_kuronami_vandal',
      name: 'Kuronami Vandal',
      weapon: 'Vandal',
      collection: 'Kuronami',
      tier: 'Exclusive',
      image: 'https://media.valorant-api.com/weaponskins/d8d5d7a1-4d81-8560-54bc-0692ab40f69b/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/f31888a6-470e-5d91-eff2-5ba6cd4ea087_default_universal.mp4',
      variants: ['Default (Black/Cyan)', 'Purple', 'White', 'Black']
    },
    {
      id: 'sk_reaver_vandal',
      name: 'Reaver Vandal',
      weapon: 'Vandal',
      collection: 'Reaver',
      tier: 'Premium',
      image: 'https://media.valorant-api.com/weaponskins/30388628-42f0-606c-82c0-73ad43de997f/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/d262fccc-465a-2da6-74ac-049ef3b3f759_default_universal.mp4',
      variants: ['Default (Purple)', 'Red', 'Black', 'White']
    },
    {
      id: 'sk_prime_vandal',
      name: 'Prime Vandal',
      weapon: 'Vandal',
      collection: 'Prime',
      tier: 'Premium',
      image: 'https://media.valorant-api.com/weaponskins/b9ee2457-481c-6776-3f5b-0ca8e8f90c89/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/97f7aa62-ede2-4e34-b5f8-efa798be6e86_default_universal.mp4',
      variants: ['Default (Gold/White)', 'Orange', 'Blue', 'Yellow']
    },
    {
      id: 'sk_rgx_vandal',
      name: 'RGX 11z Pro Vandal',
      weapon: 'Vandal',
      collection: 'RGX 11z Pro',
      tier: 'Exclusive',
      image: 'https://media.valorant-api.com/weaponskins/60b64d4c-4735-a6e5-eb65-4f81512dbb8b/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/fcfafe72-4d0a-6668-cb07-169f44fa738f_default_universal.mp4',
      variants: ['Green LED', 'Red LED', 'Blue LED', 'Yellow LED']
    },
    {
      id: 'sk_araxys_vandal',
      name: 'Araxys Vandal',
      weapon: 'Vandal',
      collection: 'Araxys',
      tier: 'Exclusive',
      image: 'https://media.valorant-api.com/weaponskins/4c926aa9-4f26-bc80-c486-9b888333373f/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/fd6d375d-49a9-4b51-9f2a-ef8a30585b54_default_universal.mp4',
      variants: ['Default', 'Purple', 'Black', 'Silver']
    },
    {
      id: 'sk_prime_phantom',
      name: 'Prime 2.0 Phantom',
      weapon: 'Phantom',
      collection: 'Prime',
      tier: 'Premium',
      image: 'https://media.valorant-api.com/weaponskins/dbff6420-4357-36e2-fc06-53a57e3f8a00/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/cdbb49ff-410a-37e4-23be-91bc7f893e49_default_universal.mp4',
      variants: ['Default', 'Gold', 'Green', 'Cyan']
    },
    {
      id: 'sk_oni_phantom',
      name: 'Oni Phantom',
      weapon: 'Phantom',
      collection: 'Oni',
      tier: 'Premium',
      image: 'https://media.valorant-api.com/weaponskins/36791b03-452d-8dad-0091-898cc28d2196/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/23694a4e-4f34-1ba5-d649-dc9a09880d18_default_universal.mp4',
      variants: ['Default (Red)', 'Black/Gold', 'Green', 'White']
    },
    {
      id: 'sk_recon_phantom',
      name: 'Recon Phantom',
      weapon: 'Phantom',
      collection: 'Recon',
      tier: 'Premium',
      image: 'https://media.valorant-api.com/weaponskins/75949175-4007-aa31-158a-f5bb736ce156/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/6c85779c-497d-66e8-2321-7fa8814777c5_default_universal.mp4',
      variants: ['Military Camo', 'Desert', 'Naval', 'Red Camo']
    },
    {
      id: 'sk_singularity_phantom',
      name: 'Singularity Phantom',
      weapon: 'Phantom',
      collection: 'Singularity',
      tier: 'Exclusive',
      image: 'https://media.valorant-api.com/weaponskins/5eec4ce6-443d-e9b5-4c5b-2b967d426bd3/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/477a5c0e-4f50-1eac-ea13-ef85fd1b77d1_default_universal.mp4',
      variants: ['Default (Dark Purple)', 'Blue', 'Red', 'Gold']
    },
    {
      id: 'sk_araxys_op',
      name: 'Araxys Operator',
      weapon: 'Operator',
      collection: 'Araxys',
      tier: 'Exclusive',
      image: 'https://media.valorant-api.com/weaponskins/f4a0c841-477b-6893-6b3a-8b8a5369680d/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/d5ba7310-410e-a61d-6161-0aa02525167f_default_universal.mp4',
      variants: ['Default', 'Purple', 'Black', 'Silver']
    },
    {
      id: 'sk_kuronami_knife',
      name: 'Kuronami No Yaiba',
      weapon: 'Melee',
      collection: 'Kuronami',
      tier: 'Ultra',
      image: 'https://media.valorant-api.com/weaponskins/ec5cae00-47b2-039c-722a-f1bc6dc2d8a2/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/40a0c4f8-4339-bb76-261d-389f53e6b7fc_default_universal.mp4',
      variants: ['Default (Chained Kunai)', 'Purple', 'White', 'Black']
    },
    {
      id: 'sk_reaver_karambit',
      name: 'Reaver Karambit',
      weapon: 'Melee',
      collection: 'Reaver',
      tier: 'Ultra',
      image: 'https://media.valorant-api.com/weaponskins/5fa8669c-4ec7-b8db-dc53-c98dbfa83313/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/40a0c4f8-4339-bb76-261d-389f53e6b7fc_default_universal.mp4',
      variants: ['Default (Dark Violet)', 'Crimson', 'Onyx', 'White']
    },
    {
      id: 'sk_xenohunter_knife',
      name: 'Xenohunter Knife',
      weapon: 'Melee',
      collection: 'Xenohunter',
      tier: 'Premium',
      image: 'https://media.valorant-api.com/weaponskins/c3295966-4191-c91d-0453-298fefdb1ffb/displayicon.png',
      video: null,
      variants: ['Tactical Finish']
    },
    {
      id: 'sk_sovereign_ghost',
      name: 'Sovereign Ghost',
      weapon: 'Ghost',
      collection: 'Sovereign',
      tier: 'Premium',
      image: 'https://media.valorant-api.com/weaponskins/18ea862e-4b67-d648-5c1a-ee835b866c1f/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/0cf74ecf-4bf1-6d75-5381-eeb7a5e88439_default_universal.mp4',
      variants: ['Gold/White', 'Silver', 'Purple', 'Black']
    },
    {
      id: 'sk_neo_frontier_sheriff',
      name: 'Neo Frontier Sheriff',
      weapon: 'Sheriff',
      collection: 'Neo Frontier',
      tier: 'Exclusive',
      image: 'https://media.valorant-api.com/weaponskins/875080e2-45e3-a602-5c02-e88383e74b5c/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/e758dae2-41ba-73f1-28fe-bfaf64205562_default_universal.mp4',
      variants: ['Old West (Wood)', 'Gold', 'Silver', 'Copper']
    },
    {
      id: 'sk_glitchpop_dagger',
      name: 'Glitchpop Dagger',
      weapon: 'Melee',
      collection: 'Glitchpop',
      tier: 'Exclusive',
      image: 'https://media.valorant-api.com/weaponskins/eeadba94-4d6b-5ef6-d4f1-6782ff77ce9d/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/38a0f2b3-4674-8859-9943-7f9cb8f9d0c6_default_universal.mp4',
      variants: ['Cyberpunk Original']
    },
    {
      id: 'sk_champions_2023_vandal',
      name: 'Champions 2023 Vandal',
      weapon: 'Vandal',
      collection: 'Champions',
      tier: 'Ultra',
      image: 'https://media.valorant-api.com/weaponskins/d2f623ea-44a5-be23-3b2a-14ad7a35e7df/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/23fa2d7d-41a4-9e8c-eec4-d698184f47dc_default_universal.mp4',
      variants: ['Gold Glow']
    },
    {
      id: 'sk_magepunk_ghost',
      name: 'Magepunk Ghost',
      weapon: 'Ghost',
      collection: 'Magepunk',
      tier: 'Premium',
      image: 'https://media.valorant-api.com/weaponskins/33824a13-453b-0636-4ec4-e19708aa934e/displayicon.png',
      video: 'https://valorant.dyn.riotcdn.net/x/videos/release-13.08/be0160a8-40c2-4542-e47c-ee9e7461a59c_default_universal.mp4',
      variants: ['Default (Blue Arc)', 'Green', 'Purple', 'Orange']
    }
  ];

  await db.batch(
    skinsList.map((s) => ({
      sql: insertOrUpdateSkinSql,
      args: [s.id, s.name, s.weapon, s.collection, s.tier, s.image, s.video, JSON.stringify(s.variants), now],
    }))
  );

  // 11. Mock listings and auction lots removed. Only VP packages and genuine user data retained.

  // 12. Seed Official VIB Advertisement Packages (non-Instagram channels, original pricing preserved)
  const standardPlans = [
    {
      id: 'ad-story-95',
      category: 'standard',
      name: 'WhatsApp Status Promotion',
      price: 95,
      description: '24-hour dedicated WhatsApp Status & broadcast showcase to reach active Valorant buyers across India.',
      badge: 'STARTER',
      display_order: 1,
      instagram_story: 1,
      instagram_post: 0,
      highlight_placement: 0,
      story_count: '1 Status Blast (24h)',
      website_listing: 0,
      inventory_editing: 0,
      promotion_duration: '24 Hours',
      buyer_assistance: 0,
      priority_placement: 0,
      dedicated_agent: 0,
      lifetime_guaranteed: 0,
      reach_estimate: 'VIB WhatsApp Status Network',
      placement_tag: 'WhatsApp Status (24h)',
      benefits: ['24-Hour WhatsApp Status Promotion', 'Shared across VIB Buyer Broadcasts', 'Direct Seller Contact Tag & Inquiry Link', 'Fast Queue Scheduling'],
    },
    {
      id: 'ad-story-highlight-150',
      category: 'standard',
      name: 'Status + Featured Highlight',
      price: 150,
      description: 'WhatsApp Status promotion plus permanent featured highlight placement for extended continuous buyer visibility.',
      badge: 'POPULAR',
      display_order: 2,
      instagram_story: 1,
      instagram_post: 0,
      highlight_placement: 1,
      story_count: '1 Status + Highlight',
      website_listing: 0,
      inventory_editing: 0,
      promotion_duration: 'Permanent Highlight',
      buyer_assistance: 0,
      priority_placement: 0,
      dedicated_agent: 0,
      lifetime_guaranteed: 0,
      reach_estimate: 'VIB Status & Highlight Viewers',
      placement_tag: 'WhatsApp Status + Highlight',
      benefits: ['24-Hour WhatsApp Status Blast', 'Permanent VIB Featured Highlight Slot', 'Saved in Curated Account Showcase', 'Extended Exposure to Active Buyers'],
    },
    {
      id: 'ad-post-210',
      category: 'standard',
      name: 'Channel Showcase Post Promotion',
      price: 210,
      description: 'Dedicated high-resolution channel post promotion across official VIB WhatsApp Channels and Community Feed.',
      badge: 'FEED FEATURE',
      display_order: 3,
      instagram_story: 0,
      instagram_post: 1,
      highlight_placement: 0,
      story_count: 'None',
      website_listing: 0,
      inventory_editing: 0,
      promotion_duration: 'Permanent Channel Post',
      buyer_assistance: 0,
      priority_placement: 0,
      dedicated_agent: 0,
      lifetime_guaranteed: 0,
      reach_estimate: 'VIB Channel & Community Feed',
      placement_tag: 'WhatsApp Channel Post',
      benefits: ['Dedicated High-Resolution Channel Post', 'Permanent Placement on VIB Buyer Feed', 'Broad Community & Channel Reach', 'Direct Seller Contact Included'],
    },
    {
      id: 'ad-post-2stories-315',
      category: 'standard',
      name: 'Channel Post + 2 Status Boosts',
      price: 315,
      description: 'Dedicated channel post plus 2 scheduled WhatsApp status boosts for maximum buyer reach and multi-touch visibility.',
      badge: 'BEST COMBO',
      display_order: 4,
      instagram_story: 1,
      instagram_post: 1,
      highlight_placement: 0,
      story_count: '2 Status Boosts',
      website_listing: 0,
      inventory_editing: 0,
      promotion_duration: 'Permanent Post + 2 Boosts',
      buyer_assistance: 0,
      priority_placement: 0,
      dedicated_agent: 0,
      lifetime_guaranteed: 0,
      reach_estimate: 'Multi-Touch VIB Broadcast',
      placement_tag: 'Channel Post + 2 Status Boosts',
      benefits: ['Dedicated Permanent Channel Post', '2 Free WhatsApp Status Boosts (24h each)', 'Multi-touch Buyer Retargeting', 'Direct Seller Contact & Inquiry Link'],
    },
    {
      id: 'ad-web-listing-420',
      category: 'standard',
      name: 'Public Community Website Listing only',
      price: 420,
      description: 'Permanent showcase on the VIB 2.0 public community website marketplace.',
      badge: 'WEB EXCLUSIVE',
      display_order: 5,
      instagram_story: 0,
      instagram_post: 0,
      highlight_placement: 0,
      story_count: 'None',
      website_listing: 1,
      inventory_editing: 0,
      promotion_duration: 'Active Website Listing',
      buyer_assistance: 0,
      priority_placement: 0,
      dedicated_agent: 0,
      lifetime_guaranteed: 0,
      reach_estimate: 'VIB Public Web Marketplace',
      placement_tag: 'Web Marketplace Showcase',
      benefits: ['Permanent VIB 2.0 Website Listing', 'Live Search, Filter & Tag Indexing', 'Full Inventory Showcase with Skin Badges', 'Direct Buyer Escrow Inquiry Button'],
    },
    {
      id: 'ad-post-6stories-edit-525',
      category: 'standard',
      name: 'Channel Post + 6 Status Blasts + Inventory Editing',
      price: 525,
      description: 'Channel post plus 6 recurring WhatsApp status blasts and professional graphic editing of your inventory showcase.',
      badge: 'HIGH CONVERSION',
      display_order: 6,
      instagram_story: 1,
      instagram_post: 1,
      highlight_placement: 0,
      story_count: '6 Status Blasts',
      website_listing: 0,
      inventory_editing: 1,
      promotion_duration: '14 Days Campaign',
      buyer_assistance: 1,
      priority_placement: 1,
      dedicated_agent: 0,
      lifetime_guaranteed: 0,
      reach_estimate: 'VIB Active Collector Network',
      placement_tag: 'Channel Post + 6 Blasts + Design',
      benefits: ['Dedicated Permanent Channel Post', '6 Scheduled Status Blasts Over 14 Days', 'Professional Graphic Editing of Inventory', 'Priority Queue Placement & Support'],
    },
    {
      id: 'ad-weekly-unlimited-1035',
      category: 'standard',
      name: 'Weekly Unlimited Status Blasts (once weekly) + Highlights + Inventory Editing + Public Community Website Listing',
      price: 1035,
      description: 'Weekly WhatsApp status blasts (once weekly until sold) + featured highlights + inventory editing + public community website listing.',
      badge: 'ALL-IN-ONE MAX',
      display_order: 7,
      instagram_story: 1,
      instagram_post: 1,
      highlight_placement: 1,
      story_count: 'Weekly Unlimited',
      website_listing: 1,
      inventory_editing: 1,
      promotion_duration: 'Weekly Until Sold',
      buyer_assistance: 1,
      priority_placement: 1,
      dedicated_agent: 1,
      lifetime_guaranteed: 1,
      reach_estimate: 'Full VIB Web & WhatsApp Ecosystem',
      placement_tag: 'Weekly Blasts + Highlights + Website',
      benefits: ['Weekly Status Pushes (Once Weekly Until Sold)', 'Permanent VIB Featured Highlight', 'Public Community Website Marketplace Listing', 'Professional Inventory Graphic Editing', 'Dedicated Buyer Inquiry Forwarding'],
    },
    {
      id: 'ad-trade-story-55',
      category: 'trade',
      name: 'Trade / Exchange Status Promotion (24 hours)',
      price: 55,
      description: '24-hour trade shoutout on official VIB WhatsApp Status & trade broadcast to find fast swap partners.',
      badge: 'FAST TRADE',
      display_order: 8,
      instagram_story: 1,
      instagram_post: 0,
      highlight_placement: 0,
      story_count: '1 Trade Status',
      website_listing: 0,
      inventory_editing: 0,
      promotion_duration: '24 Hours',
      buyer_assistance: 0,
      priority_placement: 0,
      dedicated_agent: 0,
      lifetime_guaranteed: 0,
      reach_estimate: 'VIB Trade & Swap Desk',
      placement_tag: 'Trade Status (24h)',
      benefits: ['24-Hour Dedicated Trade Status', 'Direct Seller Contact for Trade Offers', 'Reaches Weapon Skin Traders Across India', 'Escrow Coordination Option'],
    },
    {
      id: 'ad-trade-highlight-105',
      category: 'trade',
      name: 'Trade / Exchange Status + Highlight Placement',
      price: 105,
      description: 'Trade status broadcast plus permanent featured highlight placement for extended continuous trade exposure.',
      badge: 'TRADE HIGHLIGHT',
      display_order: 9,
      instagram_story: 1,
      instagram_post: 0,
      highlight_placement: 1,
      story_count: '1 Status + Highlight',
      website_listing: 0,
      inventory_editing: 0,
      promotion_duration: 'Permanent Trade Highlight',
      buyer_assistance: 1,
      priority_placement: 0,
      dedicated_agent: 0,
      lifetime_guaranteed: 0,
      reach_estimate: 'VIB Trade Highlight & Community',
      placement_tag: 'Trade Status + Highlight',
      benefits: ['24-Hour Trade Status Blast', 'Permanent VIB Trade Highlight Spot', 'Continuous Inquiries Until Trade Closed', 'Verified Middleman Escrow Support'],
    },
    {
      id: 'ad-premium-guaranteed-2050',
      category: 'premium',
      name: 'Premium Guaranteed Sale Plan',
      price: 2050,
      description: 'High-priority feature across VIB channels, dedicated agent, and active buyer matchmaking until sold.',
      badge: 'GUARANTEED SALE',
      display_order: 10,
      instagram_story: 1,
      instagram_post: 1,
      highlight_placement: 1,
      story_count: 'Unlimited Blasts',
      website_listing: 1,
      inventory_editing: 1,
      promotion_duration: 'Guaranteed Until Sold',
      buyer_assistance: 1,
      priority_placement: 1,
      dedicated_agent: 1,
      lifetime_guaranteed: 1,
      reach_estimate: 'VIB Priority Collector & Escrow Network',
      placement_tag: 'Full Priority Multi-Channel',
      benefits: ['Continuous Promotion Until Account Sells', 'Dedicated Senior VIB Sales Agent', 'Priority Multi-Status & Channel Campaigns', 'Public Community Website Listing with VIP Badge', 'Full Escrow & Verification Included'],
    },
    {
      id: 'ad-vip-luxury-3080',
      category: 'premium',
      name: 'VIP Luxury Promotion Plan',
      price: 3080,
      description: 'Elite promotion across Website, WhatsApp Channels, and Discord with unlimited pushes, VIP badge, and concierge handling.',
      badge: 'VIP LUXURY',
      display_order: 11,
      instagram_story: 1,
      instagram_post: 1,
      highlight_placement: 1,
      story_count: 'VIP Unlimited Push',
      website_listing: 1,
      inventory_editing: 1,
      promotion_duration: 'Full Concierge Until Sold',
      buyer_assistance: 1,
      priority_placement: 1,
      dedicated_agent: 1,
      lifetime_guaranteed: 1,
      reach_estimate: 'All VIB Official Channels (Web, WhatsApp, Discord)',
      placement_tag: 'VIP Luxury Omni-Channel',
      benefits: ['Multi-Platform Omni-Blast (Web, WhatsApp, Discord)', 'Unlimited Status Re-pushes & Channel Features', 'Senior Executive 1-on-1 Escrow Concierge', 'Professional 4K Graphic Showcase Edit', 'Top Featured Spot on Website Homepage & Market'],
    },
    {
      id: 'ad-bonus-free-18pct',
      category: 'bonus',
      name: 'VIB Bonus Plan — Free Community Listing (18% Service Fee After Sale)',
      price: 0,
      description: 'Free public community advertisement with zero upfront fee — 18% service fee charged only after a successful sale.',
      badge: '₹0 UPFRONT',
      display_order: 12,
      instagram_story: 0,
      instagram_post: 0,
      highlight_placement: 0,
      story_count: 'None',
      website_listing: 1,
      inventory_editing: 0,
      promotion_duration: 'Until Sold',
      buyer_assistance: 1,
      priority_placement: 0,
      dedicated_agent: 0,
      lifetime_guaranteed: 0,
      reach_estimate: 'VIB Public Community Marketplace',
      placement_tag: 'Web Listing (0 Advance)',
      benefits: ['100% Free Upfront - No Advance Payment', 'Permanent Public Community Website Listing', '18% Service Fee ONLY Deducted on Successful Sale', 'Zero Risk If Your Account Does Not Sell', 'VIB Safe Escrow Payout Protection'],
    },
  ];

  const adPlanCount = ((await db.prepare('SELECT COUNT(*) as count FROM advertisement_plans').get()) as any).count;
  if (adPlanCount === 0) {
    console.log('[Database] Seeding 12 authentic VIB advertisement plans...');
    const insertAdPlanSql = `
      INSERT OR REPLACE INTO advertisement_plans (
        id, category, name, price, description, badge, display_order, is_active,
        instagram_story, instagram_post, highlight_placement, story_count, website_listing,
        inventory_editing, promotion_duration, buyer_assistance, priority_placement,
        dedicated_agent, lifetime_guaranteed, benefits_json, reach_estimate, placement_tag,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await db.batch(
      standardPlans.map((p) => ({
        sql: insertAdPlanSql,
        args: [
          p.id,
          p.category,
          p.name,
          p.price,
          p.description,
          p.badge,
          p.display_order,
          1,
          p.instagram_story,
          p.instagram_post,
          p.highlight_placement,
          p.story_count,
          p.website_listing,
          p.inventory_editing,
          p.promotion_duration,
          p.buyer_assistance,
          p.priority_placement,
          p.dedicated_agent,
          p.lifetime_guaranteed,
          JSON.stringify(p.benefits),
          p.reach_estimate,
          p.placement_tag,
          now,
          now,
        ],
      }))
    );
  } else {
    // Non-destructively migrate legacy Instagram copy in existing rows while preserving Admin prices and edits
    const legacyPlanNames = new Set([
      'Instagram Story Promotion',
      'Story + Highlight',
      'Instagram Post Promotion',
      'Post + 2 Free Stories',
      'Post + 6 Stories + Inventory Editing',
      'Weekly Unlimited Stories (once weekly) + Highlights + Inventory Editing + Public Community Website Listing',
      'Story Promotion (24 hours)',
      'Story + Highlight Placement',
      'Free Public Community Advertisement (18% Service Fee After Sale)',
    ]);
    const existingAdRows = await db
      .prepare('SELECT id, name, description, story_count, benefits_json FROM advertisement_plans')
      .all<any>();
    const existingAdById = new Map(existingAdRows.map((r) => [r.id, r]));
    const migrateCopySql = `
      UPDATE advertisement_plans
      SET name = ?,
          description = ?,
          story_count = ?,
          promotion_duration = ?,
          benefits_json = ?,
          reach_estimate = COALESCE(reach_estimate, ?),
          placement_tag = COALESCE(placement_tag, ?),
          updated_at = ?
      WHERE id = ?
    `;
    const copyUpdates: Array<{ sql: string; args: any[] }> = [];
    for (const p of standardPlans) {
      const migrateRow = existingAdById.get(p.id);
      if (!migrateRow) continue;
      const blob = `${migrateRow.name || ''} ${migrateRow.description || ''} ${migrateRow.benefits_json || ''}`.toLowerCase();
      if (blob.includes('instagram') || blob.includes('insta,') || blob.includes('multi-story') || legacyPlanNames.has(migrateRow.name)) {
        copyUpdates.push({
          sql: migrateCopySql,
          args: [
            p.name,
            p.description,
            p.story_count,
            p.promotion_duration,
            JSON.stringify(p.benefits),
            p.reach_estimate,
            p.placement_tag,
            now,
            p.id,
          ],
        });
      }
    }
    if (copyUpdates.length > 0) {
      await db.batch(copyUpdates);
    }
  }

  // 13. Do not auto-seed demo auctions; auction lots must be created cleanly by staff.
  // The profile count is a cached aggregate. Repair it from persisted orders so
  // legacy/demo counts never appear as customer order history in CRM or dashboards.
  await db.prepare(`
    UPDATE profiles
    SET total_orders = (
      SELECT COUNT(*) FROM orders WHERE orders.user_id = profiles.user_id
    )
  `).run();
}

/**
 * Sync Official Valorant Skins from official API
 * Upserts custom skins, sets lightweight official images and streamed videos
 */
export async function syncOfficialValorantSkins(): Promise<number> {
  try {
    await ensureDbReady();
    const res = await fetch('https://valorant-api.com/v1/weapons/skins');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json.data || !Array.isArray(json.data)) return 0;

    const weaponsList = [
      'Vandal', 'Phantom', 'Operator', 'Sheriff', 'Ghost', 'Spectre',
      'Odin', 'Ares', 'Judge', 'Bucky', 'Frenzy', 'Classic',
      'Shorty', 'Stinger', 'Bulldog', 'Guardian', 'Marshal', 'Outlaw'
    ];

    function getWeapon(displayName: string, assetPath?: string): string {
      for (const w of weaponsList) {
        if (displayName.includes(w)) return w;
      }
      if (assetPath && assetPath.includes('Equippables/Melee')) return 'Melee';
      if (/Karambit|Blade|Dagger|Sword|Axe|Kunai|Katana|Bat|Hammer|Wand|Gauntlet|Fan|Knife|Claw|Scythe|Cane|Relic|Yaiba/i.test(displayName)) {
        return 'Melee';
      }
      return 'Weapon';
    }

    function getCollection(displayName: string, weapon: string): string {
      let col = displayName;
      if (weapon !== 'Weapon' && col.includes(weapon)) {
        col = col.replace(weapon, '').trim();
      }
      return col || 'Standard';
    }

    const insertOrReplaceSql = `
      INSERT OR REPLACE INTO skins (id, name, weapon, collection, tier, image_url, video_url, variants_json, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `;

    const now = new Date().toISOString();
    const skinStatements: Array<{ sql: string; args: any[] }> = [];

    for (const s of (json.data || [])) {
      if (!s.displayName || s.displayName.startsWith('Standard') || s.displayName.startsWith('Random') || !s.displayIcon) {
        continue;
      }

      const weapon = getWeapon(s.displayName, s.assetPath);
      const collection = getCollection(s.displayName, weapon);
      const video = (s.levels && Array.isArray(s.levels))
        ? (s.levels.filter((l: any) => l.streamedVideo).pop()?.streamedVideo || null)
        : null;

      const variants = (s.chromas && Array.isArray(s.chromas))
        ? s.chromas.map((c: any) => ({
            name: c.displayName,
            icon: c.displayIcon || c.fullRender || null,
            video: c.streamedVideo || null
          }))
        : [];

      skinStatements.push({
        sql: insertOrReplaceSql,
        args: [
          s.uuid,
          s.displayName,
          weapon,
          collection,
          s.contentTierUuid ? 'Premium' : 'Standard',
          s.displayIcon,
          video,
          JSON.stringify(variants),
          now
        ],
      });
    }

    const chunkSize = 100;
    for (let i = 0; i < skinStatements.length; i += chunkSize) {
      await db.batch(skinStatements.slice(i, i + chunkSize));
    }

    console.log(`[Database] Synced ${skinStatements.length} official Valorant skins with real API images and upgrade clips.`);
    return skinStatements.length;
  } catch (err: any) {
    console.warn('[Database] Could not sync skins from valorant-api.com:', err.message);
    return 0;
  }
}
