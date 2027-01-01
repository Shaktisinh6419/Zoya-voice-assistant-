import { getActiveAuthToken } from '../lib/firebase';
import {
  findNativeAndroidContact,
  getNativeAndroidContacts,
  isNativeAndroidApk,
  nativePlaceDirectCall,
  requestNativeAndroidPermissions,
} from './androidBridge';

export interface CallContact {
  id: string;
  name: string;
  phone: string;
  label: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CallLogItem {
  id: string;
  targetName: string;
  phoneNumber: string;
  type: 'phone' | 'zoya_voice';
  status: 'dialed' | 'completed' | 'answered' | 'rejected';
  durationSec?: number;
  timestamp: string;
}

export interface VoiceCallTrigger {
  id: string;
  target: string;
  resolvedName: string;
  phoneNumber: string;
  found: boolean;
}

export function sanitizeDialNumber(raw: string): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digitsOnly = trimmed.replace(/[^\d*#]/g, '');
  const clean = (hasPlus ? '+' : '') + digitsOnly;
  if (!/^[+]?[\d*#]{3,18}$/.test(clean)) return '';
  return clean;
}

export function buildTelHref(raw: string): string | null {
  const clean = sanitizeDialNumber(raw);
  if (!clean) return null;
  return `tel:${clean}`;
}

export function triggerNativeDialer(rawPhone: string): boolean {
  const clean = sanitizeDialNumber(rawPhone);
  if (!clean) return false;
  if (isNativeAndroidApk()) {
    const res = nativePlaceDirectCall(clean);
    if (res.success) return true;
  }
  const href = `tel:${clean}`;
  try {
    const link = document.createElement('a');
    link.href = href;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch {
    return false;
  }
}

async function buildAuthHeaders(json: boolean = false): Promise<Record<string, string>> {
  const token = await getActiveAuthToken();
  const headers: Record<string, string> = {};
  if (json) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function getFallbackKey(suffix: 'contacts' | 'logs'): string {
  try {
    const raw = localStorage.getItem('zoya_user');
    if (raw) {
      const parsed = JSON.parse(raw);
      const id = String(parsed?.email || parsed?.uid || 'guest').toLowerCase();
      return `zoya_calls_${suffix}_${id}`;
    }
  } catch {}
  return `zoya_calls_${suffix}_guest`;
}

function readLocalFallback<T>(suffix: 'contacts' | 'logs'): T[] {
  try {
    const raw = localStorage.getItem(getFallbackKey(suffix));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalFallback<T>(suffix: 'contacts' | 'logs', items: T[]): void {
  try {
    localStorage.setItem(getFallbackKey(suffix), JSON.stringify(items));
  } catch {}
}

export async function fetchCallsData(): Promise<{
  contacts: CallContact[];
  callLogs: CallLogItem[];
}> {
  const headers = await buildAuthHeaders(false);
  const res = await fetch('/api/calls/data', {
    headers,
    credentials: 'include',
  });
  if (res.status === 401) {
    return {
      contacts: readLocalFallback<CallContact>('contacts'),
      callLogs: readLocalFallback<CallLogItem>('logs'),
    };
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'કોલ ડેટા લોડ થઈ શક્યો નથી.');
  }
  const contacts = Array.isArray(data.contacts) ? data.contacts : [];
  const callLogs = Array.isArray(data.callLogs) ? data.callLogs : [];
  writeLocalFallback('contacts', contacts);
  writeLocalFallback('logs', callLogs);
  return { contacts, callLogs };
}

export async function saveCallContact(payload: {
  id?: string;
  name: string;
  phone: string;
  label?: string;
}): Promise<CallContact[]> {
  const headers = await buildAuthHeaders(true);
  const res = await fetch('/api/calls/contacts', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  if (res.status === 401) {
    const cleanPhone = sanitizeDialNumber(payload.phone);
    if (!cleanPhone) throw new Error('કૃપા કરીને સાચો ફોન નંબર દાખલ કરો.');
    const list = readLocalFallback<CallContact>('contacts');
    const now = new Date().toISOString();
    if (payload.id) {
      const idx = list.findIndex((c) => c.id === payload.id);
      if (idx >= 0) {
        list[idx] = {
          ...list[idx],
          name: payload.name.trim(),
          phone: cleanPhone,
          label: payload.label?.trim() || 'Personal',
          updatedAt: now,
        };
      }
    } else {
      list.unshift({
        id: 'cnt_' + Date.now(),
        name: payload.name.trim(),
        phone: cleanPhone,
        label: payload.label?.trim() || 'Personal',
        createdAt: now,
        updatedAt: now,
      });
    }
    writeLocalFallback('contacts', list);
    return list;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'કોન્ટેક્ટ સેવ થઈ શક્યો નથી.');
  }
  const contacts = Array.isArray(data.contacts) ? data.contacts : [];
  writeLocalFallback('contacts', contacts);
  return contacts;
}

export async function deleteCallContact(id: string): Promise<CallContact[]> {
  const headers = await buildAuthHeaders(false);
  const res = await fetch(`/api/calls/contacts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers,
    credentials: 'include',
  });
  if (res.status === 401) {
    const next = readLocalFallback<CallContact>('contacts').filter((c) => c.id !== id);
    writeLocalFallback('contacts', next);
    return next;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'કોન્ટેક્ટ ડિલીટ થઈ શક્યો નથી.');
  }
  const contacts = Array.isArray(data.contacts) ? data.contacts : [];
  writeLocalFallback('contacts', contacts);
  return contacts;
}

export async function recordCallLog(payload: {
  targetName: string;
  phoneNumber: string;
  type: 'phone' | 'zoya_voice';
  status?: 'dialed' | 'completed' | 'answered' | 'rejected';
  durationSec?: number;
}): Promise<CallLogItem[]> {
  const headers = await buildAuthHeaders(true);
  const res = await fetch('/api/calls/logs', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  if (res.status === 401) {
    const logs = readLocalFallback<CallLogItem>('logs');
    logs.unshift({
      id: 'call_' + Date.now(),
      targetName: payload.targetName,
      phoneNumber: payload.phoneNumber,
      type: payload.type,
      status: payload.status || 'dialed',
      ...(typeof payload.durationSec === 'number' ? { durationSec: payload.durationSec } : {}),
      timestamp: new Date().toISOString(),
    });
    const trimmed = logs.slice(0, 60);
    writeLocalFallback('logs', trimmed);
    return trimmed;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'કોલ હિસ્ટ્રી સેવ થઈ શકી નથી.');
  }
  const logs = Array.isArray(data.callLogs) ? data.callLogs : [];
  writeLocalFallback('logs', logs);
  return logs;
}

export async function bulkSaveCallContacts(
  items: Array<{ name: string; phone: string; label?: string }>
): Promise<{ contacts: CallContact[]; addedCount: number; updatedCount: number }> {
  const cleanedItems = items
    .map((it) => ({
      name: (it.name || '').trim().slice(0, 60),
      phone: sanitizeDialNumber(it.phone || ''),
      label: (it.label || 'Phonebook').trim().slice(0, 30),
    }))
    .filter((it) => it.name && it.phone);

  if (cleanedItems.length === 0) {
    throw new Error('કોઈ માન્ય નામ અને ફોન નંબર મળ્યા નથી.');
  }

  const headers = await buildAuthHeaders(true);
  const res = await fetch('/api/calls/contacts/bulk', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({ contacts: cleanedItems }),
  });

  if (res.status === 401) {
    const list = readLocalFallback<CallContact>('contacts');
    const now = new Date().toISOString();
    let addedCount = 0;
    let updatedCount = 0;
    for (const item of cleanedItems) {
      const idx = list.findIndex((c) => sanitizeDialNumber(c.phone) === item.phone);
      if (idx >= 0) {
        list[idx] = { ...list[idx], name: item.name, updatedAt: now };
        updatedCount += 1;
      } else {
        list.unshift({
          id: 'cnt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          name: item.name,
          phone: item.phone,
          label: item.label,
          createdAt: now,
          updatedAt: now,
        });
        addedCount += 1;
      }
    }
    const sliced = list.slice(0, 300);
    writeLocalFallback('contacts', sliced);
    return { contacts: sliced, addedCount, updatedCount };
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'ફોન કોન્ટેક્ટ્સ સેવ થઈ શક્યા નથી.');
  }
  const contacts = Array.isArray(data.contacts) ? data.contacts : [];
  writeLocalFallback('contacts', contacts);
  return {
    contacts,
    addedCount: Number(data.addedCount) || 0,
    updatedCount: Number(data.updatedCount) || 0,
  };
}

export function isContactPickerSupported(): boolean {
  if (isNativeAndroidApk()) return true;
  try {
    const nav = navigator as any;
    return Boolean(nav && nav.contacts && typeof nav.contacts.select === 'function');
  } catch {
    return false;
  }
}

export async function requestPhoneContactsPermission(): Promise<
  Array<{ name: string; phone: string; label: string }>
> {
  if (isNativeAndroidApk()) {
    let nativeContacts = getNativeAndroidContacts();
    if (nativeContacts.length === 0) {
      requestNativeAndroidPermissions();
      await new Promise((r) => setTimeout(r, 1200));
      nativeContacts = getNativeAndroidContacts();
    }
    if (nativeContacts.length === 0) {
      throw new Error(
        'ફોન Contacts પરવાનગી હજુ મંજૂર થઈ નથી અથવા ફોનમાં નંબર સેવ નથી. Allow દબાવી ફરી પ્રયાસ કરો.'
      );
    }
    return nativeContacts;
  }

  if (!isContactPickerSupported()) {
    throw new Error(
      'આ બ્રાઉઝર/ડિવાઇસમાં ડાયરેક્ટ Phone Contacts Permission ઉપલબ્ધ નથી (Zoya Android APK અથવા Android Chrome માં સીધી ચાલે છે). નીચે "Import .vcf File" થી તમારા ફોનના બધા કોન્ટેક્ટ્સ એક સાથે અપલોડ કરી શકો છો.'
    );
  }

  try {
    const nav = navigator as any;
    const picked = await nav.contacts.select(['name', 'tel'], { multiple: true });
    if (!Array.isArray(picked) || picked.length === 0) {
      return [];
    }
    const result: Array<{ name: string; phone: string; label: string }> = [];
    for (const entry of picked) {
      const name =
        Array.isArray(entry?.name) && entry.name.length > 0
          ? String(entry.name[0]).trim()
          : '';
      const tels = Array.isArray(entry?.tel) ? entry.tel : [];
      for (const rawTel of tels) {
        const cleanPhone = sanitizeDialNumber(String(rawTel || ''));
        if (cleanPhone) {
          result.push({
            name: name || cleanPhone,
            phone: cleanPhone,
            label: 'Phonebook',
          });
          break; // 1 primary number per picked contact
        }
      }
    }
    return result;
  } catch (err: any) {
    const msg = String(err?.name || err?.message || '');
    if (msg.includes('SecurityError')) {
      throw new Error(
        'Embedded preview iframe માં બ્રાઉઝર Contacts permission બ્લોક કરે છે. નવી ટેબમાં ખોલો અથવા નીચે "Import .vcf File" થી તમારા બધા કોન્ટેક્ટ્સ તરત જ ઇમ્પોર્ટ કરો.'
      );
    }
    if (msg.includes('AbortError') || msg.includes('NotAllowedError')) {
      throw new Error('કોન્ટેક્ટ્સ પરવાનગી રદ કરવામાં આવી.');
    }
    throw new Error('ફોન કોન્ટેક્ટ્સ વાંચી શકાયા નથી. કૃપા કરીને ".vcf File" દ્વારા ઇમ્પોર્ટ કરો.');
  }
}

export function parseVcfContacts(
  vcfText: string
): Array<{ name: string; phone: string; label: string }> {
  if (!vcfText || typeof vcfText !== 'string') return [];
  // Unfold RFC vCard folded lines
  const unfolded = vcfText.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
  const cards = unfolded.split(/BEGIN:VCARD/i).slice(1);
  const parsed: Array<{ name: string; phone: string; label: string }> = [];
  const seenPhones = new Set<string>();

  for (const card of cards) {
    const lines = card.split(/\r?\n/);
    let fn = '';
    let nFallback = '';
    const phones: string[] = [];

    for (const line of lines) {
      if (/^FN[;:]/i.test(line)) {
        const idx = line.indexOf(':');
        if (idx >= 0) fn = line.slice(idx + 1).trim();
      } else if (/^N[;:]/i.test(line)) {
        const idx = line.indexOf(':');
        if (idx >= 0) {
          nFallback = line
            .slice(idx + 1)
            .split(';')
            .map((p) => p.trim())
            .filter(Boolean)
            .join(' ');
        }
      } else if (/^TEL[;:]/i.test(line)) {
        const idx = line.indexOf(':');
        if (idx >= 0) {
          const clean = sanitizeDialNumber(line.slice(idx + 1));
          if (clean) phones.push(clean);
        }
      }
    }

    const displayName = (fn || nFallback || '').trim().slice(0, 60);
    if (!displayName || phones.length === 0) continue;

    for (const p of phones) {
      if (seenPhones.has(p)) continue;
      seenPhones.add(p);
      parsed.push({ name: displayName, phone: p, label: 'Phonebook' });
      break;
    }
  }
  return parsed;
}

export function resolveLocalContactFallback(target: string): CallContact | null {
  const q = (target || '').trim().toLowerCase();
  if (!q) return null;
  if (isNativeAndroidApk()) {
    const nativeHit = findNativeAndroidContact(target);
    if (nativeHit && nativeHit.phone) {
      return {
        id: 'native_' + nativeHit.phone,
        name: nativeHit.name,
        phone: nativeHit.phone,
        label: nativeHit.label || 'Phonebook',
      };
    }
  }
  const contacts = readLocalFallback<CallContact>('contacts');
  const direct =
    contacts.find(
      (c) =>
        c.name.toLowerCase() === q ||
        (c.label && c.label.toLowerCase() === q) ||
        c.name.toLowerCase().includes(q) ||
        q.includes(c.name.toLowerCase())
    ) || null;
  if (direct) return direct;
  const tokens = q.split(/[\s,._-]+/).filter((t) => t.length >= 3);
  if (tokens.length === 0) return null;
  return (
    contacts.find((c) => {
      const n = c.name.toLowerCase();
      const l = (c.label || '').toLowerCase();
      return tokens.some((t) => n.includes(t) || l.includes(t));
    }) || null
  );
}
