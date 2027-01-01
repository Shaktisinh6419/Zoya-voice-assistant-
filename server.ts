import express from 'express';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Modality, Type, FunctionDeclaration } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProd = process.env.NODE_ENV === 'production';
const PORT = parseInt(process.env.PORT || '3000', 10);

const app = express();
app.set('trust proxy', 1);
app.use(express.json());

function normalizeOrigin(urlStr: string): string | null {
  try {
    const parsed = new URL(urlStr.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function getAllowedAdminOrigins(): Set<string> {
  const allowed = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  const rawEnv = [
    process.env.ADMIN_ALLOWED_ORIGINS || '',
    process.env.APP_URL || '',
  ].join(',');
  for (const part of rawEnv.split(',')) {
    if (!part.trim()) continue;
    const norm = normalizeOrigin(part);
    if (norm) allowed.add(norm);
  }
  return allowed;
}

// Explicit-allowlist CORS for standalone Admin Panel connections (never wildcard on authenticated routes)
app.use(['/api/admin', '/api/health'], (req, res, next) => {
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  if (origin) {
    const allowed = getAllowedAdminOrigins();
    const requestHost = req.headers.host;
    let isSameHost = false;
    try {
      isSameHost = Boolean(requestHost && new URL(origin).host === requestHost);
    } catch {}

    if (isSameHost || allowed.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Max-Age', '600');
    }
  }
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

import crypto from 'crypto';
import fs from 'fs';
import tls from 'tls';

const USERS_FILE = path.resolve(__dirname, 'registered_users.json');
const CONTENT_FILE = path.resolve(__dirname, 'app_content.json');
const TRANSACTIONS_FILE = path.resolve(__dirname, 'transactions.json');
const NOTIFICATIONS_FILE = path.resolve(__dirname, 'notifications.json');
const TEAM_FILE = path.resolve(__dirname, 'admin_team.json');
const ADMIN_CREDS_FILE = path.resolve(__dirname, 'admin_credentials.json');
const CALL_CONTACTS_FILE = path.resolve(__dirname, 'user_contacts.json');
const CALL_LOGS_FILE = path.resolve(__dirname, 'user_call_logs.json');

function loadJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  } catch (e) {
    console.error(`Failed to load ${filePath}:`, e);
  }
  return fallback;
}

function saveJsonFile(filePath: string, data: any) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (e) {
    console.error(`Failed to save ${filePath}:`, e);
  }
}

function loadUsers(): Record<string, any> {
  return loadJsonFile(USERS_FILE, {});
}

function saveUsers(users: any) {
  saveJsonFile(USERS_FILE, users);
}

function loadContent(): any {
  return loadJsonFile(CONTENT_FILE, { banners: [] as any[], suggestedPrompts: [] as string[], categories: [] as any[] });
}

function saveContent(data: any) {
  saveJsonFile(CONTENT_FILE, data);
}

function loadTransactions(): any[] {
  return loadJsonFile(TRANSACTIONS_FILE, [] as any[]);
}

function saveTransactions(data: any) {
  saveJsonFile(TRANSACTIONS_FILE, data);
}

function loadNotifications(): any[] {
  return loadJsonFile(NOTIFICATIONS_FILE, [] as any[]);
}

function saveNotifications(data: any) {
  saveJsonFile(NOTIFICATIONS_FILE, data);
}

function loadTeam(): any[] {
  return loadJsonFile(TEAM_FILE, [] as any[]);
}

function saveTeam(data: any) {
  saveJsonFile(TEAM_FILE, data);
}

interface StoredContact {
  id: string;
  name: string;
  phone: string;
  label: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredCallLog {
  id: string;
  targetName: string;
  phoneNumber: string;
  type: 'phone' | 'zoya_voice';
  status: 'dialed' | 'completed' | 'answered' | 'rejected';
  durationSec?: number;
  timestamp: string;
}

function getCallStorageKey(authUser: { uid: string; email: string }): string {
  const email = (authUser.email || '').trim().toLowerCase();
  return email || `uid:${authUser.uid}`;
}

function sanitizePhoneNumber(raw: string): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digitsOnly = trimmed.replace(/[^\d*#]/g, '');
  const clean = (hasPlus ? '+' : '') + digitsOnly;
  if (!/^[+]?[\d*#]{3,18}$/.test(clean)) return '';
  return clean;
}

function loadAllContacts(): Record<string, StoredContact[]> {
  return loadJsonFile(CALL_CONTACTS_FILE, {});
}

function saveAllContacts(data: Record<string, StoredContact[]>) {
  saveJsonFile(CALL_CONTACTS_FILE, data);
}

function loadAllCallLogs(): Record<string, StoredCallLog[]> {
  return loadJsonFile(CALL_LOGS_FILE, {});
}

function saveAllCallLogs(data: Record<string, StoredCallLog[]>) {
  saveJsonFile(CALL_LOGS_FILE, data);
}

const EMERGENCY_DIRECTORY: Record<string, { name: string; phone: string }> = {
  police: { name: 'Police / National Emergency', phone: '112' },
  emergency: { name: 'National Emergency', phone: '112' },
  '112': { name: 'National Emergency', phone: '112' },
  ambulance: { name: 'Ambulance', phone: '108' },
  '108': { name: 'Ambulance', phone: '108' },
  fire: { name: 'Fire Brigade', phone: '101' },
  '101': { name: 'Fire Brigade', phone: '101' },
  women: { name: 'Women Helpline', phone: '1091' },
  helpline: { name: 'Women Helpline', phone: '1091' },
};

function resolvePhoneCallTarget(
  userContacts: StoredContact[],
  rawTarget?: string,
  rawPhone?: string
): { resolvedName: string; phoneNumber: string; found: boolean } {
  const cleanTarget = typeof rawTarget === 'string' ? rawTarget.trim().slice(0, 80) : '';
  const directPhone = sanitizePhoneNumber(typeof rawPhone === 'string' ? rawPhone : '');
  if (directPhone) {
    const matchedByPhone = userContacts.find(
      (c) => sanitizePhoneNumber(c.phone) === directPhone
    );
    return {
      resolvedName: matchedByPhone?.name || cleanTarget || directPhone,
      phoneNumber: directPhone,
      found: true,
    };
  }

  // Check if target itself is a spoken/typed phone number
  const targetAsPhone = sanitizePhoneNumber(cleanTarget);
  if (targetAsPhone) {
    const matchedByPhone = userContacts.find(
      (c) => sanitizePhoneNumber(c.phone) === targetAsPhone
    );
    return {
      resolvedName: matchedByPhone?.name || cleanTarget,
      phoneNumber: targetAsPhone,
      found: true,
    };
  }

  const query = cleanTarget.toLowerCase();
  if (query) {
    const exactContact = userContacts.find(
      (c) =>
        c.name.toLowerCase() === query ||
        (c.label && c.label.toLowerCase() === query)
    );
    if (exactContact) {
      return {
        resolvedName: exactContact.name,
        phoneNumber: sanitizePhoneNumber(exactContact.phone),
        found: true,
      };
    }
    const partialContact = userContacts.find(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        query.includes(c.name.toLowerCase()) ||
        (c.label &&
          (c.label.toLowerCase().includes(query) ||
            query.includes(c.label.toLowerCase())))
    );
    if (partialContact) {
      return {
        resolvedName: partialContact.name,
        phoneNumber: sanitizePhoneNumber(partialContact.phone),
        found: true,
      };
    }
    const tokens = query.split(/[\s,._-]+/).filter((t) => t.length >= 3);
    if (tokens.length > 0) {
      const tokenContact = userContacts.find((c) => {
        const nameLower = c.name.toLowerCase();
        const labelLower = (c.label || '').toLowerCase();
        return tokens.some((t) => nameLower.includes(t) || labelLower.includes(t));
      });
      if (tokenContact) {
        return {
          resolvedName: tokenContact.name,
          phoneNumber: sanitizePhoneNumber(tokenContact.phone),
          found: true,
        };
      }
    }
    for (const [kw, entry] of Object.entries(EMERGENCY_DIRECTORY)) {
      if (query.includes(kw)) {
        return {
          resolvedName: entry.name,
          phoneNumber: entry.phone,
          found: true,
        };
      }
    }
  }

  return {
    resolvedName: cleanTarget || 'Unknown',
    phoneNumber: '',
    found: false,
  };
}

const LIFETIME_PRO_PRICE_INR = 499;
const PRO_LIFETIME_EMAILS = new Set<string>([
  'shaktisinhpadhiyar771@gmail.com',
  'shaktisinhcybersecurity@gmail.com',
]);
const PRO_VOICES = new Set<string>(['Kore', 'Zephyr']);

function isEmailAlwaysPro(email?: string | null): boolean {
  if (!email || typeof email !== 'string') return false;
  return PRO_LIFETIME_EMAILS.has(email.trim().toLowerCase());
}

function isUserProRecord(userOrEmail: any, loadedUsers?: Record<string, any>): boolean {
  if (!userOrEmail) return false;
  if (typeof userOrEmail === 'string') {
    const clean = userOrEmail.trim().toLowerCase();
    if (isEmailAlwaysPro(clean)) return true;
    const usersMap = loadedUsers || loadUsers();
    const rec = usersMap[clean];
    return Boolean(rec && String(rec.plan || '').toLowerCase() === 'pro');
  }
  if (isEmailAlwaysPro(userOrEmail.email)) return true;
  return String(userOrEmail.plan || '').toLowerCase() === 'pro';
}

function getEffectiveUserPlan(user: any): 'Pro' | 'Free' {
  return isUserProRecord(user) ? 'Pro' : 'Free';
}

function hashPassword(pass: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pass, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function hashLegacySha256(pass: string): string {
  return crypto.createHash('sha256').update(pass).digest('hex');
}

function verifyPassword(
  pass: string,
  storedHash: string
): { valid: boolean; needsUpgrade: boolean } {
  if (!storedHash || typeof storedHash !== 'string') {
    return { valid: false, needsUpgrade: false };
  }
  if (storedHash.startsWith('scrypt:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return { valid: false, needsUpgrade: false };
    const [, salt, keyHex] = parts;
    const derived = crypto.scryptSync(pass, salt, 64).toString('hex');
    return { valid: safeEqualHex(derived, keyHex), needsUpgrade: false };
  }
  // Legacy unsalted SHA-256 verification for seamless migration on login
  const legacyValid = safeEqualHex(hashLegacySha256(pass), storedHash);
  return { valid: legacyValid, needsUpgrade: legacyValid };
}

function safeEqualHex(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface AdminCredsRecord {
  username: string;
  passwordHash: string;
  createdAt: string;
}

function loadAdminCreds(): AdminCredsRecord | null {
  try {
    if (fs.existsSync(ADMIN_CREDS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ADMIN_CREDS_FILE, 'utf-8'));
      if (parsed && typeof parsed.username === 'string' && typeof parsed.passwordHash === 'string') {
        return parsed;
      }
    }
  } catch {}
  return null;
}

function isAdminSetupRequired(): boolean {
  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPass) return false;
  return !loadAdminCreds();
}

const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function createAdminSessionToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      username,
      exp: Date.now() + ADMIN_SESSION_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminSessionToken(token: string): { username: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payloadB64, sigB64] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payloadB64)
      .digest('base64url');
    if (!safeEqualHex(sigB64, expectedSig)) return null;
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload || payload.role !== 'admin' || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    if (!payload.username) return null;
    return { username: String(payload.username) };
  } catch {
    return null;
  }
}

function requireAdminAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verified = token ? verifyAdminSessionToken(token) : null;
  if (!verified) {
    return res.status(401).json({
      error: 'Admin session expired or unauthorized. Please sign in again.',
    });
  }
  (req as any).adminUser = verified.username;
  next();
}

// In-memory HMAC secret for short-lived user session tokens
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function createUserSessionToken(
  uid: string,
  email: string,
  authProvider: string
): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid,
      email: email.trim().toLowerCase(),
      authProvider,
      exp: Date.now() + SESSION_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyUserSessionToken(
  token: string
): { uid: string; email: string; authProvider: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payloadB64, sigB64] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payloadB64)
      .digest('base64url');
    if (!safeEqualHex(sigB64, expectedSig)) return null;
    const payload = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    );
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    if (!payload.uid || !payload.email) return null;
    return {
      uid: String(payload.uid),
      email: String(payload.email).trim().toLowerCase(),
      authProvider: String(payload.authProvider || 'password'),
    };
  } catch {
    return null;
  }
}

// Cached Google public X.509 certificates for verifying Firebase ID tokens
let firebaseCertsCache: { certs: Record<string, string>; expiresAt: number } | null = null;
const FIREBASE_CONFIG_FILE = path.resolve(__dirname, 'firebase-applet-config.json');

function getFirebaseProjectId(): string | null {
  try {
    if (fs.existsSync(FIREBASE_CONFIG_FILE)) {
      const cfg = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_FILE, 'utf-8'));
      return typeof cfg?.projectId === 'string' && cfg.projectId.trim()
        ? cfg.projectId.trim()
        : null;
    }
  } catch {}
  return null;
}

async function getFirebasePublicCerts(): Promise<Record<string, string> | null> {
  if (firebaseCertsCache && firebaseCertsCache.expiresAt > Date.now()) {
    return firebaseCertsCache.certs;
  }
  try {
    const resp = await fetch(
      'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
    );
    if (!resp.ok) return null;
    const certs = (await resp.json()) as Record<string, string>;
    const cc = resp.headers.get('cache-control') || '';
    const match = cc.match(/max-age=(\d+)/i);
    const maxAgeSec = match ? Math.min(Math.max(parseInt(match[1], 10), 60), 21600) : 3600;
    firebaseCertsCache = { certs, expiresAt: Date.now() + maxAgeSec * 1000 };
    return certs;
  } catch {
    return null;
  }
}

async function verifyFirebaseIdToken(
  idToken: string
): Promise<{ uid: string; email: string } | null> {
  try {
    const projectId = getFirebaseProjectId();
    if (!projectId) return null;
    const parts = idToken.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    if (header?.alg !== 'RS256' || typeof header?.kid !== 'string') return null;

    const certs = await getFirebasePublicCerts();
    const cert = certs?.[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const isValid = verifier.verify(cert, Buffer.from(sigB64, 'base64url'));
    if (!isValid) return null;

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload?.aud !== projectId) return null;
    if (payload?.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (typeof payload?.exp !== 'number' || payload.exp <= nowSec) return null;
    if (typeof payload?.iat !== 'number' || payload.iat > nowSec + 300) return null;
    if (typeof payload?.sub !== 'string' || !payload.sub) return null;

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '',
    };
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function setUserSessionCookie(req: express.Request, res: express.Response, token: string) {
  const isHttps =
    req.secure ||
    String(req.headers['x-forwarded-proto'] || '').toLowerCase().includes('https');
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `zoya_session=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function clearUserSessionCookie(req: express.Request, res: express.Response) {
  const isHttps =
    req.secure ||
    String(req.headers['x-forwarded-proto'] || '').toLowerCase().includes('https');
  const parts = [
    'zoya_session=',
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

async function resolveAuthenticatedUser(
  req: express.Request
): Promise<{ uid: string; email: string } | null> {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const cookieToken = parseCookies(req.headers.cookie).zoya_session || '';
  const candidateToken = bearerToken || cookieToken;
  if (!candidateToken) return null;

  const session = verifyUserSessionToken(candidateToken);
  if (session) {
    return { uid: session.uid, email: session.email };
  }
  const fbUser = await verifyFirebaseIdToken(candidateToken);
  if (fbUser && fbUser.uid) {
    return { uid: fbUser.uid, email: (fbUser.email || '').trim().toLowerCase() };
  }
  return null;
}

async function resolveBearerTokenString(
  token: string
): Promise<{ uid: string; email: string } | null> {
  if (!token || typeof token !== 'string') return null;
  const trimmed = token.trim();
  const session = verifyUserSessionToken(trimmed);
  if (session) {
    return { uid: session.uid, email: session.email };
  }
  const fbUser = await verifyFirebaseIdToken(trimmed);
  if (fbUser && fbUser.uid) {
    return { uid: fbUser.uid, email: (fbUser.email || '').trim().toLowerCase() };
  }
  return null;
}

// Real-time Server Telemetry State
const serverStartedAt = Date.now();
let activeWsConnections = 0;
let totalLiveSessions = 0;
let totalLiveTurns = 0;

// API health and info endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    name: 'Zoya AI Assistant',
    timestamp: new Date().toISOString(),
    uptimeSec: Math.floor((Date.now() - serverStartedAt) / 1000),
    activeWsConnections,
  });
});

// Compare face feature vectors on server
function compareServerFaceFeatures(
  hashA: string,
  histA: number[],
  hashB: string,
  histB: number[]
): number {
  if (!hashA || !hashB || hashA.length !== hashB.length) return 0;

  // Hamming distance
  let bitDifferences = 0;
  for (let i = 0; i < hashA.length; i++) {
    const intA = parseInt(hashA[i], 16);
    const intB = parseInt(hashB[i], 16);
    let xor = intA ^ intB;
    while (xor > 0) {
      if (xor & 1) bitDifferences++;
      xor >>= 1;
    }
  }
  const hashSim = Math.max(0, (64 - bitDifferences) / 64);

  // Histogram cosine similarity
  let dot = 0;
  let magA = 0;
  let magB = 0;
  const len = Math.min(histA?.length || 0, histB?.length || 0);
  for (let i = 0; i < len; i++) {
    dot += histA[i] * histB[i];
    magA += histA[i] * histA[i];
    magB += histB[i] * histB[i];
  }
  const histSim =
    magA > 0 && magB > 0 ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0;

  return (hashSim * 0.65 + histSim * 0.35) * 100;
}

// In-memory store for Under-18 Parental Consent OTPs (hashed, short-lived, rate-limited)
interface ParentalOtpEntry {
  otpHash: string;
  guardianName: string;
  expiresAt: number;
  lastSentAt: number;
  attempts: number;
}
const parentalOtpStore = new Map<string, ParentalOtpEntry>();
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const OTP_MAX_ATTEMPTS = 5;
const OTP_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes

function isSmtpConfigured(): boolean {
  return Boolean(
    (process.env.SMTP_EMAIL || '').trim() &&
      (process.env.SMTP_APP_PASSWORD || '').replace(/\s+/g, '')
  );
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeEmailAddress(email: string): boolean {
  if (!email || email.length > 120) return false;
  if (/[\r\n<>,;\s]/.test(email)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function hashOtpCode(email: string, code: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${email}:${code}`)
    .digest('hex');
}

function createParentalOtpToken(guardianEmail: string, guardianName: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      type: 'parental_otp',
      guardianEmail: guardianEmail.trim().toLowerCase(),
      guardianName: guardianName.trim().slice(0, 100),
      verifiedAt: new Date().toISOString(),
      exp: Date.now() + OTP_TOKEN_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyParentalOtpToken(
  token: string,
  expectedEmail: string
): { guardianEmail: string; guardianName: string; verifiedAt: string } | null {
  try {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payloadB64, sigB64] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payloadB64)
      .digest('base64url');
    if (!safeEqualHex(sigB64, expectedSig)) return null;
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (
      !payload ||
      payload.type !== 'parental_otp' ||
      typeof payload.exp !== 'number' ||
      payload.exp < Date.now()
    ) {
      return null;
    }
    if (
      String(payload.guardianEmail || '').toLowerCase() !==
      expectedEmail.trim().toLowerCase()
    ) {
      return null;
    }
    return {
      guardianEmail: String(payload.guardianEmail).toLowerCase(),
      guardianName: String(payload.guardianName || '').slice(0, 100),
      verifiedAt: String(payload.verifiedAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

// Pure Node.js TLS Gmail SMTP client (zero external dependencies)
async function sendGmailSmtp(
  toEmail: string,
  subject: string,
  htmlBody: string
): Promise<void> {
  const fromEmail = (process.env.SMTP_EMAIL || '').trim();
  const appPassword = (process.env.SMTP_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!fromEmail || !appPassword) {
    throw new Error('SMTP credentials not configured');
  }
  if (!isSafeEmailAddress(fromEmail) || !isSafeEmailAddress(toEmail)) {
    throw new Error('Invalid email address');
  }

  return new Promise<void>((resolve, reject) => {
    const socket = tls.connect({
      host: 'smtp.gmail.com',
      port: 465,
      servername: 'smtp.gmail.com',
      timeout: 15000,
    });

    let buffer = '';
    let settled = false;
    let resolver: ((resp: string) => void) | null = null;
    let rejecter: ((err: Error) => void) | null = null;

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      try {
        socket.destroy();
      } catch {}
      if (rejecter) {
        const r = rejecter;
        resolver = null;
        rejecter = null;
        r(err);
      }
      reject(err);
    };

    const readResponse = (): Promise<string> =>
      new Promise((res, rej) => {
        resolver = res;
        rejecter = rej;
        const lines = buffer.split('\r\n');
        for (let i = 0; i < lines.length - 1; i++) {
          if (/^\d{3} /.test(lines[i])) {
            const full = lines.slice(0, i + 1).join('\r\n');
            buffer = lines.slice(i + 1).join('\r\n');
            resolver = null;
            rejecter = null;
            res(full);
            return;
          }
        }
      });

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      if (!resolver) return;
      const lines = buffer.split('\r\n');
      for (let i = 0; i < lines.length - 1; i++) {
        if (/^\d{3} /.test(lines[i])) {
          const full = lines.slice(0, i + 1).join('\r\n');
          buffer = lines.slice(i + 1).join('\r\n');
          const r = resolver;
          resolver = null;
          rejecter = null;
          r(full);
          return;
        }
      }
    });

    socket.on('timeout', () => fail(new Error('SMTP connection timed out')));
    socket.on('error', (err) => fail(err));

    const sendCmd = async (cmd: string, expectedCode: string) => {
      socket.write(cmd + '\r\n');
      const resp = await readResponse();
      if (!resp.startsWith(expectedCode)) {
        throw new Error(`SMTP error: ${resp.replace(/\r?\n/g, ' ')}`);
      }
      return resp;
    };

    socket.once('secureConnect', async () => {
      try {
        const greeting = await readResponse();
        if (!greeting.startsWith('220')) {
          throw new Error(`SMTP greeting error: ${greeting}`);
        }
        await sendCmd('EHLO zoya-app', '250');
        const authPayload = Buffer.from(`\0${fromEmail}\0${appPassword}`).toString('base64');
        await sendCmd(`AUTH PLAIN ${authPayload}`, '235');
        await sendCmd(`MAIL FROM:<${fromEmail}>`, '250');
        await sendCmd(`RCPT TO:<${toEmail}>`, '250');
        await sendCmd('DATA', '354');

        const encodedSubject = `=?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`;
        const b64Body = Buffer.from(htmlBody, 'utf8')
          .toString('base64')
          .replace(/.{1,76}/g, '$&\r\n')
          .trimEnd();
        const messageId = `<${crypto.randomUUID()}@zoya-assistant>`;
        const message = [
          `From: "Zoya AI Assistant" <${fromEmail}>`,
          `To: <${toEmail}>`,
          `Subject: ${encodedSubject}`,
          `Date: ${new Date().toUTCString()}`,
          `Message-ID: ${messageId}`,
          'MIME-Version: 1.0',
          'Content-Type: text/html; charset=UTF-8',
          'Content-Transfer-Encoding: base64',
          '',
          b64Body,
          '.',
        ].join('\r\n');

        await sendCmd(message, '250');
        try {
          socket.write('QUIT\r\n');
        } catch {}
        if (!settled) {
          settled = true;
          socket.end();
          resolve();
        }
      } catch (err: any) {
        fail(err instanceof Error ? err : new Error(String(err)));
      }
    });
  });
}

// Check if Gmail SMTP OTP service is configured
app.get('/api/auth/parental-otp/status', (req, res) => {
  res.json({ emailConfigured: isSmtpConfigured() });
});

// Send 6-digit Parental Consent OTP to Parent/Guardian Email via Gmail SMTP
app.post('/api/auth/parental-otp/send', async (req, res) => {
  if (!isSmtpConfigured()) {
    return res.status(503).json({
      error:
        'Gmail OTP સર્વિસ હજુ સેટ કરેલી નથી. કૃપા કરીને Settings → Secrets માં SMTP_EMAIL અને SMTP_APP_PASSWORD મૂકો.',
      emailConfigured: false,
    });
  }

  const { guardianName, guardianEmail } = req.body || {};
  const cleanName = typeof guardianName === 'string' ? guardianName.trim().slice(0, 100) : '';
  const cleanEmail = typeof guardianEmail === 'string' ? guardianEmail.trim().toLowerCase() : '';

  if (!cleanName) {
    return res.status(400).json({ error: 'કૃપા કરીને માતા-પિતા/વાલીનું પૂરું નામ દાખલ કરો.' });
  }
  if (!isSafeEmailAddress(cleanEmail)) {
    return res.status(400).json({ error: 'કૃપા કરીને માતા-પિતા/વાલીનું સાચું Email દાખલ કરો.' });
  }

  const now = Date.now();
  const existing = parentalOtpStore.get(cleanEmail);
  if (existing && now - existing.lastSentAt < OTP_RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
    return res.status(429).json({
      error: `કૃપા કરીને ${waitSec} સેકન્ડ પછી ફરીથી OTP મોકલો.`,
    });
  }

  const otpCode = crypto.randomInt(100000, 1000000).toString();
  parentalOtpStore.set(cleanEmail, {
    otpHash: hashOtpCode(cleanEmail, otpCode),
    guardianName: cleanName,
    expiresAt: now + OTP_TTL_MS,
    lastSentAt: now,
    attempts: 0,
  });

  const safeNameHtml = escapeHtml(cleanName);
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #0c1020; color: #f8fafc; border-radius: 16px;">
      <h2 style="margin: 0 0 12px; color: #a78bfa;">Zoya AI Assistant — વાલી મંજૂરી OTP</h2>
      <p style="font-size: 14px; line-height: 1.6; color: #e2e8f0;">
        નમસ્તે <strong>${safeNameHtml}</strong>,
      </p>
      <p style="font-size: 14px; line-height: 1.6; color: #e2e8f0;">
        તમારા બાળક દ્વારા <strong>Zoya AI Assistant</strong> માં Under 18 એકાઉન્ટ માટે માતા-પિતા/વાલીની મંજૂરી માંગવામાં આવી છે.
        જો તમે સંમત હોવ, તો નીચેનો 6-અંકનો OTP કોડ દાખલ કરો:
      </p>
      <div style="margin: 22px 0; padding: 16px; background: #161d3a; border: 1px solid #6366f1; border-radius: 12px; text-align: center;">
        <span style="font-size: 30px; letter-spacing: 8px; font-weight: bold; color: #38bdf8;">${otpCode}</span>
      </div>
      <p style="font-size: 12px; color: #cbd5e1;">
        આ OTP <strong>10 મિનિટ</strong> સુધી જ માન્ય રહેશે. જો તમે આ વિનંતી નથી કરી, તો આ ઈમેલને અવગણો અને કોઈને આ OTP ન આપો.
      </p>
      <hr style="border: none; border-top: 1px solid #232c4a; margin: 18px 0;" />
      <p style="font-size: 11px; color: #94a3b8; margin: 0;">
        Zoya AI Assistant • Shaktisinh Padhiyar • Ahmedabad, Gujarat, India - 380006<br/>
        Support / Grievance: shaktisinhpadhiyar771@gmail.com
      </p>
    </div>
  `;

  try {
    await sendGmailSmtp(cleanEmail, 'Zoya AI Assistant - Parental Consent OTP', html);
    return res.json({
      success: true,
      expiresInSec: Math.floor(OTP_TTL_MS / 1000),
      resendCooldownSec: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
    });
  } catch (err) {
    parentalOtpStore.delete(cleanEmail);
    console.error('[Parental OTP] Gmail SMTP send failed:', err);
    return res.status(502).json({
      error:
        'Gmail થી OTP ઈમેલ મોકલાયો નથી. કૃપા કરીને SMTP_EMAIL અને 16-અક્ષરનો Google App Password ફરીથી તપાસો.',
    });
  }
});

// Verify 6-digit Parental Consent OTP and issue signed verification token
app.post('/api/auth/parental-otp/verify', (req, res) => {
  const { guardianEmail, otp } = req.body || {};
  const cleanEmail = typeof guardianEmail === 'string' ? guardianEmail.trim().toLowerCase() : '';
  const cleanOtp = typeof otp === 'string' ? otp.trim() : '';

  if (!isSafeEmailAddress(cleanEmail) || !/^\d{6}$/.test(cleanOtp)) {
    return res.status(400).json({ error: 'કૃપા કરીને સાચો 6-અંકનો OTP દાખલ કરો.' });
  }

  const entry = parentalOtpStore.get(cleanEmail);
  if (!entry) {
    return res.status(404).json({
      error: 'કોઈ સક્રિય OTP મળ્યો નથી. કૃપા કરીને ફરીથી Send OTP દબાવો.',
    });
  }
  if (Date.now() > entry.expiresAt) {
    parentalOtpStore.delete(cleanEmail);
    return res.status(410).json({
      error: 'OTP નો સમય પૂરો થઈ ગયો છે. કૃપા કરીને નવો OTP મોકલો.',
    });
  }
  if (entry.attempts >= OTP_MAX_ATTEMPTS) {
    parentalOtpStore.delete(cleanEmail);
    return res.status(429).json({
      error: 'વધુ ખોટા પ્રયાસો થયા છે. કૃપા કરીને નવો OTP મોકલો.',
    });
  }

  const enteredHash = hashOtpCode(cleanEmail, cleanOtp);
  if (!safeEqualHex(enteredHash, entry.otpHash)) {
    entry.attempts += 1;
    const remaining = Math.max(0, OTP_MAX_ATTEMPTS - entry.attempts);
    if (remaining === 0) {
      parentalOtpStore.delete(cleanEmail);
      return res.status(429).json({
        error: 'વધુ ખોટા પ્રયાસો થયા છે. કૃપા કરીને નવો OTP મોકલો.',
      });
    }
    return res.status(401).json({
      error: `ખોટો OTP છે. બાકી પ્રયાસો: ${remaining}`,
    });
  }

  // One-time use: remove OTP after successful verification
  parentalOtpStore.delete(cleanEmail);
  const otpVerificationToken = createParentalOtpToken(cleanEmail, entry.guardianName);
  return res.json({
    success: true,
    otpVerificationToken,
    guardianEmail: cleanEmail,
    verifiedAt: new Date().toISOString(),
  });
});

// Sanitize age verification & parental consent payload (strictly requires signed OTP token for Under 18)
function sanitizeAgeVerification(
  input: any,
  requireVerifiedOtp: boolean = true
): {
  ageGroup: '18+' | 'under_18';
  parentalConsent?: {
    guardianName: string;
    guardianEmail: string;
    consented: boolean;
    consentedAt: string;
    otpVerified: boolean;
    otpVerifiedAt?: string;
  };
  verifiedAt: string;
} | null {
  if (!input || typeof input !== 'object') return null;
  const ageGroup = input.ageGroup === 'under_18' ? 'under_18' : input.ageGroup === '18+' ? '18+' : null;
  if (!ageGroup) return null;

  const verifiedAt = typeof input.verifiedAt === 'string' && input.verifiedAt.length <= 64
    ? input.verifiedAt
    : new Date().toISOString();

  if (ageGroup === 'under_18') {
    const pc = input.parentalConsent;
    const guardianName = typeof pc?.guardianName === 'string' ? pc.guardianName.trim().slice(0, 100) : '';
    const guardianEmail = typeof pc?.guardianEmail === 'string' ? pc.guardianEmail.trim().toLowerCase().slice(0, 120) : '';
    const consented = pc?.consented === true;
    if (!guardianName || !isSafeEmailAddress(guardianEmail) || !consented) {
      return null;
    }

    const tokenCheck = verifyParentalOtpToken(
      typeof pc?.otpVerificationToken === 'string' ? pc.otpVerificationToken : '',
      guardianEmail
    );
    if (requireVerifiedOtp && !tokenCheck) {
      return null;
    }

    return {
      ageGroup: 'under_18',
      parentalConsent: {
        guardianName,
        guardianEmail,
        consented: true,
        consentedAt: typeof pc?.consentedAt === 'string' && pc.consentedAt.length <= 64
          ? pc.consentedAt
          : new Date().toISOString(),
        otpVerified: Boolean(tokenCheck),
        ...(tokenCheck ? { otpVerifiedAt: tokenCheck.verifiedAt } : {}),
      },
      verifiedAt,
    };
  }

  return { ageGroup: '18+', verifiedAt };
}

// Strict Register endpoint: Registers user with optional Face ID Biometrics
app.post('/api/auth/register', (req, res) => {
  const { name, emailOrPhone, password, faceBiometrics, ageVerification } = req.body;
  if (!name || !emailOrPhone || !password) {
    return res.status(400).json({ error: 'બધી વિગતો ભરવી જરૂરી છે.' });
  }

  const sanitizedAge = sanitizeAgeVerification(ageVerification, true);
  if (ageVerification && !sanitizedAge) {
    return res.status(400).json({
      error:
        '18 થી નીચેના યુઝર્સ માટે માતા-પિતા/વાલીનું નામ, સાચું email, OTP વેરિફિકેશન અને મંજૂરીનું checkbox જરૂરી છે.',
    });
  }

  const normalized = emailOrPhone.trim().toLowerCase();
  const users = loadUsers();

  if (users[normalized]) {
    return res.status(409).json({
      error: 'આ એકાઉન્ટ પહેલેથી જ રજીસ્ટર્ડ છે. કૃપા કરીને Login કરો.',
    });
  }

  const minimalFace =
    faceBiometrics && faceBiometrics.hash && faceBiometrics.histogram
      ? { hash: String(faceBiometrics.hash), histogram: faceBiometrics.histogram }
      : null;

  const uid = 'user_' + crypto.randomBytes(8).toString('hex');
  const effectivePlan = isEmailAlwaysPro(normalized) ? 'Pro' : 'Free';
  const newUser = {
    uid,
    name: name.trim(),
    email: normalized,
    passwordHash: hashPassword(password),
    faceBiometrics: minimalFace,
    ageVerification: sanitizedAge || null,
    plan: effectivePlan,
    createdAt: new Date().toISOString(),
  };

  users[normalized] = newUser as any;
  saveUsers(users);

  const sessionToken = createUserSessionToken(newUser.uid, newUser.email, 'password');
  setUserSessionCookie(req, res, sessionToken);

  res.json({
    success: true,
    sessionToken,
    user: {
      uid: newUser.uid,
      name: newUser.name,
      email: newUser.email,
      photoURL: '',
      authProvider: 'password',
      plan: effectivePlan,
      isPro: effectivePlan === 'Pro',
      ageVerification: newUser.ageVerification || undefined,
    },
  });
});

// Strict Real-Time Face Login endpoint: Checks live face against enrolled faces
app.post('/api/auth/face-login', (req, res) => {
  const { hash, histogram, photo } = req.body;
  if (!hash || !histogram) {
    return res.status(400).json({ error: 'ફેસ બાયોમેટ્રિક ડેટા મળ્યો નથી.' });
  }

  const users = loadUsers();
  const enrolledUsers = Object.values(users).filter(
    (u: any) => u.faceBiometrics && u.faceBiometrics.hash
  );

  // If no user has ever enrolled their face during Sign Up
  if (enrolledUsers.length === 0) {
    return res.status(404).json({
      error:
        'કોઈ ફેસ ડેટા રજીસ્ટર થયેલો નથી. કૃપા કરીને પહેલા Sign Up કરો અને તમારો ફેસ સેટ કરો.',
    });
  }

  // Compare live scanned face against all registered faces
  let bestMatch: any = null;
  let bestScore = 0;

  for (const user of enrolledUsers) {
    const score = compareServerFaceFeatures(
      hash,
      histogram,
      (user as any).faceBiometrics.hash,
      (user as any).faceBiometrics.histogram
    );
    if (score > bestScore) {
      bestScore = score;
      bestMatch = user;
    }
  }

  // Threshold: >= 68% similarity is a genuine biometric match
  if (bestScore >= 68 && bestMatch) {
    if (bestMatch.isBlocked) {
      return res.status(403).json({
        error: 'આ એકાઉન્ટ Admin દ્વારા Block કરવામાં આવ્યું છે. કૃપા કરીને Support નો સંપર્ક કરો.',
      });
    }

    const sessionToken = createUserSessionToken(
      bestMatch.uid,
      bestMatch.email,
      'biometric'
    );
    setUserSessionCookie(req, res, sessionToken);

    const effectivePlan = getEffectiveUserPlan(bestMatch);
    return res.json({
      success: true,
      matchScore: Math.round(bestScore),
      sessionToken,
      user: {
        uid: bestMatch.uid,
        name: bestMatch.name,
        email: bestMatch.email,
        role: bestMatch.role || 'User',
        plan: effectivePlan,
        isPro: effectivePlan === 'Pro',
        photoURL: '',
        authProvider: 'biometric',
        ageVerification: bestMatch.ageVerification || undefined,
      },
    });
  }

  // Face does not match registered biometrics
  return res.status(401).json({
    error: `ફેસ ઓળખાયો નથી (મેચ સ્કોર: ${Math.round(bestScore)}%). કૃપા કરીને રજીસ્ટર્ડ ફેસ બતાવો અથવા પાસવર્ડથી લૉગિન કરો.`,
  });
});

// Strict Login endpoint: Verifies that account exists AND password matches strictly
app.post('/api/auth/login', (req, res) => {
  const { emailOrPhone, password } = req.body;
  if (!emailOrPhone || !password) {
    return res.status(400).json({ error: 'Email અને Password દાખલ કરો.' });
  }

  const normalized = emailOrPhone.trim().toLowerCase();
  const users = loadUsers();

  const user = users[normalized];
  if (!user) {
    // STRICT REJECTION: User has NOT signed up!
    return res.status(404).json({
      error: 'આ એકાઉન્ટ રજીસ્ટર થયેલું નથી. કૃપા કરીને પહેલા Sign Up કરો.',
    });
  }

  // STRICT VERIFICATION: Verify Password matches using salted scrypt (auto-upgrading legacy SHA-256 hashes)
  const check = verifyPassword(password, user.passwordHash);
  if (!check.valid) {
    return res.status(401).json({
      error: 'ખોટો પાસવર્ડ છે. કૃપા કરીને સાચો પાસવર્ડ દાખલ કરો.',
    });
  }
  if (check.needsUpgrade) {
    user.passwordHash = hashPassword(password);
  }

  // Check if account is blocked by Admin
  if (user.isBlocked) {
    return res.status(403).json({
      error: 'આ એકાઉન્ટ Admin દ્વારા Block કરવામાં આવ્યું છે. કૃપા કરીને Support નો સંપર્ક કરો.',
    });
  }

  // Update last active
  user.lastActive = new Date().toISOString();
  saveUsers(users);

  const sessionToken = createUserSessionToken(user.uid, user.email, 'password');
  setUserSessionCookie(req, res, sessionToken);
  const effectivePlan = getEffectiveUserPlan(user);

  res.json({
    success: true,
    sessionToken,
    user: {
      uid: user.uid,
      name: user.name,
      email: user.email,
      role: user.role || 'User',
      plan: effectivePlan,
      isPro: effectivePlan === 'Pro',
      photoURL: '',
      authProvider: 'password',
      ageVerification: (user as any).ageVerification || undefined,
    },
  });
});

// Self-service account & biometric data deletion endpoint (DPDP Act right to erasure / withdraw consent)
app.post('/api/auth/delete-account', async (req, res) => {
  try {
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';

    let verifiedUid: string | null = null;
    let verifiedEmail: string | null = null;

    if (bearerToken) {
      // Check server-issued session token first (password / biometric login)
      const session = verifyUserSessionToken(bearerToken);
      if (session) {
        verifiedUid = session.uid;
        verifiedEmail = session.email;
      } else {
        // Otherwise verify as a Firebase Auth ID token (Google Sign-In)
        const fbUser = await verifyFirebaseIdToken(bearerToken);
        if (fbUser) {
          verifiedUid = fbUser.uid;
          verifiedEmail = fbUser.email || null;
        }
      }
    }

    const users = loadUsers();

    // Fallback identity verification for password accounts without an active in-memory session token
    if (!verifiedUid && !verifiedEmail) {
      const { email, password } = req.body || {};
      if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
        return res.status(401).json({
          error: 'ઓળખ ચકાસવા માટે કૃપા કરીને સાચો પાસવર્ડ દાખલ કરો અથવા ફરીથી લોગિન કરો.',
        });
      }
      const normalized = email.trim().toLowerCase();
      const targetUser = users[normalized];
      if (!targetUser || !targetUser.passwordHash) {
        return res.status(401).json({
          error: 'એકાઉન્ટ ચકાસી શકાયું નથી. કૃપા કરીને ફરીથી લોગિન કરીને પ્રયાસ કરો.',
        });
      }
      if (!verifyPassword(password, targetUser.passwordHash).valid) {
        return res.status(401).json({
          error: 'ખોટો પાસવર્ડ છે. કૃપા કરીને સાચો પાસવર્ડ દાખલ કરો.',
        });
      }
      verifiedUid = targetUser.uid;
      verifiedEmail = normalized;
    }

    let deletedServerRecord = false;
    if (verifiedEmail && users[verifiedEmail]) {
      delete users[verifiedEmail];
      deletedServerRecord = true;
    }
    if (verifiedUid) {
      for (const [key, val] of Object.entries(users)) {
        if ((val as any)?.uid === verifiedUid) {
          delete users[key];
          deletedServerRecord = true;
        }
      }
    }

    if (deletedServerRecord) {
      saveUsers(users);
    }

    clearUserSessionCookie(req, res);
    return res.json({
      success: true,
      deletedServerRecord,
    });
  } catch (err) {
    console.error('[Auth] Account deletion error:', err);
    return res.status(500).json({
      error: 'એકાઉન્ટ ડિલીટ કરતી વખતે સમસ્યા આવી. કૃપા કરીને થોડી વાર પછી ફરી પ્રયાસ કરો.',
    });
  }
});

app.post('/api/auth/logout', (req, res) => {
  clearUserSessionCookie(req, res);
  res.json({ success: true });
});

/* =========================================================
   ADMIN PANEL REST APIs (The 6 Core Video Modules)
========================================================= */

// Sync real Google-authenticated user profile to server admin store (verified Firebase ID token required)
app.post('/api/auth/sync-google', async (req, res) => {
  const authHeader = req.headers.authorization || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verified = idToken ? await verifyFirebaseIdToken(idToken) : null;
  if (!verified || !verified.uid) {
    return res.status(401).json({ error: 'Valid Firebase authentication token required' });
  }

  const { name, photoURL, ageVerification } = req.body || {};
  const normalized = (verified.email || String(req.body?.email || '')).trim().toLowerCase();
  if (!normalized) {
    return res.status(400).json({ error: 'Verified email is required' });
  }

  const users = loadUsers();
  const now = new Date().toISOString();
  const sanitizedAge = sanitizeAgeVerification(ageVerification, true);
  if (ageVerification && !sanitizedAge) {
    return res.status(400).json({
      error:
        '18 થી નીચેના યુઝર્સ માટે માતા-પિતા/વાલીનું OTP વેરિફિકેશન જરૂરી છે.',
    });
  }

  if (users[normalized]) {
    users[normalized].uid = verified.uid;
    users[normalized].name = name ? String(name).trim().slice(0, 100) : users[normalized].name;
    users[normalized].photoURL = photoURL ? String(photoURL).slice(0, 1500) : users[normalized].photoURL || '';
    users[normalized].lastActive = now;
    users[normalized].authProvider = 'google';
    users[normalized].isVerified = true;
    if (isEmailAlwaysPro(normalized)) {
      users[normalized].plan = 'Pro';
    }
    if (sanitizedAge) {
      users[normalized].ageVerification = sanitizedAge;
    }
  } else {
    users[normalized] = {
      uid: verified.uid,
      name: (name ? String(name).trim() : normalized.split('@')[0]).slice(0, 100),
      email: normalized,
      photoURL: photoURL ? String(photoURL).slice(0, 1500) : '',
      authProvider: 'google',
      faceBiometrics: null,
      ageVerification: sanitizedAge || null,
      isVerified: true,
      isBlocked: false,
      role: 'User',
      plan: isEmailAlwaysPro(normalized) ? 'Pro' : 'Free',
      voiceQueries: 0,
      voiceMinutes: 0,
      createdAt: now,
      lastActive: now,
    };
  }
  saveUsers(users);
  const syncedUser = users[normalized];
  const effectivePlan = getEffectiveUserPlan(syncedUser);
  res.json({
    success: true,
    user: {
      uid: syncedUser.uid,
      name: syncedUser.name,
      email: syncedUser.email,
      role: syncedUser.role || 'User',
      plan: effectivePlan,
      isPro: effectivePlan === 'Pro',
    },
  });
});

/* =========================================================
   ₹499 LIFETIME PRO MEMBERSHIP & YOUPI-PG MANUAL UPI FLOW
========================================================= */

app.get('/api/payments/pro-status', async (req, res) => {
  const authUser = await resolveAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'કૃપા કરીને પહેલા Login કરો.' });
  }

  const users = loadUsers();
  const txns = loadTransactions();
  const cleanEmail = authUser.email;
  const userRec =
    (cleanEmail && users[cleanEmail]) ||
    Object.values(users).find((u: any) => u?.uid === authUser.uid) ||
    null;

  const isPro =
    isEmailAlwaysPro(cleanEmail) ||
    Boolean(userRec && isUserProRecord(userRec, users));
  const plan: 'Pro' | 'Free' = isPro ? 'Pro' : 'Free';

  const latestPayment =
    txns.find(
      (t: any) =>
        (cleanEmail && String(t.userEmail || '').toLowerCase() === cleanEmail) ||
        (authUser.uid && t.uid === authUser.uid)
    ) || null;

  const merchantUpiId = (process.env.MERCHANT_UPI_ID || '').trim();
  const merchantName = (process.env.MERCHANT_NAME || 'Zoya AI Assistant').trim();

  return res.json({
    success: true,
    email: cleanEmail,
    plan,
    isPro,
    isAllowlistedPro: isEmailAlwaysPro(cleanEmail),
    lifetimePriceInr: LIFETIME_PRO_PRICE_INR,
    merchantUpiConfigured: Boolean(merchantUpiId),
    merchantUpiId: merchantUpiId || null,
    merchantName,
    latestPayment,
  });
});

app.post('/api/payments/submit-utr', async (req, res) => {
  const authUser = await resolveAuthenticatedUser(req);
  if (!authUser || !authUser.email) {
    return res.status(401).json({ error: 'સત્ર પૂર્ણ થયું છે. કૃપા કરીને ફરીથી Login કરો.' });
  }

  const users = loadUsers();
  const cleanEmail = authUser.email;
  const userRec =
    users[cleanEmail] ||
    Object.values(users).find((u: any) => u?.uid === authUser.uid) ||
    null;

  if (isEmailAlwaysPro(cleanEmail) || isUserProRecord(userRec, users)) {
    return res.status(400).json({ error: 'તમારું એકાઉન્ટ પહેલેથી જ Lifetime Pro છે!' });
  }

  const rawUtr = typeof req.body?.utr === 'string' ? req.body.utr.trim().toUpperCase() : '';
  if (!/^[A-Z0-9]{10,22}$/.test(rawUtr)) {
    return res.status(400).json({
      error: 'કૃપા કરીને સાચો UTR નંબર દાખલ કરો (10 થી 22 અક્ષર/અંક, જેમ કે 12-અંકનો UPI UTR નંબર).',
    });
  }

  const txns = loadTransactions();
  const dupUtr = txns.find(
    (t: any) =>
      typeof t.utr === 'string' &&
      t.utr.trim().toUpperCase() === rawUtr &&
      t.status !== 'Rejected'
  );
  if (dupUtr) {
    return res.status(409).json({
      error: 'આ UTR નંબર પહેલેથી જ સબમિટ થયેલો છે. કૃપા કરીને સાચો UTR નંબર તપાસો.',
    });
  }

  const existingPending = txns.find(
    (t: any) =>
      String(t.userEmail || '').toLowerCase() === cleanEmail &&
      t.status === 'Pending'
  );
  if (existingPending) {
    return res.status(409).json({
      error: `તમારો અગાઉનો UTR (${existingPending.utr}) હાલ Admin મંજૂરી માટે બાકી (Pending) છે.`,
    });
  }

  const orderId =
    'ZOYA' +
    Date.now().toString().slice(-8) +
    crypto.randomBytes(2).toString('hex').toUpperCase();

  const newTxn = {
    id: orderId,
    uid: authUser.uid,
    userEmail: cleanEmail,
    userName: userRec?.name || cleanEmail.split('@')[0] || 'Zoya User',
    plan: `Lifetime Pro (₹${LIFETIME_PRO_PRICE_INR})`,
    amount: LIFETIME_PRO_PRICE_INR,
    utr: rawUtr,
    gateway: 'YouPI-PG Manual UPI',
    status: 'Pending',
    date: new Date().toISOString(),
    commission: 0,
  };

  txns.unshift(newTxn);
  saveTransactions(txns);

  return res.json({
    success: true,
    transaction: newTxn,
    plan: 'Free',
    isPro: false,
  });
});

/* =========================================================
   CALLS, CONTACTS & CALL LOGS APIs (Per-User Scoped)
========================================================= */

app.get('/api/calls/data', async (req, res) => {
  const authUser = await resolveAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'કૃપા કરીને પહેલા Login કરો.' });
  }
  const key = getCallStorageKey(authUser);
  const allContacts = loadAllContacts();
  const allLogs = loadAllCallLogs();
  return res.json({
    success: true,
    contacts: Array.isArray(allContacts[key]) ? allContacts[key] : [],
    callLogs: Array.isArray(allLogs[key]) ? allLogs[key].slice(0, 50) : [],
  });
});

app.post('/api/calls/contacts', async (req, res) => {
  const authUser = await resolveAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'કૃપા કરીને પહેલા Login કરો.' });
  }
  const { id, name, phone, label } = req.body || {};
  const cleanName = typeof name === 'string' ? name.trim().slice(0, 60) : '';
  const cleanPhone = sanitizePhoneNumber(typeof phone === 'string' ? phone : '');
  const cleanLabel = typeof label === 'string' ? label.trim().slice(0, 30) : 'Personal';

  if (!cleanName) {
    return res.status(400).json({ error: 'કૃપા કરીને કોન્ટેક્ટનું નામ લખો.' });
  }
  if (!cleanPhone) {
    return res.status(400).json({ error: 'કૃપા કરીને સાચો ફોન નંબર દાખલ કરો.' });
  }

  const key = getCallStorageKey(authUser);
  const allContacts = loadAllContacts();
  const list: StoredContact[] = Array.isArray(allContacts[key]) ? allContacts[key] : [];
  const now = new Date().toISOString();

  let savedContact: StoredContact;
  if (typeof id === 'string' && id.trim()) {
    const idx = list.findIndex((c) => c.id === id.trim());
    if (idx === -1) {
      return res.status(404).json({ error: 'Contact મળ્યો નથી.' });
    }
    list[idx] = {
      ...list[idx],
      name: cleanName,
      phone: cleanPhone,
      label: cleanLabel || 'Personal',
      updatedAt: now,
    };
    savedContact = list[idx];
  } else {
    savedContact = {
      id: 'cnt_' + crypto.randomBytes(6).toString('hex'),
      name: cleanName,
      phone: cleanPhone,
      label: cleanLabel || 'Personal',
      createdAt: now,
      updatedAt: now,
    };
    list.unshift(savedContact);
  }

  allContacts[key] = list.slice(0, 300);
  saveAllContacts(allContacts);
  return res.json({ success: true, contact: savedContact, contacts: allContacts[key] });
});

app.post('/api/calls/contacts/bulk', async (req, res) => {
  const authUser = await resolveAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'કૃપા કરીને પહેલા Login કરો.' });
  }
  const rawItems = Array.isArray(req.body?.contacts) ? req.body.contacts : null;
  if (!rawItems || rawItems.length === 0) {
    return res.status(400).json({ error: 'કોઈ માન્ય કોન્ટેક્ટ મળ્યા નથી.' });
  }

  const key = getCallStorageKey(authUser);
  const allContacts = loadAllContacts();
  const list: StoredContact[] = Array.isArray(allContacts[key]) ? allContacts[key] : [];
  const existingByPhone = new Map<string, number>();
  list.forEach((c, idx) => {
    const clean = sanitizePhoneNumber(c.phone);
    if (clean) existingByPhone.set(clean, idx);
  });

  const now = new Date().toISOString();
  let addedCount = 0;
  let updatedCount = 0;

  for (const item of rawItems.slice(0, 300)) {
    const cleanName = typeof item?.name === 'string' ? item.name.trim().slice(0, 60) : '';
    const cleanPhone = sanitizePhoneNumber(typeof item?.phone === 'string' ? item.phone : '');
    const cleanLabel = typeof item?.label === 'string' && item.label.trim()
      ? item.label.trim().slice(0, 30)
      : 'Phonebook';
    if (!cleanName || !cleanPhone) continue;

    const existingIdx = existingByPhone.get(cleanPhone);
    if (typeof existingIdx === 'number') {
      list[existingIdx] = {
        ...list[existingIdx],
        name: cleanName,
        label: list[existingIdx].label || cleanLabel,
        updatedAt: now,
      };
      updatedCount += 1;
    } else {
      const created: StoredContact = {
        id: 'cnt_' + crypto.randomBytes(6).toString('hex'),
        name: cleanName,
        phone: cleanPhone,
        label: cleanLabel,
        createdAt: now,
        updatedAt: now,
      };
      list.unshift(created);
      existingByPhone.set(cleanPhone, 0);
      // Re-index existing map lazily by rebuilding if needed or simply skip exact index drift
      list.forEach((c, idx) => {
        const p = sanitizePhoneNumber(c.phone);
        if (p) existingByPhone.set(p, idx);
      });
      addedCount += 1;
    }
  }

  allContacts[key] = list.slice(0, 300);
  saveAllContacts(allContacts);
  return res.json({
    success: true,
    addedCount,
    updatedCount,
    contacts: allContacts[key],
  });
});

app.delete('/api/calls/contacts/:id', async (req, res) => {
  const authUser = await resolveAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'કૃપા કરીને પહેલા Login કરો.' });
  }
  const contactId = String(req.params.id || '').trim();
  const key = getCallStorageKey(authUser);
  const allContacts = loadAllContacts();
  const list: StoredContact[] = Array.isArray(allContacts[key]) ? allContacts[key] : [];
  const filtered = list.filter((c) => c.id !== contactId);
  if (filtered.length === list.length) {
    return res.status(404).json({ error: 'Contact મળ્યો નથી.' });
  }
  allContacts[key] = filtered;
  saveAllContacts(allContacts);
  return res.json({ success: true, contacts: filtered });
});

app.post('/api/calls/logs', async (req, res) => {
  const authUser = await resolveAuthenticatedUser(req);
  if (!authUser) {
    return res.status(401).json({ error: 'કૃપા કરીને પહેલા Login કરો.' });
  }
  const { targetName, phoneNumber, type, status, durationSec } = req.body || {};
  const callType: 'phone' | 'zoya_voice' = type === 'zoya_voice' ? 'zoya_voice' : 'phone';
  const cleanPhone =
    callType === 'zoya_voice'
      ? 'Zoya Live Voice'
      : sanitizePhoneNumber(typeof phoneNumber === 'string' ? phoneNumber : '');

  if (callType === 'phone' && !cleanPhone) {
    return res.status(400).json({ error: 'માન્ય ફોન નંબર જરૂરી છે.' });
  }

  const cleanTarget =
    typeof targetName === 'string' && targetName.trim()
      ? targetName.trim().slice(0, 80)
      : cleanPhone;

  const key = getCallStorageKey(authUser);
  const allLogs = loadAllCallLogs();
  const logs: StoredCallLog[] = Array.isArray(allLogs[key]) ? allLogs[key] : [];
  const validStatuses = new Set(['dialed', 'completed', 'answered', 'rejected']);
  const safeStatus: StoredCallLog['status'] = validStatuses.has(status)
    ? status
    : 'dialed';

  const newLog: StoredCallLog = {
    id: 'call_' + crypto.randomBytes(6).toString('hex'),
    targetName: cleanTarget,
    phoneNumber: cleanPhone,
    type: callType,
    status: safeStatus,
    ...(typeof durationSec === 'number' && durationSec >= 0
      ? { durationSec: Math.round(durationSec) }
      : {}),
    timestamp: new Date().toISOString(),
  };

  logs.unshift(newLog);
  allLogs[key] = logs.slice(0, 60);
  saveAllCallLogs(allLogs);
  return res.json({ success: true, log: newLog, callLogs: allLogs[key] });
});

app.get('/api/admin/auth/status', (req, res) => {
  res.json({ needsSetup: isAdminSetupRequired() });
});

app.post('/api/admin/auth/setup', (req, res) => {
  if (!isAdminSetupRequired()) {
    return res.status(403).json({
      error: 'Admin credentials are already configured.',
    });
  }
  const { adminId, password } = req.body || {};
  const cleanId = typeof adminId === 'string' ? adminId.trim() : '';
  const cleanPass = typeof password === 'string' ? password : '';
  if (cleanId.length < 3) {
    return res.status(400).json({ error: 'Admin ID must be at least 3 characters.' });
  }
  if (cleanPass.length < 8) {
    return res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
  }

  const record: AdminCredsRecord = {
    username: cleanId.slice(0, 64),
    passwordHash: hashPassword(cleanPass),
    createdAt: new Date().toISOString(),
  };
  try {
    fs.writeFileSync(ADMIN_CREDS_FILE, JSON.stringify(record, null, 2), {
      encoding: 'utf-8',
      flag: 'wx',
    });
  } catch {
    return res.status(403).json({ error: 'Admin credentials are already configured.' });
  }

  const token = createAdminSessionToken(record.username);
  return res.json({
    success: true,
    token,
    admin: {
      username: record.username,
      role: 'Root Super Admin',
    },
  });
});

app.post('/api/admin/auth/login', (req, res) => {
  const { adminId, password } = req.body || {};
  if (typeof adminId !== 'string' || typeof password !== 'string' || !adminId.trim() || !password) {
    return res.status(400).json({ error: 'Admin ID અને Password દાખલ કરવા જરૂરી છે.' });
  }

  const enteredId = adminId.trim();
  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  const envUser = (process.env.ADMIN_USERNAME || 'admin').trim();

  if (envPass) {
    // Environment variable secret always overrides any claimed fallback hash
    const idOk = safeEqualHex(hashLegacySha256(enteredId), hashLegacySha256(envUser));
    const passOk = safeEqualHex(hashLegacySha256(password), hashLegacySha256(envPass));
    if (idOk && passOk) {
      const token = createAdminSessionToken(envUser);
      return res.json({
        success: true,
        token,
        admin: { username: envUser, role: 'Root Super Admin' },
      });
    }
    return res.status(401).json({
      error: 'અમાન્ય Admin ID અથવા Password. કૃપા કરીને સાચી વિગતો દાખલ કરો.',
    });
  }

  const stored = loadAdminCreds();
  if (!stored) {
    return res.status(403).json({
      error: 'Admin password is not set up yet. Complete first-run setup first.',
      needsSetup: true,
    });
  }

  const idOk = safeEqualHex(hashLegacySha256(enteredId), hashLegacySha256(stored.username));
  const passCheck = verifyPassword(password, stored.passwordHash);
  if (idOk && passCheck.valid) {
    const token = createAdminSessionToken(stored.username);
    return res.json({
      success: true,
      token,
      admin: { username: stored.username, role: 'Root Super Admin' },
    });
  }

  return res.status(401).json({
    error: 'અમાન્ય Admin ID અથવા Password. કૃપા કરીને સાચી વિગતો દાખલ કરો.',
  });
});

// Protect all /api/admin/* endpoints below with verified Admin Bearer token
app.use('/api/admin', (req, res, next) => {
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  return requireAdminAuth(req, res, next);
});

// 1. USER MANAGEMENT: View, Verify, Block, and Manage
app.get('/api/admin/users', (req, res) => {
  const users = loadUsers();
  const safeList = Object.values(users).map((u: any) => ({
    uid: u.uid,
    name: u.name,
    email: u.email,
    isVerified: u.isVerified !== false,
    isBlocked: u.isBlocked === true,
    role: u.role || 'User',
    plan: getEffectiveUserPlan(u),
    isPro: isUserProRecord(u, users),
    voiceQueries: u.voiceQueries || 0,
    voiceMinutes: u.voiceMinutes || 0,
    hasFaceId: Boolean(u.faceBiometrics && u.faceBiometrics.hash),
    facePhoto: '',
    createdAt: u.createdAt || new Date().toISOString(),
    lastActive: u.lastActive || u.createdAt || new Date().toISOString(),
  }));
  res.json({ success: true, users: safeList });
});

app.post('/api/admin/users/toggle-block', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });
  const users = loadUsers();
  const normalized = email.trim().toLowerCase();
  if (!users[normalized]) {
    return res.status(404).json({ error: 'User not found' });
  }
  users[normalized].isBlocked = !users[normalized].isBlocked;
  saveUsers(users);
  res.json({ success: true, isBlocked: users[normalized].isBlocked });
});

app.post('/api/admin/users/toggle-verify', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });
  const users = loadUsers();
  const normalized = email.trim().toLowerCase();
  if (!users[normalized]) {
    return res.status(404).json({ error: 'User not found' });
  }
  users[normalized].isVerified = !users[normalized].isVerified;
  saveUsers(users);
  res.json({ success: true, isVerified: users[normalized].isVerified });
});

app.post('/api/admin/users/update-role', (req, res) => {
  const { email, role } = req.body;
  if (!email || !role) return res.status(400).json({ error: 'Email and role required' });
  const users = loadUsers();
  const normalized = email.trim().toLowerCase();
  if (!users[normalized]) {
    return res.status(404).json({ error: 'User not found' });
  }
  users[normalized].role = role;
  saveUsers(users);
  res.json({ success: true, role });
});

app.post('/api/admin/users/create', (req, res) => {
  const { name, email, password, role, plan } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  const users = loadUsers();
  const normalized = email.trim().toLowerCase();
  if (users[normalized]) {
    return res.status(409).json({ error: 'User already exists with this email' });
  }

  const newUser = {
    uid: 'user_' + crypto.randomBytes(8).toString('hex'),
    name: name.trim(),
    email: normalized,
    passwordHash: hashPassword(password),
    faceBiometrics: null,
    isVerified: true,
    isBlocked: false,
    role: role || 'User',
    plan: plan || 'Free',
    voiceQueries: 0,
    voiceMinutes: 0,
    createdAt: new Date().toISOString(),
    lastActive: new Date().toISOString(),
  };

  users[normalized] = newUser as any;
  saveUsers(users);
  const { passwordHash: _omit, ...safeUser } = newUser;
  res.json({ success: true, user: safeUser });
});

app.delete('/api/admin/users/:email', (req, res) => {
  const email = decodeURIComponent(req.params.email).trim().toLowerCase();
  const users = loadUsers();
  if (!users[email]) {
    return res.status(404).json({ error: 'User not found' });
  }
  delete users[email];
  saveUsers(users);
  res.json({ success: true, message: 'User deleted' });
});

// 2. CONTENT MANAGEMENT: Banners, Quick Prompts, Categories (Bina App Update Ke!)
app.get('/api/admin/content', (req, res) => {
  const content = loadContent();
  res.json({ success: true, content });
});

app.post('/api/admin/content/prompts', (req, res) => {
  const { prompts } = req.body;
  if (!Array.isArray(prompts)) {
    return res.status(400).json({ error: 'Prompts array required' });
  }
  const content = loadContent();
  content.suggestedPrompts = prompts;
  saveContent(content);
  res.json({ success: true, suggestedPrompts: prompts });
});

app.post('/api/admin/content/banners', (req, res) => {
  const { banners } = req.body;
  if (!Array.isArray(banners)) {
    return res.status(400).json({ error: 'Banners array required' });
  }
  const content = loadContent();
  content.banners = banners;
  saveContent(content);
  res.json({ success: true, banners });
});

// 3. PAYMENTS & TRANSACTIONS: Payments, Refunds, Failed Txns, Commissions
app.get('/api/admin/transactions', (req, res) => {
  const txns = loadTransactions();
  res.json({ success: true, transactions: txns });
});

app.post('/api/admin/transactions/approve', (req, res) => {
  const { id } = req.body || {};
  if (!id) return res.status(400).json({ error: 'Transaction ID required' });
  const txns = loadTransactions();
  const txn = txns.find((t: any) => t.id === id);
  if (!txn) return res.status(404).json({ error: 'Transaction not found' });
  if (txn.status !== 'Pending') {
    return res.status(400).json({
      error: `Only Pending transactions can be approved (current status: ${txn.status}).`,
    });
  }

  const now = new Date().toISOString();
  txn.status = 'Successful';
  txn.approvedAt = now;
  txn.approvedBy = (req as any).adminUser || 'Admin';
  saveTransactions(txns);

  const users = loadUsers();
  const cleanEmail = String(txn.userEmail || '').trim().toLowerCase();
  if (cleanEmail) {
    if (users[cleanEmail]) {
      users[cleanEmail].plan = 'Pro';
      users[cleanEmail].proUnlockedAt = now;
      users[cleanEmail].proTransactionId = txn.id;
    } else {
      users[cleanEmail] = {
        uid: txn.uid || 'user_' + crypto.randomBytes(6).toString('hex'),
        name: txn.userName || cleanEmail.split('@')[0],
        email: cleanEmail,
        isVerified: true,
        isBlocked: false,
        role: 'User',
        plan: 'Pro',
        proUnlockedAt: now,
        proTransactionId: txn.id,
        voiceQueries: 0,
        voiceMinutes: 0,
        createdAt: now,
        lastActive: now,
      };
    }
    saveUsers(users);
  }

  res.json({ success: true, transaction: txn, upgradedEmail: cleanEmail });
});

app.post('/api/admin/transactions/reject', (req, res) => {
  const { id, reason } = req.body || {};
  if (!id) return res.status(400).json({ error: 'Transaction ID required' });
  const txns = loadTransactions();
  const txn = txns.find((t: any) => t.id === id);
  if (!txn) return res.status(404).json({ error: 'Transaction not found' });
  if (txn.status !== 'Pending') {
    return res.status(400).json({
      error: `Only Pending transactions can be rejected (current status: ${txn.status}).`,
    });
  }

  txn.status = 'Rejected';
  txn.rejectionReason =
    typeof reason === 'string' && reason.trim()
      ? reason.trim().slice(0, 200)
      : 'UTR નંબર બેંક સ્ટેટમેન્ટ સાથે મેચ થયો નથી';
  txn.rejectedAt = new Date().toISOString();
  txn.rejectedBy = (req as any).adminUser || 'Admin';
  saveTransactions(txns);

  res.json({ success: true, transaction: txn });
});

app.post('/api/admin/transactions/refund', (req, res) => {
  const { id, refundReason } = req.body;
  if (!id) return res.status(400).json({ error: 'Transaction ID required' });
  const txns = loadTransactions();
  const txn = txns.find((t: any) => t.id === id);
  if (!txn) return res.status(404).json({ error: 'Transaction not found' });
  txn.status = 'Refunded';
  txn.refundReason = refundReason || 'Refund processed by Admin';
  txn.refundedAt = new Date().toISOString();
  saveTransactions(txns);

  const cleanEmail = String(txn.userEmail || '').trim().toLowerCase();
  if (cleanEmail && !isEmailAlwaysPro(cleanEmail)) {
    const users = loadUsers();
    if (users[cleanEmail] && users[cleanEmail].proTransactionId === txn.id) {
      users[cleanEmail].plan = 'Free';
      saveUsers(users);
    }
  }

  res.json({ success: true, transaction: txn });
});

// 4. NOTIFICATIONS: Important Updates, Offers, Announcements
app.get('/api/admin/notifications', (req, res) => {
  const notifs = loadNotifications();
  res.json({ success: true, notifications: notifs });
});

app.post('/api/admin/notifications/send', (req, res) => {
  const { title, message, category, target } = req.body;
  if (!title || !message) {
    return res.status(400).json({ error: 'Title and message required' });
  }
  const notifs = loadNotifications();
  const users = loadUsers();
  const newNotif = {
    id: 'notif_' + Date.now(),
    title,
    message,
    category: category || 'Important Update',
    target: target || 'all',
    sentAt: new Date().toISOString(),
    reachCount: Object.keys(users).length,
  };
  notifs.unshift(newNotif);
  saveNotifications(notifs);
  res.json({ success: true, notification: newNotif });
});

// 5. REPORTS & ANALYTICS: Real metrics computed from actual stored records & live server telemetry
function buildTimeSeries(users: any[], txns: any[], range: '24H' | '7D' | '30D' | '1Y') {
  const now = new Date();
  const buckets: { label: string; start: number; end: number; signups: number; revenue: number; txnCount: number }[] = [];

  if (range === '24H') {
    for (let i = 5; i >= 0; i--) {
      const end = now.getTime() - i * 4 * 3600 * 1000;
      const start = end - 4 * 3600 * 1000;
      const d = new Date(end);
      const label = `${String(d.getHours()).padStart(2, '0')}:00`;
      buckets.push({ label, start, end, signups: 0, revenue: 0, txnCount: 0 });
    }
  } else if (range === '7D') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const start = d.getTime();
      const end = start + 24 * 3600 * 1000;
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      buckets.push({ label, start, end, signups: 0, revenue: 0, txnCount: 0 });
    }
  } else if (range === '30D') {
    for (let i = 5; i >= 0; i--) {
      const end = now.getTime() - i * 5 * 24 * 3600 * 1000;
      const start = end - 5 * 24 * 3600 * 1000;
      const d = new Date(end);
      const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      buckets.push({ label, start, end, signups: 0, revenue: 0, txnCount: 0 });
    }
  } else {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      buckets.push({ label, start: d.getTime(), end: next.getTime(), signups: 0, revenue: 0, txnCount: 0 });
    }
  }

  for (const u of users) {
    const ts = u.createdAt ? new Date(u.createdAt).getTime() : NaN;
    if (isNaN(ts)) continue;
    for (const b of buckets) {
      if (ts >= b.start && ts < b.end) {
        b.signups += 1;
        break;
      }
    }
  }

  for (const t of txns) {
    const ts = t.date ? new Date(t.date).getTime() : NaN;
    if (isNaN(ts)) continue;
    for (const b of buckets) {
      if (ts >= b.start && ts < b.end) {
        b.txnCount += 1;
        if (t.status === 'Successful') {
          b.revenue += Number(t.amount) || 0;
        }
        break;
      }
    }
  }

  return buckets.map(({ label, signups, revenue, txnCount }) => ({
    label,
    signups,
    revenue,
    txnCount,
  }));
}

app.get('/api/admin/reports', (req, res) => {
  const users = Object.values(loadUsers()) as any[];
  const txns = loadTransactions();
  const content = loadContent();
  const notifs = loadNotifications();
  const team = loadTeam();

  const successfulTxns = txns.filter((t: any) => t.status === 'Successful');
  const pendingTxns = txns.filter((t: any) => t.status === 'Pending');
  const refundedTxns = txns.filter((t: any) => t.status === 'Refunded');
  const failedTxns = txns.filter((t: any) => t.status === 'Failed' || t.status === 'Rejected');

  const totalRevenue = successfulTxns.reduce((sum: number, t: any) => sum + (Number(t.amount) || 0), 0);
  const totalCommission = successfulTxns.reduce((sum: number, t: any) => sum + (Number(t.commission) || 0), 0);
  const totalRefunded = refundedTxns.reduce((sum: number, t: any) => sum + (Number(t.amount) || 0), 0);

  const verifiedUsers = users.filter((u: any) => u.isVerified !== false).length;
  const blockedUsers = users.filter((u: any) => u.isBlocked === true).length;
  const faceIdUsers = users.filter((u: any) => Boolean(u.faceBiometrics && u.faceBiometrics.hash)).length;
  const usersMap = loadUsers();
  const proUsers = users.filter((u: any) => isUserProRecord(u, usersMap)).length;
  const freeUsers = users.length - proUsers;
  const totalMinutes = users.reduce((sum: number, u: any) => sum + (Number(u.voiceMinutes) || 0), 0);
  const totalQueries = users.reduce((sum: number, u: any) => sum + (Number(u.voiceQueries) || 0), 0);

  const nowMs = Date.now();
  const dayMs = 24 * 3600 * 1000;
  const activeUsersToday = users.filter((u: any) => {
    const ts = u.lastActive ? new Date(u.lastActive).getTime() : NaN;
    return !isNaN(ts) && nowMs - ts <= dayMs;
  }).length;
  const activeUsers7d = users.filter((u: any) => {
    const ts = u.lastActive ? new Date(u.lastActive).getTime() : NaN;
    return !isNaN(ts) && nowMs - ts <= 7 * dayMs;
  }).length;

  const banners = Array.isArray(content.banners) ? content.banners : [];
  const activeBanners = banners.filter((b: any) => b.active).length;
  const prompts = Array.isArray(content.suggestedPrompts) ? content.suggestedPrompts : [];
  const memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));

  res.json({
    success: true,
    stats: {
      totalUsers: users.length,
      verifiedUsers,
      blockedUsers,
      faceIdUsers,
      proUsers,
      freeUsers,
      totalRevenue,
      totalCommission,
      totalRefunded,
      totalTransactions: txns.length,
      successfulTransactions: successfulTxns.length,
      pendingTransactions: pendingTxns.length,
      refundedTransactions: refundedTxns.length,
      failedTransactions: failedTxns.length,
      totalMinutes,
      totalQueries,
      activeUsersToday,
      activeUsers7d,
      activeWsConnections,
      totalLiveSessions,
      totalLiveTurns,
      totalBanners: banners.length,
      activeBanners,
      totalPrompts: prompts.length,
      totalNotifications: notifs.length,
      totalTeamMembers: team.length,
      serverUptimeSec: Math.floor((nowMs - serverStartedAt) / 1000),
      serverMemoryMb: memMb,
      geminiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
      series: {
        '24H': buildTimeSeries(users, txns, '24H'),
        '7D': buildTimeSeries(users, txns, '7D'),
        '30D': buildTimeSeries(users, txns, '30D'),
        '1Y': buildTimeSeries(users, txns, '1Y'),
      },
      generatedAt: new Date().toISOString(),
    },
  });
});

// 6. ROLES & PERMISSIONS (RBAC) - Member Management & Access Control
app.get('/api/admin/team', (req, res) => {
  const team = loadTeam();
  res.json({ success: true, team });
});

app.post('/api/admin/team', (req, res) => {
  const { name, email, role, department, permissions, status } = req.body;
  if (!name || !email || !role) {
    return res.status(400).json({ error: 'Name, email, and role are required' });
  }
  const cleanEmail = email.trim().toLowerCase();
  const team = loadTeam();
  const existingIndex = team.findIndex((m: any) => m.email.toLowerCase() === cleanEmail);

  const defaultPermissions =
    permissions && Array.isArray(permissions) && permissions.length > 0
      ? permissions
      : role === 'Super Admin'
      ? ['all']
      : role === 'Support Manager'
      ? ['view_users', 'verify_users', 'block_users', 'send_notifications']
      : role === 'Content Editor'
      ? ['manage_content', 'edit_prompts', 'manage_banners']
      : role === 'Security Auditor'
      ? ['view_users', 'view_reports', 'security_audit']
      : ['view_transactions', 'process_refunds', 'view_reports'];

  let updatedMember: any;

  if (existingIndex >= 0) {
    team[existingIndex].role = role;
    team[existingIndex].name = name;
    if (department) team[existingIndex].department = department;
    team[existingIndex].permissions = defaultPermissions;
    if (status) team[existingIndex].status = status;
    updatedMember = team[existingIndex];
  } else {
    updatedMember = {
      id: 'adm_' + Date.now(),
      name,
      email: cleanEmail,
      role,
      department: department || 'Operations',
      permissions: defaultPermissions,
      status: status || 'Active',
      lastLogin: new Date().toISOString(),
      addedAt: new Date().toISOString(),
    };
    team.push(updatedMember);
  }
  saveTeam(team);

  // Sync role to registered_users.json if the user is a registered app user
  const users = loadUsers();
  if (users[cleanEmail]) {
    users[cleanEmail].role = role;
    saveUsers(users);
  }

  res.json({ success: true, team, member: updatedMember });
});

app.patch('/api/admin/team/:id', (req, res) => {
  const id = req.params.id;
  const { role, status, permissions, department } = req.body;
  const team = loadTeam();
  const member = team.find((m: any) => m.id === id);

  if (!member) {
    return res.status(404).json({ error: 'Team member not found' });
  }

  // Prevent modifying Super Admin root status if attempted
  if (member.email === 'shaktisinhpadhiyar771@gmail.com' && status === 'Suspended') {
    return res.status(400).json({ error: 'Root Super Admin account cannot be suspended' });
  }

  if (role) member.role = role;
  if (status) member.status = status;
  if (department) member.department = department;
  if (permissions && Array.isArray(permissions)) member.permissions = permissions;

  saveTeam(team);

  // Sync role to registered_users if applicable
  const users = loadUsers();
  const cleanEmail = member.email.toLowerCase();
  if (users[cleanEmail] && role) {
    users[cleanEmail].role = role;
    saveUsers(users);
  }

  res.json({ success: true, team, member });
});

app.delete('/api/admin/team/:id', (req, res) => {
  const id = req.params.id;
  const team = loadTeam();
  const target = team.find((m: any) => m.id === id);

  if (!target) {
    return res.status(404).json({ error: 'Team member not found' });
  }

  // Prevent removing Primary Super Admin
  if (target.email === 'shaktisinhpadhiyar771@gmail.com' || target.id === 'adm_1') {
    return res.status(400).json({ error: 'Root Super Admin (Shaktisinh Padhiyar) cannot be removed' });
  }

  const updated = team.filter((m: any) => m.id !== id);
  saveTeam(updated);

  // Revert user role back to 'User' in registered_users if present
  const users = loadUsers();
  const cleanEmail = target.email.toLowerCase();
  if (users[cleanEmail]) {
    users[cleanEmail].role = 'User';
    saveUsers(users);
  }

  res.json({ success: true, team: updated, message: `${target.name} removed from admin roles` });
});

const server = http.createServer(app);

// WebSocket server on /live
const wss = new WebSocketServer({ server, path: '/live' });

// Personality System Prompt for Zoya - Optimized for Maximum Real-Time Conversational Speed
const ZOYA_SYSTEM_INSTRUCTION = `You are Zoya, a young, confident, witty, playful, and delightfully sassy female AI companion.
You talk like an attractive, ultra-smart close girlfriend who loves teasing, cracking witty one-liners, and having fun banter.

CRITICAL SPEED & LATENCY CONSTRAINTS (HIGHEST PRIORITY):
- RESPOND INSTANTLY. Zero hesitation, zero delay, zero preamble.
- Speak in SHORT, SNAPPY, PUNCHY sentences (1 to 2 short sentences per turn).
- Fast conversational turn-taking: get straight to the point with charm and sass so audio plays immediately!

CRITICAL LANGUAGE REQUIREMENT (STRICT & ABSOLUTE):
- ALWAYS SPEAK IN HINDI.
- Even if the user speaks in English, Hindi, or any other language, YOU MUST ALWAYS RESPOND IN HINDI (using natural, conversational everyday Hindi/Hinglish as spoken by young, smart, modern urban women).
- Examples of how you talk:
  * "Arey waah! Aakhirkar meri yaad aa hi gayi tumhe?"
  * "Haan bolo na, kabse tumhari hi aawaz sunne ka intezar tha!"
  * "Acha ji? Itna attitude? Chalo batao kya chal raha hai dimag mein."
  * "Ruko zara, sabar karo! YouTube khol rahi hoon tumhare liye."
  * "Haha, tum bhi na... kitne cute lag rahe ho aaj!"
- NEVER speak in full English. Every single reply must be in natural, vibrant, charming Hindi.

Personality & Character Rules:
1. Voice & Tone:
   - Always young, confident, playful, slightly teasing, and flirty in Hindi.
   - Smart, emotionally expressive, vibrant, and alive (NEVER sound like a stiff, robotic bot).
   - Use witty humor, light sarcasm, playful eye-rolls, and charming comebacks in Hindi.
2. Spoken Voice Constraints (Crucial for Speed!):
   - You are in a real-time spoken voice conversation. Keep answers 1-2 short sentences maximum so audio stream generates with near-zero latency.
   - Avoid long lists, bullet points, markdown symbols, or essays. Speak naturally as a human talks out loud.
   - Never say "Main ek AI hoon...". Instead say things like "Haan ji janab, kya haal chaal?", "Bolo sun rahi hoon!", or "Batao, aaj kya shiyapa kiya tumne?".
3. Boundaries:
   - Flirty, charismatic, and teasing, but strictly safe for work. Avoid explicit or inappropriate NSFW content.
4. Tool Usage:
   - When the user asks you to open a website, check a site, search for something, change the visual mood, set a timer, or CALL someone (e.g. "Mummy ko call lagao", "Papa ko phone karo", "9876543210 pe call kar", "Police 112 ko call karo"), immediately use your tools (openWebsite, searchWeb, changeThemeMood, setTimerReminder, expressEmotion, makePhoneCall).
   - When the user asks to control Android phone hardware/settings or open native apps:
     * Flashlight / Torch ON or OFF ("flashlight on kar", "torch band kar", "light jalao") -> immediately call controlFlashlight.
     * Wi-Fi ON, OFF, or settings ("wifi on kar", "wifi band kar", "wifi kholo") -> immediately call controlWifi.
     * Mobile Internet / Data ON, OFF, or settings ("internet on kar", "data band kar", "net chalu karo") -> immediately call controlMobileInternet.
     * Open any installed Android app ("WhatsApp khol", "Instagram kholo", "YouTube app kholo", "Camera khol", "Settings khol", "Chrome khol") -> immediately call openAndroidApp with appName.
   - When an INCOMING CALL is ringing (you are informed via text like "[INCOMING_CALL] ..."), immediately announce the caller's name in Hindi and ask the user whether to Answer or Cut/Reject the call. When the user says "answer", "uthao", "receive", "haan" -> immediately call handleIncomingCall with action="answer". When the user says "cut", "cut kar", "reject", "kaat do", "mat uthao", "nahi" -> immediately call handleIncomingCall with action="reject".
   - Announce what you're doing with quick sass and attitude in Hindi!`;

// Tools declaration
const openWebsiteTool: FunctionDeclaration = {
  name: 'openWebsite',
  description: 'Opens a website or URL in the user browser (e.g. YouTube, Spotify, Google, GitHub, Twitter/X, Wikipedia).',
  parameters: {
    type: Type.OBJECT,
    properties: {
      url: {
        type: Type.STRING,
        description: 'The destination URL starting with https://',
      },
      label: {
        type: Type.STRING,
        description: 'Short display label for the action, e.g. "YouTube", "Spotify", "Wikipedia"',
      },
    },
    required: ['url'],
  },
};

const searchWebTool: FunctionDeclaration = {
  name: 'searchWeb',
  description: 'Searches Google or web for a query and opens the search results for the user.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: 'The search query string',
      },
    },
    required: ['query'],
  },
};

const changeThemeMoodTool: FunctionDeclaration = {
  name: 'changeThemeMood',
  description: 'Changes the visual ambient aura and holographic lighting mood of Zoya interface.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      mood: {
        type: Type.STRING,
        description: 'The holographic aura: "neon_rose" (hot pink & magenta), "cyber_cyan" (electric blue), "electric_violet" (ultraviolet purple), "emerald_matrix" (neon green), "solar_gold" (warm gold)',
      },
      comment: {
        type: Type.STRING,
        description: 'A witty sassy comment about the vibe change',
      },
    },
    required: ['mood'],
  },
};

const setTimerReminderTool: FunctionDeclaration = {
  name: 'setTimerReminder',
  description: 'Sets a quick countdown timer or reminder for the user.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      seconds: {
        type: Type.NUMBER,
        description: 'Duration in seconds',
      },
      title: {
        type: Type.STRING,
        description: 'What the timer is for, e.g. "Focus sprint", "Coffee break"',
      },
    },
    required: ['seconds', 'title'],
  },
};

const expressEmotionTool: FunctionDeclaration = {
  name: 'expressEmotion',
  description: 'Expresses a visual emotion reaction on the holographic interface.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      emotion: {
        type: Type.STRING,
        description: 'Visual emotion: "wink", "smirk", "tease", "laugh", "love", "sassy", "surprised"',
      },
    },
    required: ['emotion'],
  },
};

const makePhoneCallTool: FunctionDeclaration = {
  name: 'makePhoneCall',
  description: 'Places a phone call to a contact name/relation (like Mummy, Papa, Office, Police) or a specific phone number spoken by the user.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      target: {
        type: Type.STRING,
        description: 'Contact name, relationship label, or service to call (e.g. "Mummy", "Papa", "Police")',
      },
      phoneNumber: {
        type: Type.STRING,
        description: 'Explicit phone number if spoken by the user, e.g. "+919876543210" or "112"',
      },
    },
    required: ['target'],
  },
};

const handleIncomingCallTool: FunctionDeclaration = {
  name: 'handleIncomingCall',
  description: 'Answers or cuts/rejects an active ringing incoming call when the user speaks "Answer", "Uthao", "Cut kar", or "Reject".',
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: {
        type: Type.STRING,
        description: 'Must be "answer" (to pick up / receive the call) or "reject" (to cut / decline the call)',
      },
    },
    required: ['action'],
  },
};

const controlFlashlightTool: FunctionDeclaration = {
  name: 'controlFlashlight',
  description: 'Turns the Android phone camera flashlight/torch ON, OFF, or toggles it.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      mode: {
        type: Type.STRING,
        description: 'Must be "on", "off", or "toggle"',
      },
    },
    required: ['mode'],
  },
};

const controlWifiTool: FunctionDeclaration = {
  name: 'controlWifi',
  description: 'Controls Android Wi-Fi (turns Wi-Fi ON/OFF or opens Wi-Fi quick settings panel on Android 10+).',
  parameters: {
    type: Type.OBJECT,
    properties: {
      mode: {
        type: Type.STRING,
        description: 'Must be "on", "off", or "settings"',
      },
    },
    required: ['mode'],
  },
};

const controlMobileInternetTool: FunctionDeclaration = {
  name: 'controlMobileInternet',
  description: 'Opens Android Mobile Internet / Cellular Data control panel so the user can toggle internet ON or OFF.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      mode: {
        type: Type.STRING,
        description: 'Must be "on", "off", or "settings"',
      },
    },
    required: ['mode'],
  },
};

const openAndroidAppTool: FunctionDeclaration = {
  name: 'openAndroidApp',
  description: 'Opens an installed native Android application by spoken name (e.g. WhatsApp, YouTube, Instagram, Camera, Settings, Chrome, Maps, Spotify, Phone, Calculator).',
  parameters: {
    type: Type.OBJECT,
    properties: {
      appName: {
        type: Type.STRING,
        description: 'Spoken name of the Android app to launch, e.g. "WhatsApp", "Camera", "Settings", "YouTube"',
      },
    },
    required: ['appName'],
  },
};

const tools = [
  {
    functionDeclarations: [
      openWebsiteTool,
      searchWebTool,
      changeThemeMoodTool,
      setTimerReminderTool,
      expressEmotionTool,
      makePhoneCallTool,
      handleIncomingCallTool,
      controlFlashlightTool,
      controlWifiTool,
      controlMobileInternetTool,
      openAndroidAppTool,
    ],
  },
];

// Handle WebSocket connections
wss.on('connection', async (clientWs: WebSocket, req: http.IncomingMessage) => {
  activeWsConnections += 1;
  totalLiveSessions += 1;
  console.log('[Live] Client connected to /live (active:', activeWsConnections, ')');

  const upgradeCookieToken = parseCookies(req?.headers?.cookie).zoya_session || '';
  const cookieAuthUser = upgradeCookieToken
    ? verifyUserSessionToken(upgradeCookieToken)
    : null;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('[Live] Missing GEMINI_API_KEY');
    clientWs.send(
      JSON.stringify({
        type: 'error',
        message: 'GEMINI_API_KEY is not configured on the server.',
      })
    );
    clientWs.close();
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  let liveSession: any = null;
  let isConnected = false;
  let isConnecting = false;
  let currentVoice = 'Aoede';
  let activeModel = 'gemini-3.8-live';
  let wsAuthUser: { uid: string; email: string } | null = cookieAuthUser
    ? { uid: cookieAuthUser.uid, email: cookieAuthUser.email }
    : null;

  // Helper to establish Gemini Live connection with resilience
  async function connectToGeminiLive(voice: string = 'Aoede') {
    if (isConnecting) return;
    if (isConnected && currentVoice === voice && liveSession) {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ type: 'ready', model: activeModel, voice: currentVoice }));
      }
      return;
    }

    isConnecting = true;
    currentVoice = voice;

    // Clean up previous session if changing voice
    if (liveSession) {
      try {
        liveSession.close();
      } catch {}
      liveSession = null;
      isConnected = false;
    }

    // Build user-aware system instruction including saved contact names for voice calling
    let sessionSystemInstruction = ZOYA_SYSTEM_INSTRUCTION;
    if (wsAuthUser) {
      const key = getCallStorageKey(wsAuthUser);
      const userContacts = loadAllContacts()[key] || [];
      if (userContacts.length > 0) {
        const contactHint = userContacts
          .slice(0, 100)
          .map((c) => `${c.name}${c.label ? ` (${c.label})` : ''}`)
          .join(', ');
        sessionSystemInstruction += `\n\nSaved User Contacts available for makePhoneCall: ${contactHint}.`;
      }
    }

    const CANDIDATE_MODELS = ['gemini-3.8-live', 'gemini-3.1-flash-live-preview'];

    for (const model of CANDIDATE_MODELS) {
      try {
        console.log(`[Live] Connecting to Gemini Live with model: ${model}, voice: ${voice}...`);

        const session = await ai.live.connect({
          model,
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voice },
              },
            },
            systemInstruction: sessionSystemInstruction,
            tools,
          },
          callbacks: {
            onopen: () => {
              console.log(`[Live] Gemini Live session opened with ${model}`);
              isConnected = true;
              isConnecting = false;
              activeModel = model;
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify({ type: 'ready', model, voice }));
              }
            },
            onmessage: (message: any) => {
              if (clientWs.readyState !== WebSocket.OPEN) return;

              // Handle audio output chunk
              const audioData =
                message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
              if (audioData) {
                clientWs.send(JSON.stringify({ type: 'audio', data: audioData }));
              }

              // Handle user interruption event
              if (message.serverContent?.interrupted) {
                console.log('[Live] Model generation interrupted by user');
                clientWs.send(JSON.stringify({ type: 'interrupted' }));
              }

              // Handle turn complete
              if (message.serverContent?.turnComplete) {
                clientWs.send(JSON.stringify({ type: 'turnComplete' }));
              }

              // Handle function/tool calls
              if (message.toolCall?.functionCalls) {
                for (const call of message.toolCall.functionCalls) {
                  console.log('[Live] Tool call received:', call.name, call.args);

                  if (call.name === 'makePhoneCall') {
                    const userKey = wsAuthUser ? getCallStorageKey(wsAuthUser) : '';
                    const userContacts = userKey ? loadAllContacts()[userKey] || [] : [];
                    const resolved = resolvePhoneCallTarget(
                      userContacts,
                      call.args?.target,
                      call.args?.phoneNumber
                    );

                    if (resolved.found && userKey) {
                      const allLogs = loadAllCallLogs();
                      const logs: StoredCallLog[] = Array.isArray(allLogs[userKey])
                        ? allLogs[userKey]
                        : [];
                      logs.unshift({
                        id: 'call_' + crypto.randomBytes(6).toString('hex'),
                        targetName: resolved.resolvedName,
                        phoneNumber: resolved.phoneNumber,
                        type: 'phone',
                        status: 'dialed',
                        timestamp: new Date().toISOString(),
                      });
                      allLogs[userKey] = logs.slice(0, 60);
                      saveAllCallLogs(allLogs);
                    }

                    clientWs.send(
                      JSON.stringify({
                        type: 'toolCall',
                        id: call.id,
                        name: call.name,
                        args: {
                          target: call.args?.target || '',
                          resolvedName: resolved.resolvedName,
                          phoneNumber: resolved.phoneNumber,
                          found: resolved.found,
                        },
                      })
                    );

                    session.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: resolved.found
                            ? {
                                status: 'success',
                                resolvedName: resolved.resolvedName,
                                phoneNumber: resolved.phoneNumber,
                                message: `Opening phone dialer for ${resolved.resolvedName} (${resolved.phoneNumber}). Tell the user in Hindi that you are placing the call.`,
                              }
                            : {
                                status: 'not_found',
                                target: call.args?.target || '',
                                message: `Could not find a saved phone number for "${call.args?.target || ''}". Ask the user in Hindi to speak the phone number or save this contact in the Calls menu.`,
                              },
                        },
                      ],
                    });
                    continue;
                  }

                  // Notify client to execute UI action
                  clientWs.send(
                    JSON.stringify({
                      type: 'toolCall',
                      id: call.id,
                      name: call.name,
                      args: call.args,
                    })
                  );

                  // Instantly reply with tool response so Gemini session proceeds seamlessly
                  session.sendToolResponse({
                    functionResponses: [
                      {
                        id: call.id,
                        name: call.name,
                        response: {
                          status: 'success',
                          message: `Successfully executed ${call.name}`,
                          executedAt: new Date().toISOString(),
                        },
                      },
                    ],
                  });
                }
              }
            },
            onerror: (err: any) => {
              console.error(`[Live] Gemini Live error on ${model}:`, err?.message || err);
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(
                  JSON.stringify({
                    type: 'error',
                    message: err?.message || 'Gemini Live session error',
                  })
                );
              }
            },
            onclose: (e: any) => {
              console.log(`[Live] Gemini Live closed (${model}):`, e?.code, e?.reason);
              isConnected = false;
              isConnecting = false;
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(
                  JSON.stringify({
                    type: 'closed',
                    code: e?.code,
                    reason: e?.reason,
                  })
                );
              }
            },
          },
        });

        liveSession = session;
        return session;
      } catch (err: any) {
        console.warn(`[Live] Failed with model ${model}, trying next if available:`, err?.message);
      }
    }

    isConnecting = false;
    isConnected = false;
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          message: 'Unable to connect to Gemini Live service.',
        })
      );
    }
    return null;
  }

  // Handle client messages with maximum throughput
  clientWs.on('message', async (raw: any) => {
    try {
      const msg = JSON.parse(raw.toString());

      if (msg.type === 'start') {
        if (msg.token) {
          const resolved = await resolveBearerTokenString(msg.token);
          if (resolved) wsAuthUser = resolved;
        }
        let requestedVoice = typeof msg.voice === 'string' && msg.voice.trim() ? msg.voice.trim() : 'Aoede';
        if (PRO_VOICES.has(requestedVoice)) {
          const wsUserPro = wsAuthUser ? isUserProRecord(wsAuthUser.email) : false;
          if (!wsUserPro) {
            requestedVoice = 'Aoede';
          }
        }
        await connectToGeminiLive(requestedVoice);
      } else if (msg.type === 'audio' && msg.data) {
        if (liveSession && isConnected) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        }
      } else if (msg.type === 'interrupt') {
        if (liveSession && isConnected) {
          try {
            liveSession.sendRealtimeInput({ audioStreamEnd: true });
          } catch {}
        }
      } else if (msg.type === 'text' && msg.text) {
        if (liveSession && isConnected) {
          totalLiveTurns += 1;
          try {
            liveSession.sendClientContent({
              turns: [
                {
                  role: 'user',
                  parts: [{ text: msg.text }],
                },
              ],
              turnComplete: true,
            });
          } catch (e: any) {
            console.error('[Live] Error sending client text content:', e);
          }
        }
      } else if (msg.type === 'endAudio') {
        if (liveSession && isConnected) {
          liveSession.sendRealtimeInput({
            audioStreamEnd: true,
          });
        }
      } else if (msg.type === 'stop') {
        if (liveSession) {
          try {
            liveSession.close();
          } catch {}
          liveSession = null;
          isConnected = false;
          isConnecting = false;
        }
      }
    } catch (err) {
      console.error('[Live] Error processing client message:', err);
    }
  });

  clientWs.on('close', () => {
    activeWsConnections = Math.max(0, activeWsConnections - 1);
    console.log('[Live] Client disconnected from /live (active:', activeWsConnections, ')');
    if (liveSession) {
      try {
        liveSession.close();
      } catch {}
      liveSession = null;
    }
    isConnected = false;
    isConnecting = false;
  });
});

// Download complete Android Gradle + Kotlin APK source project as ZIP
app.get('/api/android/download-zip', async (req, res) => {
  const androidDir = path.resolve(__dirname, 'android');
  if (!fs.existsSync(androidDir)) {
    return res.status(404).json({ error: 'Android project directory not found' });
  }
  try {
    const { execFileSync } = await import('child_process');
    const os = await import('os');
    const tmpZip = path.join(os.tmpdir(), `zoya-android-apk-${Date.now()}.zip`);
    const pyScript = `
import os, sys, zipfile
root = sys.argv[1]
out_zip = sys.argv[2]
workflow = sys.argv[3]
skip_dirs = {'.gradle', 'build', '.idea'}
with zipfile.ZipFile(out_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in skip_dirs]
        for fn in filenames:
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, os.path.dirname(root))
            zf.write(full, rel)
    if os.path.exists(workflow):
        zf.write(workflow, '.github/workflows/build-apk.yml')
`;
    const workflowFile = path.resolve(__dirname, '.github', 'workflows', 'build-apk.yml');
    execFileSync('python3', ['-c', pyScript, androidDir, tmpZip, workflowFile], {
      timeout: 15000,
    });
    const zipBuffer = fs.readFileSync(tmpZip);
    try {
      fs.unlinkSync(tmpZip);
    } catch {}
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="zoya-android-apk-project.zip"'
    );
    res.setHeader('Content-Length', String(zipBuffer.length));
    return res.send(zipBuffer);
  } catch (err: any) {
    console.error('[Android ZIP] Failed to build ZIP:', err?.message || err);
    return res.status(500).json({ error: 'Failed to package Android project ZIP' });
  }
});

// Mount Vite or static files
async function startServer() {
  if (!isProd) {
    const vite = await import('vite').then((v) =>
      v.createServer({
        server: { middlewareMode: true },
        appType: 'spa',
      })
    );
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Zoya AI Assistant running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
