import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_FINANCIAL_SETTINGS,
  DEFAULT_PRODUCTS,
  DEFAULT_PUBLIC_SETTINGS,
  DEFAULT_SUBSCRIPTION_PLANS,
} from './src/lib/defaults';
import { OWNER_EMAIL } from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as {
  projectId: string;
  firestoreDatabaseId?: string;
};

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const FIRESTORE_DB_ID = firebaseConfig.firestoreDatabaseId || '(default)';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${encodeURIComponent(FIRESTORE_DB_ID)}/documents`;
const FIRESTORE_DOC_PREFIX = `projects/${firebaseConfig.projectId}/databases/${FIRESTORE_DB_ID}/documents`;

// Simple sliding-window rate limiter for sensitive routes
const rateBuckets = new Map<string, number[]>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const recent = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    next();
  };
}

// Firestore REST Value helpers
type FsValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { timestampValue: string }
  | { nullValue: null }
  | { arrayValue: { values?: FsValue[] } }
  | { mapValue: { fields?: Record<string, FsValue> } };

function toFsValue(val: unknown): FsValue {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'string') return { stringValue: val };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(toFsValue) } };
  }
  if (typeof val === 'object') {
    const fields: Record<string, FsValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = toFsValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function toFsFields(obj: Record<string, unknown>): Record<string, FsValue> {
  const fields: Record<string, FsValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) fields[k] = toFsValue(v);
  }
  return fields;
}

function fromFsValue(val: FsValue | undefined): unknown {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return val.booleanValue;
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(fromFsValue);
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      out[k] = fromFsValue(v);
    }
    return out;
  }
  return undefined;
}

function fromFsDocument(doc: { name?: string; fields?: Record<string, FsValue> }): Record<string, unknown> {
  const id = doc.name ? doc.name.split('/').pop() || '' : '';
  const out: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(doc.fields || {})) {
    out[k] = fromFsValue(v);
  }
  return out;
}

async function fsGetDoc(docPath: string, idToken: string) {
  const res = await fetch(`${FIRESTORE_BASE}/${docPath}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Firestore GET ${docPath} failed (${res.status}): ${text}`);
  }
  const json = (await res.json()) as { name?: string; fields?: Record<string, FsValue> };
  return fromFsDocument(json);
}

async function fsListCollection(colPath: string, idToken: string, pageSize = 500) {
  const res = await fetch(`${FIRESTORE_BASE}/${colPath}?pageSize=${pageSize}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Firestore LIST ${colPath} failed (${res.status}): ${text}`);
  }
  const json = (await res.json()) as { documents?: Array<{ name?: string; fields?: Record<string, FsValue> }> };
  return (json.documents || []).map(fromFsDocument);
}

async function fsRunQuery(
  collectionId: string,
  field: string,
  value: string,
  idToken: string
) {
  const res = await fetch(`${FIRESTORE_BASE}:runQuery`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: {
          fieldFilter: {
            field: { fieldPath: field },
            op: 'EQUAL',
            value: { stringValue: value },
          },
        },
        limit: 100,
      },
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Firestore runQuery ${collectionId} failed (${res.status}): ${text}`);
  }
  const rows = (await res.json()) as Array<{ document?: { name?: string; fields?: Record<string, FsValue> } }>;
  return rows.filter((r) => r.document).map((r) => fromFsDocument(r.document!));
}

async function fsCommitWrites(
  writes: Array<{
    docPath: string;
    fields: Record<string, unknown>;
    requestTimeFields?: string[];
    existsPrecondition?: boolean;
  }>,
  idToken: string
) {
  const formattedWrites = writes.map((w) => {
    const writeObj: Record<string, unknown> = {
      update: {
        name: `${FIRESTORE_DOC_PREFIX}/${w.docPath}`,
        fields: toFsFields(w.fields),
      },
    };
    if (w.requestTimeFields && w.requestTimeFields.length > 0) {
      writeObj.updateTransforms = w.requestTimeFields.map((fieldPath) => ({
        fieldPath,
        setToServerValue: 'REQUEST_TIME',
      }));
    }
    if (typeof w.existsPrecondition === 'boolean') {
      writeObj.currentDocument = { exists: w.existsPrecondition };
    }
    return writeObj;
  });

  const res = await fetch(`${FIRESTORE_BASE}:commit`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ writes: formattedWrites }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Firestore commit failed (${res.status}): ${text}`);
  }
  return res.json();
}

interface AuthedRequest extends Request {
  user?: DecodedIdToken;
  idToken?: string;
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization Bearer token.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid Authorization token.' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.idToken = token;
    next();
  } catch (err) {
    res.status(401).json({
      error: 'Authentication token is invalid or expired.',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}

async function requireVerifiedAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user || !req.idToken) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!req.user.email_verified) {
    res.status(403).json({ error: 'Email verification is required for admin access.' });
    return;
  }
  try {
    const adminDoc = await fsGetDoc(`admins/${req.user.uid}`, req.idToken);
    if (!adminDoc) {
      res.status(403).json({ error: 'Forbidden: verified owner admin record not found.' });
      return;
    }
    next();
  } catch (err) {
    res.status(403).json({
      error: 'Admin verification failed.',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}

function escapeCsvCell(val: unknown): string {
  const str = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(headers: string[], rows: Array<Record<string, unknown>>): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(','));
  return [headerLine, ...dataLines].join('\n');
}

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'organic-veg-box-server',
      projectId: firebaseConfig.projectId,
      databaseId: FIRESTORE_DB_ID,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/auth/verify-session', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const user = req.user!;
      const token = req.idToken!;
      const isOwnerEmail = user.email === OWNER_EMAIL;
      let isAdmin = false;
      let bootstrapLocked = false;

      try {
        const adminDoc = await fsGetDoc(`admins/${user.uid}`, token);
        isAdmin = Boolean(adminDoc && user.email_verified);
      } catch {
        isAdmin = false;
      }

      if (isOwnerEmail && user.email_verified) {
        try {
          const lockDoc = await fsGetDoc('adminBootstrap/state', token);
          bootstrapLocked = Boolean(lockDoc);
        } catch {
          bootstrapLocked = false;
        }
      }

      res.json({
        uid: user.uid,
        email: user.email || '',
        emailVerified: Boolean(user.email_verified),
        isOwnerEmail,
        isAdmin,
        bootstrapLocked,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Session verification failed.' });
    }
  });

  app.post(
    '/api/admin/bootstrap',
    rateLimit(10, 60_000),
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const token = req.idToken!;

      if (user.email !== OWNER_EMAIL) {
        res.status(403).json({ error: `Only the designated owner (${OWNER_EMAIL}) can activate admin access.` });
        return;
      }
      if (!user.email_verified) {
        res.status(403).json({
          error: 'Please verify your email address first before activating the owner admin role.',
        });
        return;
      }

      try {
        const existingLock = await fsGetDoc('adminBootstrap/state', token);
        if (existingLock) {
          res.status(409).json({
            error: 'Owner admin bootstrap has already been completed and locked.',
          });
          return;
        }

        const existingUser = await fsGetDoc(`users/${user.uid}`, token);
        const writes: Array<{
          docPath: string;
          fields: Record<string, unknown>;
          requestTimeFields?: string[];
          existsPrecondition?: boolean;
        }> = [
          {
            docPath: `admins/${user.uid}`,
            fields: {
              uid: user.uid,
              email: OWNER_EMAIL,
            },
            requestTimeFields: ['activatedAt'],
            existsPrecondition: false,
          },
          {
            docPath: 'adminBootstrap/state',
            fields: {
              locked: true,
              ownerUid: user.uid,
              ownerEmail: OWNER_EMAIL,
            },
            requestTimeFields: ['activatedAt'],
            existsPrecondition: false,
          },
        ];

        if (!existingUser) {
          writes.push({
            docPath: `users/${user.uid}`,
            fields: {
              uid: user.uid,
              name: cleanStr(user.name, 120) || 'Owner Admin',
              email: OWNER_EMAIL,
              phone: '',
              role: 'admin',
              isActive: true,
            },
            requestTimeFields: ['createdAt', 'updatedAt'],
            existsPrecondition: false,
          });
        }

        await fsCommitWrites(writes, token);
        res.json({
          activated: true,
          uid: user.uid,
          email: OWNER_EMAIL,
          message: 'Owner Admin access activated and bootstrap locked.',
        });
      } catch (err) {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Admin bootstrap failed.',
        });
      }
    }
  );

  app.post(
    '/api/admin/seed-defaults',
    rateLimit(10, 60_000),
    requireAuth,
    requireVerifiedAdmin,
    async (req: AuthedRequest, res: Response) => {
      try {
        const token = req.idToken!;
        const user = req.user!;
        const writes: Array<{
          docPath: string;
          fields: Record<string, unknown>;
          requestTimeFields?: string[];
        }> = [];

        const existingPublic = await fsGetDoc('businessSettings/public', token);
        if (!existingPublic) {
          writes.push({
            docPath: 'businessSettings/public',
            fields: { ...DEFAULT_PUBLIC_SETTINGS },
            requestTimeFields: ['updatedAt'],
          });
        }

        const existingFinancial = await fsGetDoc('businessSettings/financial', token);
        if (!existingFinancial) {
          writes.push({
            docPath: 'businessSettings/financial',
            fields: { ...DEFAULT_FINANCIAL_SETTINGS },
            requestTimeFields: ['updatedAt'],
          });
        }

        for (const cat of DEFAULT_CATEGORIES) {
          const { id, ...fields } = cat;
          const exists = await fsGetDoc(`categories/${id}`, token);
          if (!exists) {
            writes.push({
              docPath: `categories/${id}`,
              fields,
              requestTimeFields: ['createdAt', 'updatedAt'],
            });
          }
        }

        for (const prod of DEFAULT_PRODUCTS) {
          const { id, ...fields } = prod;
          const exists = await fsGetDoc(`products/${id}`, token);
          if (!exists) {
            writes.push({
              docPath: `products/${id}`,
              fields,
              requestTimeFields: ['createdAt', 'updatedAt'],
            });
          }
        }

        for (const plan of DEFAULT_SUBSCRIPTION_PLANS) {
          const { id, ...fields } = plan;
          const exists = await fsGetDoc(`subscriptionPlans/${id}`, token);
          if (!exists) {
            writes.push({
              docPath: `subscriptionPlans/${id}`,
              fields,
              requestTimeFields: ['createdAt', 'updatedAt'],
            });
          }
        }

        if (writes.length > 0) {
          writes.push({
            docPath: `auditLogs/${crypto.randomUUID()}`,
            fields: {
              actorUid: user.uid,
              actorEmail: user.email || OWNER_EMAIL,
              action: 'SEED_INITIAL_DEFAULTS',
              targetCollection: 'system',
              targetId: 'defaults',
              details: `Seeded ${writes.length} default records`,
            },
            requestTimeFields: ['createdAt'],
          });
          await fsCommitWrites(writes, token);
        }

        res.json({ ok: true, seededCount: writes.length });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to seed defaults.' });
      }
    }
  );

  app.post(
    '/api/orders/create',
    rateLimit(15, 60_000),
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const token = req.idToken!;

      if (!user.email_verified) {
        res.status(403).json({ error: 'Please verify your email address before placing an order.' });
        return;
      }

      const body = req.body as {
        items?: Array<{ productId?: string; quantity?: number }>;
        deliveryAddress?: {
          recipientName?: string;
          phone?: string;
          street?: string;
          city?: string;
          state?: string;
          pinCode?: string;
        };
        deliveryInstructions?: string;
        preferredDeliveryDate?: string;
        paymentMethod?: string;
        idempotencyKey?: string;
      };

      const rawItems = Array.isArray(body.items) ? body.items : [];
      if (rawItems.length === 0 || rawItems.length > 50) {
        res.status(400).json({ error: 'Cart must contain between 1 and 50 items.' });
        return;
      }

      const idempotencyKey = cleanStr(body.idempotencyKey, 128);
      if (idempotencyKey.length < 8) {
        res.status(400).json({ error: 'Valid idempotency key is required.' });
        return;
      }

      const addr = body.deliveryAddress || {};
      const deliveryAddress = {
        recipientName: cleanStr(addr.recipientName, 120),
        phone: cleanStr(addr.phone, 24),
        street: cleanStr(addr.street, 300),
        city: cleanStr(addr.city, 80),
        state: cleanStr(addr.state, 80),
        pinCode: cleanStr(addr.pinCode, 10),
      };

      if (
        !deliveryAddress.recipientName ||
        deliveryAddress.phone.length < 7 ||
        deliveryAddress.street.length < 3 ||
        deliveryAddress.city.length < 2 ||
        deliveryAddress.state.length < 2 ||
        deliveryAddress.pinCode.length < 6
      ) {
        res.status(400).json({ error: 'Complete delivery address and valid 6-digit PIN code are required.' });
        return;
      }

      const paymentMethod = body.paymentMethod === 'MANUAL_UPI' ? 'MANUAL_UPI' : 'COD';

      try {
        const userDoc = await fsGetDoc(`users/${user.uid}`, token);
        if (!userDoc || userDoc.isActive === false) {
          res.status(403).json({ error: 'Your customer account is inactive or missing a profile.' });
          return;
        }

        // Duplicate order protection
        const existingOrders = await fsRunQuery('orders', 'userId', user.uid, token);
        const dup = existingOrders.find((o) => o.idempotencyKey === idempotencyKey);
        if (dup) {
          res.json({
            orderId: dup.id,
            orderCode: dup.orderCode,
            subtotal: dup.subtotal,
            deliveryFee: dup.deliveryFee,
            totalAmount: dup.totalAmount,
            status: dup.status,
            duplicatePrevented: true,
          });
          return;
        }

        const publicSettings = (await fsGetDoc('businessSettings/public', token)) || DEFAULT_PUBLIC_SETTINGS;
        const deliveryFeeConfig = Number(publicSettings.deliveryFee ?? 30);
        const minOrderAmount = Number(publicSettings.minOrderAmount ?? 0);
        const freeDeliveryThreshold = Number(publicSettings.freeDeliveryThreshold ?? 0);

        const verifiedItems: Array<{
          productId: string;
          name: string;
          unit: string;
          unitPrice: number;
          quantity: number;
          lineTotal: number;
          imageUrl: string;
        }> = [];
        let subtotal = 0;

        for (const item of rawItems) {
          const productId = cleanStr(item.productId, 128);
          const qty = Number(item.quantity);
          if (!productId || !Number.isInteger(qty) || qty < 1 || qty > 50) {
            res.status(400).json({ error: 'Invalid product or quantity in cart.' });
            return;
          }
          const productDoc = await fsGetDoc(`products/${productId}`, token);
          if (!productDoc) {
            res.status(400).json({ error: `Product ${productId} was not found.` });
            return;
          }
          if (productDoc.isAvailable !== true) {
            res.status(400).json({
              error: `"${String(productDoc.name)}" is currently marked unavailable by the store administrator.`,
            });
            return;
          }
          const unitPrice = Number(productDoc.price);
          if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
            res.status(400).json({ error: `Invalid server price for "${String(productDoc.name)}".` });
            return;
          }
          const lineTotal = Math.round(unitPrice * qty * 100) / 100;
          subtotal += lineTotal;
          verifiedItems.push({
            productId,
            name: String(productDoc.name),
            unit: String(productDoc.unit || 'unit'),
            unitPrice,
            quantity: qty,
            lineTotal,
            imageUrl: typeof productDoc.imageUrl === 'string' ? productDoc.imageUrl : '',
          });
        }

        subtotal = Math.round(subtotal * 100) / 100;
        if (subtotal < minOrderAmount) {
          res.status(400).json({
            error: `Minimum order amount is ₹${minOrderAmount}. Current subtotal is ₹${subtotal}.`,
          });
          return;
        }

        const deliveryFee =
          freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold ? 0 : deliveryFeeConfig;
        const totalAmount = Math.round((subtotal + deliveryFee) * 100) / 100;

        const now = new Date();
        const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
        const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
        const orderCode = `OVB-${ymd}-${rand}`;
        const orderId = crypto.randomUUID();

        await fsCommitWrites(
          [
            {
              docPath: `orders/${orderId}`,
              fields: {
                orderCode,
                userId: user.uid,
                customerName: deliveryAddress.recipientName,
                customerEmail: user.email || String(userDoc.email || ''),
                customerPhone: deliveryAddress.phone,
                deliveryAddress,
                deliveryInstructions: cleanStr(body.deliveryInstructions, 300),
                preferredDeliveryDate: cleanStr(body.preferredDeliveryDate, 32),
                items: verifiedItems,
                subtotal,
                deliveryFee,
                totalAmount,
                paymentMethod,
                paymentStatus: 'Pending',
                status: 'Pending',
                idempotencyKey,
              },
              requestTimeFields: ['createdAt', 'updatedAt'],
              existsPrecondition: false,
            },
          ],
          token
        );

        res.json({
          orderId,
          orderCode,
          subtotal,
          deliveryFee,
          totalAmount,
          status: 'Pending',
          paymentMethod,
          paymentStatus: 'Pending',
        });
      } catch (err) {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Failed to create order on server.',
        });
      }
    }
  );

  app.post(
    '/api/subscriptions/create',
    rateLimit(10, 60_000),
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const token = req.idToken!;

      if (!user.email_verified) {
        res.status(403).json({ error: 'Please verify your email address before starting a subscription.' });
        return;
      }

      const body = req.body as {
        planId?: string;
        startDate?: string;
        deliveryAddress?: {
          recipientName?: string;
          phone?: string;
          street?: string;
          city?: string;
          state?: string;
          pinCode?: string;
        };
      };

      const planId = cleanStr(body.planId, 128);
      const startDate = cleanStr(body.startDate, 32) || new Date().toISOString().slice(0, 10);
      const addr = body.deliveryAddress || {};
      const deliveryAddress = {
        recipientName: cleanStr(addr.recipientName, 120),
        phone: cleanStr(addr.phone, 24),
        street: cleanStr(addr.street, 300),
        city: cleanStr(addr.city, 80),
        state: cleanStr(addr.state, 80),
        pinCode: cleanStr(addr.pinCode, 10),
      };

      if (
        !planId ||
        !deliveryAddress.recipientName ||
        deliveryAddress.phone.length < 7 ||
        deliveryAddress.street.length < 3 ||
        deliveryAddress.pinCode.length < 6
      ) {
        res.status(400).json({ error: 'Plan selection and complete delivery address are required.' });
        return;
      }

      try {
        const plan = await fsGetDoc(`subscriptionPlans/${planId}`, token);
        if (!plan || plan.isActive !== true) {
          res.status(404).json({ error: 'Subscription plan not found or inactive.' });
          return;
        }
        if (plan.priceConfigured !== true || Number(plan.price) <= 0) {
          res.status(400).json({
            error: 'This subscription plan price has not been configured by the administrator yet.',
          });
          return;
        }

        const subId = crypto.randomUUID();
        await fsCommitWrites(
          [
            {
              docPath: `subscriptions/${subId}`,
              fields: {
                userId: user.uid,
                customerName: deliveryAddress.recipientName,
                customerEmail: user.email || '',
                customerPhone: deliveryAddress.phone,
                planId,
                planName: String(plan.name),
                cadence: plan.cadence === 'monthly' ? 'monthly' : 'weekly',
                price: Number(plan.price),
                deliveryFrequency: String(plan.deliveryFrequency),
                deliveryAddress,
                status: 'Active',
                startDate,
                nextDeliveryDate: startDate,
                requestNote: '',
              },
              requestTimeFields: ['createdAt', 'updatedAt'],
              existsPrecondition: false,
            },
          ],
          token
        );

        res.json({ subscriptionId: subId, status: 'Active', price: Number(plan.price) });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Subscription creation failed.' });
      }
    }
  );

  app.get(
    '/api/admin/export/:type',
    rateLimit(20, 60_000),
    requireAuth,
    requireVerifiedAdmin,
    async (req: AuthedRequest, res: Response) => {
      const token = req.idToken!;
      const exportType = req.params.type;

      try {
        let csv = '';
        let filename = `organic-veg-box-${exportType}.csv`;

        if (exportType === 'customers') {
          const rows = await fsListCollection('users', token);
          csv = toCsv(['uid', 'name', 'email', 'phone', 'role', 'isActive', 'createdAt'], rows);
        } else if (exportType === 'orders') {
          const rows = await fsListCollection('orders', token);
          csv = toCsv(
            [
              'id',
              'orderCode',
              'customerName',
              'customerEmail',
              'customerPhone',
              'subtotal',
              'deliveryFee',
              'totalAmount',
              'paymentMethod',
              'paymentStatus',
              'status',
              'preferredDeliveryDate',
              'createdAt',
            ],
            rows
          );
        } else if (exportType === 'products') {
          const rows = await fsListCollection('products', token);
          csv = toCsv(
            [
              'id',
              'name',
              'categoryName',
              'price',
              'unit',
              'isAvailable',
              'isSeasonal',
              'isWeeklyBox',
              'isDemoSample',
              'sourcingInfo',
            ],
            rows
          );
        } else if (exportType === 'subscriptions') {
          const rows = await fsListCollection('subscriptions', token);
          csv = toCsv(
            [
              'id',
              'customerName',
              'customerEmail',
              'customerPhone',
              'planName',
              'cadence',
              'price',
              'status',
              'startDate',
              'nextDeliveryDate',
            ],
            rows
          );
        } else if (exportType === 'financial') {
          const [orders, expenses, finSettings] = await Promise.all([
            fsListCollection('orders', token),
            fsListCollection('expenses', token),
            fsGetDoc('businessSettings/financial', token),
          ]);
          const validOrders = orders.filter((o) => o.status !== 'Cancelled');
          const actualRevenue = validOrders.reduce((acc, o) => acc + Number(o.totalAmount || 0), 0);
          const actualExpenses = expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0);

          const summaryRows: Array<Record<string, unknown>> = [
            {
              recordType: 'ACTUAL_SUMMARY',
              title: 'Total Non-Cancelled Order Revenue',
              category: 'Revenue',
              amount: actualRevenue,
              date: new Date().toISOString().slice(0, 10),
              notes: `${validOrders.length} orders`,
            },
            {
              recordType: 'ACTUAL_SUMMARY',
              title: 'Total Recorded Expenses',
              category: 'Expenses',
              amount: actualExpenses,
              date: new Date().toISOString().slice(0, 10),
              notes: `${expenses.length} expense entries`,
            },
            {
              recordType: 'PLAN_ASSUMPTION',
              title: 'Weekly Box Selling Price (Estimate)',
              category: 'Unit Economics',
              amount: finSettings?.weeklyBoxSellingPrice ?? 499,
              date: '',
              notes: 'Editable business-plan assumption',
            },
            ...expenses.map((e) => ({
              recordType: 'EXPENSE_ENTRY',
              title: e.title,
              category: e.category,
              amount: e.amount,
              date: e.expenseDate,
              notes: e.notes || '',
            })),
          ];
          csv = toCsv(['recordType', 'title', 'category', 'amount', 'date', 'notes'], summaryRows);
        } else {
          res.status(400).json({ error: 'Unsupported export type.' });
          return;
        }

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(csv);
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Export failed.' });
      }
    }
  );

  // Vite middleware in dev / static files in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Organic Veg Box full-stack server running on http://0.0.0.0:${port}`);
  });
}

void startServer();
