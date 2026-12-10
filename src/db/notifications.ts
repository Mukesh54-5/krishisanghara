import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { Response } from 'express';
import { desc, eq } from 'drizzle-orm';
import * as webpushNs from 'web-push';
import { createPool, db } from './index.ts';
import { INITIAL_SCHEMES } from './seedData.ts';
import { pushSubscriptions, schemeNotifications, schemes, userNotificationStates } from './schema.ts';
import { getSupabaseAdmin } from '../lib/supabaseAdmin.ts';

const webpush = (
  (webpushNs as unknown as { default?: typeof import('web-push') }).default || webpushNs
) as typeof import('web-push');

export type SchemeNotificationEventType = 'created' | 'updated';

export interface NotificationSchemeInput {
  id?: number | null;
  slug: string;
  name: string;
  shortName: string;
  governmentLevel?: string;
  stateName?: string;
  category?: string;
  overview: string;
  benefits: string;
  eligibilitySummary?: string;
  officialUrl?: string;
  lastVerifiedDate: string;
  isPopular?: boolean;
}

export interface ServerSchemeNotificationItem {
  id: number;
  eventKey: string;
  schemeId: number | null;
  schemeSlug: string;
  schemeName: string;
  eventType: SchemeNotificationEventType;
  announcementDate: string;
  description: string;
  createdAt: string;
  isRead: boolean;
}

const sseClients = new Set<Response>();
let tablesEnsuredPromise: Promise<void> | null = null;
let memoryFallbackUntil = 0;

function isMemoryFallbackActive(): boolean {
  return Date.now() < memoryFallbackUntil;
}

function activateMemoryFallback(): void {
  memoryFallbackUntil = Date.now() + 15_000;
}

interface FallbackNotificationRow {
  id: number;
  eventKey: string;
  schemeId: number | null;
  schemeSlug: string;
  schemeName: string;
  eventType: SchemeNotificationEventType;
  announcementDate: string;
  description: string;
  createdAt: string;
}

interface FallbackUserStateRow {
  isRead: boolean;
  isDismissed: boolean;
}

export interface PushSubscriptionInput {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

interface StoredPushSubscriptionRow {
  endpoint: string;
  p256dh: string;
  auth: string;
  userId: number | null;
  userAgent: string | null;
  updatedAt: string;
}

const fallbackNotifications: FallbackNotificationRow[] = [];
const fallbackNotificationKeys = new Set<string>();
const fallbackUserStates = new Map<number, Map<string, FallbackUserStateRow>>();
const fallbackPushSubscriptions = new Map<string, StoredPushSubscriptionRow>();
let fallbackSeq = 1;
let fallbackStoreLoaded = false;

const FALLBACK_STORE_PATH = path.join(os.tmpdir(), 'krishi-notifications-store-v1.json');

interface PersistedFallbackStore {
  seq: number;
  notifications: FallbackNotificationRow[];
  userStates: Record<string, Record<string, FallbackUserStateRow>>;
  pushSubscriptions?: StoredPushSubscriptionRow[];
}

function loadFallbackStoreFromDisk(): void {
  if (fallbackStoreLoaded) return;
  fallbackStoreLoaded = true;
  if (process.env.NODE_ENV === 'test') return;
  try {
    if (!fs.existsSync(FALLBACK_STORE_PATH)) return;
    const raw = fs.readFileSync(FALLBACK_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedFallbackStore>;
    if (Array.isArray(parsed.notifications)) {
      for (const n of parsed.notifications) {
        if (!n?.eventKey || fallbackNotificationKeys.has(n.eventKey)) continue;
        fallbackNotificationKeys.add(n.eventKey);
        fallbackNotifications.push(n);
      }
    }
    if (typeof parsed.seq === 'number' && parsed.seq > fallbackSeq) {
      fallbackSeq = parsed.seq;
    } else if (fallbackNotifications.length > 0) {
      fallbackSeq = Math.max(...fallbackNotifications.map((n) => n.id || 0), 0) + 1;
    }
    if (parsed.userStates && typeof parsed.userStates === 'object') {
      for (const [uidStr, mapObj] of Object.entries(parsed.userStates)) {
        const uid = Number(uidStr);
        if (!Number.isFinite(uid) || !mapObj || typeof mapObj !== 'object') continue;
        const userMap = new Map<string, FallbackUserStateRow>();
        for (const [eventKey, st] of Object.entries(mapObj)) {
          if (st && typeof st === 'object') {
            userMap.set(eventKey, {
              isRead: Boolean(st.isRead),
              isDismissed: Boolean(st.isDismissed),
            });
          }
        }
        fallbackUserStates.set(uid, userMap);
      }
    }
    if (Array.isArray(parsed.pushSubscriptions)) {
      for (const sub of parsed.pushSubscriptions) {
        if (sub?.endpoint && sub.p256dh && sub.auth) {
          fallbackPushSubscriptions.set(sub.endpoint, sub);
        }
      }
    }
  } catch {
    // Ignore malformed disk cache
  }
}

function saveFallbackStoreToDisk(): void {
  if (process.env.NODE_ENV === 'test') return;
  try {
    const userStatesObj: Record<string, Record<string, FallbackUserStateRow>> = {};
    for (const [uid, map] of fallbackUserStates.entries()) {
      userStatesObj[String(uid)] = Object.fromEntries(map.entries());
    }
    const payload: PersistedFallbackStore = {
      seq: fallbackSeq,
      notifications: fallbackNotifications.slice(0, 200),
      userStates: userStatesObj,
      pushSubscriptions: Array.from(fallbackPushSubscriptions.values()).slice(-500),
    };
    fs.writeFileSync(FALLBACK_STORE_PATH, JSON.stringify(payload), 'utf8');
  } catch {
    // Ignore read-only filesystem errors
  }
}

const CANONICAL_SCHEME_SIGNATURES = new Map<string, string>(
  INITIAL_SCHEMES.map((s) => [
    s.slug,
    crypto
      .createHash('sha256')
      .update(
        JSON.stringify({
          name: (s.name || '').trim(),
          shortName: (s.shortName || '').trim(),
          governmentLevel: (s.governmentLevel || '').trim(),
          stateName: (s.stateName || '').trim(),
          category: (s.category || '').trim(),
          overview: (s.overview || '').trim(),
          benefits: (s.benefits || '').trim(),
          eligibilitySummary: (s.eligibilitySummary || '').trim(),
          officialUrl: (s.officialUrl || '').trim(),
          lastVerifiedDate: (s.lastVerifiedDate || '').trim(),
          isPopular: Boolean(s.isPopular),
        })
      )
      .digest('hex')
      .slice(0, 12),
  ])
);

function isMissingTableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  const lower = msg.toLowerCase();
  return (
    lower.includes('scheme_notifications') ||
    lower.includes('user_notification_states') ||
    lower.includes('push_subscriptions') ||
    lower.includes('does not exist') ||
    lower.includes('could not find the table') ||
    lower.includes('relation')
  );
}

export function buildShortNotificationDescription(
  input: Pick<NotificationSchemeInput, 'benefits' | 'overview'>,
  maxLength = 155
): string {
  const primary = (input.benefits || '').trim();
  const fallback = (input.overview || '').trim();
  const source = primary.length >= 24 ? primary : fallback || primary;
  const normalized = source.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  const sliced = normalized.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = lastSpace > 60 ? sliced.slice(0, lastSpace) : sliced;
  return `${trimmed.replace(/[.,;:\s]+$/, '')}…`;
}

export function computeSchemeContentSignature(input: NotificationSchemeInput): string {
  const canonical = JSON.stringify({
    name: (input.name || '').trim(),
    shortName: (input.shortName || '').trim(),
    governmentLevel: (input.governmentLevel || '').trim(),
    stateName: (input.stateName || '').trim(),
    category: (input.category || '').trim(),
    overview: (input.overview || '').trim(),
    benefits: (input.benefits || '').trim(),
    eligibilitySummary: (input.eligibilitySummary || '').trim(),
    officialUrl: (input.officialUrl || '').trim(),
    lastVerifiedDate: (input.lastVerifiedDate || '').trim(),
    isPopular: Boolean(input.isPopular),
  });
  return crypto.createHash('sha256').update(canonical).digest('hex').slice(0, 12);
}

export function buildSchemeEventKey(
  slug: string,
  eventType: SchemeNotificationEventType,
  signature?: string
): string {
  if (eventType === 'created') {
    return `created:${slug}`;
  }
  return `updated:${slug}:${signature || 'rev'}`;
}

export async function ensureNotificationTables(): Promise<void> {
  if (tablesEnsuredPromise) {
    return tablesEnsuredPromise;
  }
  tablesEnsuredPromise = (async () => {
    const pool = createPool();
    if (!pool) return;
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS scheme_notifications (
          id SERIAL PRIMARY KEY,
          event_key TEXT NOT NULL UNIQUE,
          scheme_id INTEGER REFERENCES schemes(id) ON DELETE CASCADE,
          scheme_slug TEXT NOT NULL,
          scheme_name TEXT NOT NULL,
          event_type TEXT NOT NULL,
          announcement_date TEXT NOT NULL,
          description TEXT NOT NULL,
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS user_notification_states (
          id SERIAL PRIMARY KEY,
          state_key TEXT NOT NULL UNIQUE,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          event_key TEXT NOT NULL,
          is_read BOOLEAN NOT NULL DEFAULT FALSE,
          is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
          read_at TIMESTAMP,
          dismissed_at TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS push_subscriptions (
          id SERIAL PRIMARY KEY,
          endpoint TEXT NOT NULL UNIQUE,
          p256dh TEXT NOT NULL,
          auth TEXT NOT NULL,
          user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
          user_agent TEXT,
          created_at TIMESTAMP NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMP NOT NULL DEFAULT NOW()
        );
      `);
    } catch (err) {
      console.warn('[Notifications] SQL table auto-creation skipped:', err);
    }
  })();
  return tablesEnsuredPromise;
}

let vapidConfiguredForKeyPair: string | null = null;

function normalizeVapidSubject(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'mailto:notifications@krishisangrah.org';
  if (trimmed.startsWith('mailto:') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return `mailto:${trimmed}`;
  }
  return 'mailto:notifications@krishisangrah.org';
}

function readVapidServerConfig(): {
  publicKey: string;
  privateKey: string;
  subject: string;
} | null {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = normalizeVapidSubject(process.env.VAPID_SUBJECT || '');
  if (!publicKey || !privateKey) {
    return null;
  }
  return { publicKey, privateKey, subject };
}

function ensureWebPushConfigured(): boolean {
  const cfg = readVapidServerConfig();
  if (!cfg) return false;
  const fingerprint = `${cfg.subject}|${cfg.publicKey}`;
  if (vapidConfiguredForKeyPair === fingerprint) {
    return true;
  }
  try {
    webpush.setVapidDetails(cfg.subject, cfg.publicKey, cfg.privateKey);
    vapidConfiguredForKeyPair = fingerprint;
    return true;
  } catch (err) {
    console.warn('[WebPush] Invalid VAPID configuration:', err instanceof Error ? err.message : String(err));
    return false;
  }
}

export function getPublicVapidKey(): string | null {
  const cfg = readVapidServerConfig();
  if (!cfg || !ensureWebPushConfigured()) return null;
  return cfg.publicKey;
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  if (/^10\./.test(lower) || /^192\.168\./.test(lower) || /^169\.254\./.test(lower)) {
    return true;
  }
  const m172 = lower.match(/^172\.(\d+)\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

export function validatePushSubscriptionInput(
  raw: unknown
): PushSubscriptionInput | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  const endpoint = typeof obj.endpoint === 'string' ? obj.endpoint.trim() : '';
  const p256dh = typeof obj.keys?.p256dh === 'string' ? obj.keys.p256dh.trim() : '';
  const auth = typeof obj.keys?.auth === 'string' ? obj.keys.auth.trim() : '';

  if (!endpoint || endpoint.length > 2000 || !p256dh || !auth || p256dh.length > 512 || auth.length > 512) {
    return null;
  }
  try {
    const parsed = new URL(endpoint);
    if (parsed.protocol !== 'https:') return null;
    if (isPrivateOrLocalHostname(parsed.hostname)) return null;
  } catch {
    return null;
  }
  return {
    endpoint,
    keys: { p256dh, auth },
  };
}

export async function savePushSubscription(params: {
  subscription: PushSubscriptionInput;
  userId?: number | null;
  userAgent?: string | null;
}): Promise<void> {
  await ensureNotificationTables();
  const { endpoint, keys } = params.subscription;
  const nowIso = new Date().toISOString();
  const ua = params.userAgent ? params.userAgent.slice(0, 300) : null;
  let persistedPrimary = false;

  const supabaseAdmin = getSupabaseAdmin();
  if (supabaseAdmin) {
    try {
      let resolvedUserId = params.userId ?? null;
      if (resolvedUserId === null) {
        const { data: existingRow } = await supabaseAdmin
          .from('push_subscriptions')
          .select('user_id')
          .eq('endpoint', endpoint)
          .maybeSingle();
        if (existingRow && typeof existingRow.user_id === 'number') {
          resolvedUserId = existingRow.user_id;
        }
      }

      const { error } = await supabaseAdmin.from('push_subscriptions').upsert(
        {
          endpoint,
          p256dh: keys.p256dh,
          auth: keys.auth,
          user_id: resolvedUserId,
          user_agent: ua,
          updated_at: nowIso,
        },
        { onConflict: 'endpoint' }
      );

      if (!error) {
        persistedPrimary = true;
      } else if (isMissingTableError(error.message)) {
        console.warn(
          '[WebPush] Supabase table public.push_subscriptions not found — run supabase_schema.sql in Supabase SQL Editor.'
        );
      } else {
        console.warn('[WebPush] Supabase save subscription skipped:', error.message);
      }
    } catch (err) {
      console.warn(
        '[WebPush] Supabase save subscription failed:',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  const pool = createPool();
  if (!persistedPrimary && pool) {
    try {
      await pool.query(
        `
          INSERT INTO push_subscriptions (endpoint, p256dh, auth, user_id, user_agent, updated_at)
          VALUES ($1, $2, $3, $4, $5, NOW())
          ON CONFLICT (endpoint) DO UPDATE SET
            p256dh = EXCLUDED.p256dh,
            auth = EXCLUDED.auth,
            user_id = COALESCE(EXCLUDED.user_id, push_subscriptions.user_id),
            user_agent = COALESCE(EXCLUDED.user_agent, push_subscriptions.user_agent),
            updated_at = NOW();
        `,
        [endpoint, keys.p256dh, keys.auth, params.userId ?? null, ua]
      );
      persistedPrimary = true;
    } catch (err) {
      console.warn(
        '[WebPush] SQL save subscription skipped:',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  if (!persistedPrimary && !supabaseAdmin && !pool) {
    try {
      await db
        .insert(pushSubscriptions)
        .values({
          endpoint,
          p256dh: keys.p256dh,
          auth: keys.auth,
          userId: params.userId ?? null,
          userAgent: ua,
        })
        .onConflictDoUpdate({
          target: pushSubscriptions.endpoint,
          set: {
            p256dh: keys.p256dh,
            auth: keys.auth,
            ...(params.userId != null ? { userId: params.userId } : {}),
            ...(ua ? { userAgent: ua } : {}),
            updatedAt: new Date(),
          },
        });
      persistedPrimary = true;
    } catch {
      // Fall back to local store below
    }
  }

  if (persistedPrimary) return;

  loadFallbackStoreFromDisk();
  fallbackPushSubscriptions.set(endpoint, {
    endpoint,
    p256dh: keys.p256dh,
    auth: keys.auth,
    userId: params.userId ?? null,
    userAgent: ua,
    updatedAt: nowIso,
  });
  saveFallbackStoreToDisk();
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  const clean = endpoint.trim();
  if (!clean) return;
  await ensureNotificationTables();

  loadFallbackStoreFromDisk();
  if (fallbackPushSubscriptions.delete(clean)) {
    saveFallbackStoreToDisk();
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (supabaseAdmin) {
    try {
      const { error } = await supabaseAdmin
        .from('push_subscriptions')
        .delete()
        .eq('endpoint', clean);
      if (error && !isMissingTableError(error.message)) {
        console.warn('[WebPush] Supabase delete subscription skipped:', error.message);
      }
    } catch (err) {
      console.warn(
        '[WebPush] Supabase delete subscription failed:',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  const pool = createPool();
  if (pool) {
    try {
      await pool.query(`DELETE FROM push_subscriptions WHERE endpoint = $1;`, [clean]);
    } catch (err) {
      console.warn(
        '[WebPush] SQL delete subscription skipped:',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  if (!supabaseAdmin && !pool) {
    try {
      await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, clean));
    } catch {
      // Ignore fallback delete error
    }
  }
}

async function listPushSubscriptions(): Promise<PushSubscriptionInput[]> {
  await ensureNotificationTables();
  const byEndpoint = new Map<string, PushSubscriptionInput>();

  const supabaseAdmin = getSupabaseAdmin();
  if (supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from('push_subscriptions')
        .select('endpoint, p256dh, auth')
        .order('updated_at', { ascending: false })
        .limit(1000);
      if (!error && Array.isArray(data)) {
        for (const row of data) {
          if (row.endpoint && row.p256dh && row.auth) {
            byEndpoint.set(String(row.endpoint), {
              endpoint: String(row.endpoint),
              keys: { p256dh: String(row.p256dh), auth: String(row.auth) },
            });
          }
        }
        return Array.from(byEndpoint.values());
      } else if (error && !isMissingTableError(error.message)) {
        console.warn('[WebPush] Supabase list subscriptions skipped:', error.message);
      }
    } catch {
      // Fall through to SQL/fallback
    }
  }

  const pool = createPool();
  if (pool) {
    try {
      const result = await pool.query<{ endpoint: string; p256dh: string; auth: string }>(
        `SELECT endpoint, p256dh, auth FROM push_subscriptions ORDER BY updated_at DESC LIMIT 1000;`
      );
      for (const row of result.rows) {
        if (row.endpoint && row.p256dh && row.auth && !byEndpoint.has(row.endpoint)) {
          byEndpoint.set(row.endpoint, {
            endpoint: row.endpoint,
            keys: { p256dh: row.p256dh, auth: row.auth },
          });
        }
      }
      return Array.from(byEndpoint.values());
    } catch {
      // Fall back to local store below
    }
  }

  if (!supabaseAdmin && !pool) {
    try {
      const rows = await db
        .select({
          endpoint: pushSubscriptions.endpoint,
          p256dh: pushSubscriptions.p256dh,
          auth: pushSubscriptions.auth,
        })
        .from(pushSubscriptions);
      for (const row of rows) {
        if (row.endpoint && row.p256dh && row.auth && !byEndpoint.has(row.endpoint)) {
          byEndpoint.set(row.endpoint, {
            endpoint: row.endpoint,
            keys: { p256dh: row.p256dh, auth: row.auth },
          });
        }
      }
    } catch {
      // Fall back to disk cache below
    }
  }

  loadFallbackStoreFromDisk();
  for (const row of fallbackPushSubscriptions.values()) {
    if (!byEndpoint.has(row.endpoint)) {
      byEndpoint.set(row.endpoint, {
        endpoint: row.endpoint,
        keys: { p256dh: row.p256dh, auth: row.auth },
      });
    }
  }

  return Array.from(byEndpoint.values());
}

export interface WebPushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  eventKey?: string;
  schemeSlug?: string;
  eventType?: SchemeNotificationEventType;
  announcementDate?: string;
}

export async function sendWebPushToAllSubscribers(
  payload: WebPushPayload
): Promise<{ sent: number; failed: number; removed: number }> {
  if (!ensureWebPushConfigured()) {
    return { sent: 0, failed: 0, removed: 0 };
  }
  const subscriptions = await listPushSubscriptions();
  if (subscriptions.length === 0) {
    return { sent: 0, failed: 0, removed: 0 };
  }

  const serializedPayload = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;
  let removed = 0;

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(sub, serializedPayload, { TTL: 86400 });
        sent += 1;
      } catch (err: unknown) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          removed += 1;
          await removePushSubscription(sub.endpoint);
        } else {
          failed += 1;
        }
      }
    })
  );

  return { sent, failed, removed };
}

export function registerNotificationSseClient(res: Response): () => void {
  sseClients.add(res);
  return () => {
    sseClients.delete(res);
  };
}

export function broadcastSchemeNotification(notification: ServerSchemeNotificationItem): void {
  if (sseClients.size > 0) {
    const payload = `event: scheme_notification\ndata: ${JSON.stringify(notification)}\n\n`;
    for (const client of sseClients) {
      try {
        if (!client.writableEnded) {
          client.write(payload);
        } else {
          sseClients.delete(client);
        }
      } catch {
        sseClients.delete(client);
      }
    }
  }

  const titlePrefix =
    notification.eventType === 'updated' ? 'Scheme Updated' : 'New Scheme Added';
  void sendWebPushToAllSubscribers({
    title: `${titlePrefix}: ${notification.schemeName}`,
    body: `${notification.announcementDate} — ${notification.description}`,
    url: notification.schemeSlug ? `/schemes/${notification.schemeSlug}` : '/schemes',
    tag: notification.eventKey,
    eventKey: notification.eventKey,
    schemeSlug: notification.schemeSlug,
    eventType: notification.eventType,
    announcementDate: notification.announcementDate,
  }).catch(() => {
    // Non-fatal push dispatch failure
  });
}

async function ensureFallbackSeeded(targetDb = db): Promise<void> {
  loadFallbackStoreFromDisk();
  const schemeRows = await targetDb.select().from(schemes);
  let mutated = false;

  if (fallbackNotifications.length === 0) {
    const sorted = [...schemeRows].sort((a, b) => {
      const dateCmp = String(b.lastVerifiedDate).localeCompare(String(a.lastVerifiedDate));
      if (dateCmp !== 0) return dateCmp;
      return Number(b.isPopular) - Number(a.isPopular) || b.id - a.id;
    });
    for (const s of sorted.slice(0, 8)) {
      const eventKey = buildSchemeEventKey(s.slug, 'created');
      if (fallbackNotificationKeys.has(eventKey)) continue;
      fallbackNotificationKeys.add(eventKey);
      fallbackNotifications.push({
        id: fallbackSeq++,
        eventKey,
        schemeId: s.id,
        schemeSlug: s.slug,
        schemeName: s.name,
        eventType: 'created',
        announcementDate: s.lastVerifiedDate || new Date().toISOString().slice(0, 10),
        description: buildShortNotificationDescription(s),
        createdAt: new Date().toISOString(),
      });
      mutated = true;
    }
  }

  // Sync any newly added or modified schemes in persistent schemes table
  for (const s of schemeRows) {
    const canonicalSig = CANONICAL_SCHEME_SIGNATURES.get(s.slug);
    if (!canonicalSig) {
      const createdKey = buildSchemeEventKey(s.slug, 'created');
      if (!fallbackNotificationKeys.has(createdKey)) {
        fallbackNotificationKeys.add(createdKey);
        fallbackNotifications.unshift({
          id: fallbackSeq++,
          eventKey: createdKey,
          schemeId: s.id,
          schemeSlug: s.slug,
          schemeName: s.name,
          eventType: 'created',
          announcementDate: s.lastVerifiedDate || new Date().toISOString().slice(0, 10),
          description: buildShortNotificationDescription(s),
          createdAt: new Date().toISOString(),
        });
        mutated = true;
      }
    } else {
      const currentSig = computeSchemeContentSignature(s);
      if (currentSig !== canonicalSig) {
        const updatedKey = buildSchemeEventKey(s.slug, 'updated', currentSig);
        if (!fallbackNotificationKeys.has(updatedKey)) {
          fallbackNotificationKeys.add(updatedKey);
          fallbackNotifications.unshift({
            id: fallbackSeq++,
            eventKey: updatedKey,
            schemeId: s.id,
            schemeSlug: s.slug,
            schemeName: s.name,
            eventType: 'updated',
            announcementDate: s.lastVerifiedDate || new Date().toISOString().slice(0, 10),
            description: buildShortNotificationDescription(s),
            createdAt: new Date().toISOString(),
          });
          mutated = true;
        }
      }
    }
  }

  // Remove orphaned fallback entries whose scheme was deleted from schemes table
  const liveSlugs = new Set(schemeRows.map((s) => s.slug));
  for (let i = fallbackNotifications.length - 1; i >= 0; i--) {
    const item = fallbackNotifications[i];
    if (item && !liveSlugs.has(item.schemeSlug)) {
      fallbackNotificationKeys.delete(item.eventKey);
      fallbackNotifications.splice(i, 1);
      mutated = true;
    }
  }

  if (mutated) {
    saveFallbackStoreToDisk();
  }
}

export async function seedBaselineSchemeNotifications(targetDb = db): Promise<void> {
  await ensureNotificationTables();
  if (isMemoryFallbackActive()) {
    await ensureFallbackSeeded(targetDb);
    return;
  }
  try {
    const existing = await targetDb
      .select({ id: schemeNotifications.id })
      .from(schemeNotifications)
      .limit(1);
    if (existing.length > 0) return;

    const allSchemes = await targetDb.select().from(schemes);
    if (allSchemes.length === 0) return;

    const baseline = [...allSchemes]
      .sort((a, b) => {
        const dateCmp = String(b.lastVerifiedDate).localeCompare(String(a.lastVerifiedDate));
        if (dateCmp !== 0) return dateCmp;
        return Number(b.isPopular) - Number(a.isPopular) || a.id - b.id;
      })
      .slice(0, 8);

    const rowsToInsert = baseline.map((s) => ({
      eventKey: buildSchemeEventKey(s.slug, 'created'),
      schemeId: s.id,
      schemeSlug: s.slug,
      schemeName: s.name,
      eventType: 'created' as const,
      announcementDate: s.lastVerifiedDate || new Date().toISOString().slice(0, 10),
      description: buildShortNotificationDescription(s),
    }));

    await targetDb
      .insert(schemeNotifications)
      .values(rowsToInsert)
      .onConflictDoNothing({ target: schemeNotifications.eventKey });
  } catch (err) {
    if (isMissingTableError(err)) {
      activateMemoryFallback();
      await ensureFallbackSeeded(targetDb);
      return;
    }
    throw err;
  }
}

export async function recordSchemeNotification(params: {
  targetDb?: typeof db;
  scheme: NotificationSchemeInput;
  eventType: SchemeNotificationEventType;
  announcementDate?: string;
  broadcast?: boolean;
}): Promise<ServerSchemeNotificationItem | null> {
  const targetDb = params.targetDb ?? db;
  await ensureNotificationTables();

  const signature =
    params.eventType === 'updated' ? computeSchemeContentSignature(params.scheme) : undefined;
  const eventKey = buildSchemeEventKey(params.scheme.slug, params.eventType, signature);
  const announcementDate =
    (params.announcementDate || params.scheme.lastVerifiedDate || '').trim() ||
    new Date().toISOString().slice(0, 10);
  const description = buildShortNotificationDescription(params.scheme);

  const serialize = (row: {
    id: number;
    eventKey: string;
    schemeId: number | null;
    schemeSlug: string;
    schemeName: string;
    eventType: string;
    announcementDate: string;
    description: string;
    createdAt: Date | string;
  }): ServerSchemeNotificationItem => ({
    id: row.id,
    eventKey: row.eventKey,
    schemeId: row.schemeId ?? null,
    schemeSlug: row.schemeSlug,
    schemeName: row.schemeName,
    eventType: row.eventType === 'updated' ? 'updated' : 'created',
    announcementDate: row.announcementDate,
    description: row.description,
    createdAt:
      row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
    isRead: false,
  });

  if (isMemoryFallbackActive()) {
    await ensureFallbackSeeded(targetDb);
    if (fallbackNotificationKeys.has(eventKey)) {
      return null;
    }
    fallbackNotificationKeys.add(eventKey);
    const created: FallbackNotificationRow = {
      id: fallbackSeq++,
      eventKey,
      schemeId: params.scheme.id ?? null,
      schemeSlug: params.scheme.slug,
      schemeName: params.scheme.name,
      eventType: params.eventType,
      announcementDate,
      description,
      createdAt: new Date().toISOString(),
    };
    fallbackNotifications.unshift(created);
    saveFallbackStoreToDisk();
    const serialized = serialize(created);
    if (params.broadcast) {
      broadcastSchemeNotification(serialized);
    }
    return serialized;
  }

  try {
    const existing = await targetDb
      .select({ id: schemeNotifications.id })
      .from(schemeNotifications)
      .where(eq(schemeNotifications.eventKey, eventKey))
      .limit(1);

    if (existing.length > 0) {
      return null;
    }

    const [inserted] = await targetDb
      .insert(schemeNotifications)
      .values({
        eventKey,
        schemeId: params.scheme.id ?? null,
        schemeSlug: params.scheme.slug,
        schemeName: params.scheme.name,
        eventType: params.eventType,
        announcementDate,
        description,
      })
      .onConflictDoNothing({ target: schemeNotifications.eventKey })
      .returning();

    if (!inserted) {
      return null;
    }

    const serialized = serialize(inserted);
    if (params.broadcast) {
      broadcastSchemeNotification(serialized);
    }
    return serialized;
  } catch (err) {
    if (isMissingTableError(err)) {
      activateMemoryFallback();
      return recordSchemeNotification(params);
    }
    throw err;
  }
}

export async function listNotificationsForUser(
  targetDb = db,
  userId?: number | null
): Promise<{
  notifications: ServerSchemeNotificationItem[];
  unreadCount: number;
}> {
  await ensureNotificationTables();

  let rawNotifications: Array<{
    id: number;
    eventKey: string;
    schemeId: number | null;
    schemeSlug: string;
    schemeName: string;
    eventType: string;
    announcementDate: string;
    description: string;
    createdAt: Date | string;
  }> = [];

  const userStates = new Map<string, { isRead: boolean; isDismissed: boolean }>();

  if (isMemoryFallbackActive()) {
    await ensureFallbackSeeded(targetDb);
    rawNotifications = [...fallbackNotifications];
    if (userId) {
      const states = fallbackUserStates.get(userId);
      if (states) {
        for (const [k, v] of states.entries()) {
          userStates.set(k, v);
        }
      }
    }
  } else {
    try {
      rawNotifications = await targetDb
        .select()
        .from(schemeNotifications)
        .orderBy(desc(schemeNotifications.id));

      if (rawNotifications.length === 0) {
        await seedBaselineSchemeNotifications(targetDb);
        if (isMemoryFallbackActive()) {
          return listNotificationsForUser(targetDb, userId);
        }
        rawNotifications = await targetDb
          .select()
          .from(schemeNotifications)
          .orderBy(desc(schemeNotifications.id));
      }

      if (userId) {
        const states = await targetDb
          .select()
          .from(userNotificationStates)
          .where(eq(userNotificationStates.userId, userId));
        for (const st of states) {
          userStates.set(st.eventKey, {
            isRead: Boolean(st.isRead),
            isDismissed: Boolean(st.isDismissed),
          });
        }
      }
    } catch (err) {
      if (isMissingTableError(err)) {
        activateMemoryFallback();
        return listNotificationsForUser(targetDb, userId);
      }
      throw err;
    }
  }

  // Sort newest first by createdAt/id, deduplicate defensively by eventKey
  const sorted = [...rawNotifications].sort((a, b) => {
    const aTime = new Date(a.createdAt).getTime() || 0;
    const bTime = new Date(b.createdAt).getTime() || 0;
    if (bTime !== aTime) return bTime - aTime;
    const dateCmp = String(b.announcementDate).localeCompare(String(a.announcementDate));
    if (dateCmp !== 0) return dateCmp;
    return b.id - a.id;
  });

  const seenKeys = new Set<string>();
  const items: ServerSchemeNotificationItem[] = [];
  let unreadCount = 0;

  for (const row of sorted) {
    if (seenKeys.has(row.eventKey)) continue;
    seenKeys.add(row.eventKey);

    const state = userStates.get(row.eventKey);
    if (state?.isDismissed) continue;

    const isRead = Boolean(state?.isRead);
    if (!isRead) unreadCount += 1;

    items.push({
      id: row.id,
      eventKey: row.eventKey,
      schemeId: row.schemeId ?? null,
      schemeSlug: row.schemeSlug,
      schemeName: row.schemeName,
      eventType: row.eventType === 'updated' ? 'updated' : 'created',
      announcementDate: row.announcementDate,
      description: row.description,
      createdAt:
        row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
      isRead,
    });
  }

  return { notifications: items, unreadCount };
}

async function upsertUserState(
  targetDb: typeof db,
  userId: number,
  eventKey: string,
  patch: { isRead?: boolean; isDismissed?: boolean }
): Promise<void> {
  await ensureNotificationTables();
  const stateKey = `${userId}:${eventKey}`;
  const now = new Date();

  if (isMemoryFallbackActive()) {
    loadFallbackStoreFromDisk();
    let map = fallbackUserStates.get(userId);
    if (!map) {
      map = new Map();
      fallbackUserStates.set(userId, map);
    }
    const current = map.get(eventKey) ?? { isRead: false, isDismissed: false };
    map.set(eventKey, {
      isRead: patch.isRead !== undefined ? patch.isRead : current.isRead,
      isDismissed: patch.isDismissed !== undefined ? patch.isDismissed : current.isDismissed,
    });
    saveFallbackStoreToDisk();
    return;
  }

  try {
    const existingRows = await targetDb
      .select()
      .from(userNotificationStates)
      .where(eq(userNotificationStates.stateKey, stateKey))
      .limit(1);

    if (existingRows.length > 0) {
      const existing = existingRows[0];
      await targetDb
        .update(userNotificationStates)
        .set({
          ...(patch.isRead !== undefined
            ? { isRead: patch.isRead, readAt: patch.isRead ? now : null }
            : {}),
          ...(patch.isDismissed !== undefined
            ? { isDismissed: patch.isDismissed, dismissedAt: patch.isDismissed ? now : null }
            : {}),
          updatedAt: now,
        })
        .where(eq(userNotificationStates.id, existing.id));
      return;
    }

    await targetDb
      .insert(userNotificationStates)
      .values({
        stateKey,
        userId,
        eventKey,
        isRead: Boolean(patch.isRead),
        isDismissed: Boolean(patch.isDismissed),
        readAt: patch.isRead ? now : null,
        dismissedAt: patch.isDismissed ? now : null,
        updatedAt: now,
      })
      .onConflictDoNothing({ target: userNotificationStates.stateKey });
  } catch (err) {
    if (isMissingTableError(err)) {
      activateMemoryFallback();
      return upsertUserState(targetDb, userId, eventKey, patch);
    }
    throw err;
  }
}

export async function markNotificationRead(
  targetDb = db,
  userId: number,
  eventKey: string
): Promise<void> {
  await upsertUserState(targetDb, userId, eventKey, { isRead: true });
}

export async function markAllNotificationsRead(targetDb = db, userId: number): Promise<void> {
  const { notifications } = await listNotificationsForUser(targetDb, userId);
  const targets = notifications.filter((n) => !n.isRead);
  const CHUNK = 10;
  for (let i = 0; i < targets.length; i += CHUNK) {
    await Promise.all(
      targets
        .slice(i, i + CHUNK)
        .map((n) => upsertUserState(targetDb, userId, n.eventKey, { isRead: true }))
    );
  }
}

export async function dismissNotificationForUser(
  targetDb = db,
  userId: number,
  eventKey: string
): Promise<void> {
  await upsertUserState(targetDb, userId, eventKey, { isDismissed: true, isRead: true });
}

export async function clearAllNotificationsForUser(targetDb = db, userId: number): Promise<void> {
  const { notifications } = await listNotificationsForUser(targetDb, userId);
  const CHUNK = 10;
  for (let i = 0; i < notifications.length; i += CHUNK) {
    await Promise.all(
      notifications
        .slice(i, i + CHUNK)
        .map((n) => upsertUserState(targetDb, userId, n.eventKey, { isDismissed: true, isRead: true }))
    );
  }
}
