export interface AndroidBridgeActionResult {
  success: boolean;
  message: string;
  openedPanel?: boolean;
  state?: string;
  packageName?: string;
  appLabel?: string;
  permissionMissing?: boolean;
}

export interface ZoyaNativeContact {
  name: string;
  phone: string;
  label: string;
}

export interface ZoyaAndroidBridgeInterface {
  isNativeApk?: () => boolean;
  getDeviceInfoJson?: () => string;
  requestAllPermissions?: () => boolean;
  setFlashlight?: (mode: string) => string;
  controlWifi?: (mode: string) => string;
  controlMobileData?: (mode: string) => string;
  openAppByName?: (appName: string) => string;
  getInstalledAppsJson?: () => string;
  getContactsJson?: () => string;
  findContactByName?: (query: string) => string;
  placeDirectCall?: (phone: string) => string;
  answerIncomingCall?: () => string;
  rejectIncomingCall?: () => string;
  getServerUrl?: () => string;
  setServerUrl?: (url: string) => boolean;
}

declare global {
  interface Window {
    ZoyaAndroidBridge?: ZoyaAndroidBridgeInterface;
    __onZoyaNativeIncomingCall?: (callerName: string, callerPhone: string) => void;
    __onZoyaNativePermissionsResult?: () => void;
  }
}

export function isNativeAndroidApk(): boolean {
  try {
    return Boolean(
      typeof window !== 'undefined' &&
        window.ZoyaAndroidBridge &&
        (typeof window.ZoyaAndroidBridge.isNativeApk !== 'function' ||
          window.ZoyaAndroidBridge.isNativeApk())
    );
  } catch {
    return false;
  }
}

function parseBridgeResult(raw: string | undefined, fallbackMsg: string): AndroidBridgeActionResult {
  if (!raw || typeof raw !== 'string') {
    return { success: false, message: fallbackMsg };
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      success: Boolean(parsed?.success),
      message: String(parsed?.message || fallbackMsg),
      openedPanel: Boolean(parsed?.openedPanel),
      state: parsed?.state ? String(parsed.state) : undefined,
      packageName: parsed?.packageName ? String(parsed.packageName) : undefined,
      appLabel: parsed?.appLabel ? String(parsed.appLabel) : undefined,
      permissionMissing: Boolean(parsed?.permissionMissing),
    };
  } catch {
    return { success: false, message: fallbackMsg };
  }
}

export function requestNativeAndroidPermissions(): boolean {
  try {
    if (!isNativeAndroidApk() || !window.ZoyaAndroidBridge?.requestAllPermissions) {
      return false;
    }
    return Boolean(window.ZoyaAndroidBridge.requestAllPermissions());
  } catch {
    return false;
  }
}

export function nativeControlFlashlight(
  mode: 'on' | 'off' | 'toggle'
): AndroidBridgeActionResult {
  if (!isNativeAndroidApk() || !window.ZoyaAndroidBridge?.setFlashlight) {
    return {
      success: false,
      message:
        'ફ્લેશલાઇટ ઓન/ઓફ ફક્ત Zoya Android APK ની અંદર જ ચાલે છે (વેબ બ્રાઉઝરમાંથી OS કેમેરા ટોર્ચ એક્સેસ મળતો નથી).',
    };
  }
  const raw = window.ZoyaAndroidBridge.setFlashlight(mode);
  return parseBridgeResult(raw, 'Flashlight command sent');
}

export function nativeControlWifi(
  mode: 'on' | 'off' | 'settings'
): AndroidBridgeActionResult {
  if (!isNativeAndroidApk() || !window.ZoyaAndroidBridge?.controlWifi) {
    return {
      success: false,
      message: 'Wi-Fi કંટ્રોલ માટે Zoya Android APK ઇન્સ્ટોલ કરો.',
    };
  }
  const raw = window.ZoyaAndroidBridge.controlWifi(mode);
  return parseBridgeResult(raw, 'Wi-Fi control triggered');
}

export function nativeControlMobileInternet(
  mode: 'on' | 'off' | 'settings'
): AndroidBridgeActionResult {
  if (!isNativeAndroidApk() || !window.ZoyaAndroidBridge?.controlMobileData) {
    return {
      success: false,
      message: 'મોબાઇલ ઇન્ટરનેટ કંટ્રોલ માટે Zoya Android APK ઇન્સ્ટોલ કરો.',
    };
  }
  const raw = window.ZoyaAndroidBridge.controlMobileData(mode);
  return parseBridgeResult(raw, 'Internet settings panel opened');
}

export function nativeOpenAndroidApp(appName: string): AndroidBridgeActionResult {
  if (!isNativeAndroidApk() || !window.ZoyaAndroidBridge?.openAppByName) {
    return {
      success: false,
      message: 'ઇન્સ્ટોલ કરેલી Android એપ ખોલવા માટે Zoya Android APK વાપરો.',
    };
  }
  const raw = window.ZoyaAndroidBridge.openAppByName(appName);
  return parseBridgeResult(raw, `Opening ${appName}`);
}

export function getNativeAndroidContacts(): ZoyaNativeContact[] {
  try {
    if (!isNativeAndroidApk() || !window.ZoyaAndroidBridge?.getContactsJson) {
      return [];
    }
    const raw = window.ZoyaAndroidBridge.getContactsJson();
    const parsed = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((c: any) => ({
        name: String(c?.name || '').trim(),
        phone: String(c?.phone || '').trim(),
        label: String(c?.label || 'Phonebook').trim(),
      }))
      .filter((c) => c.name && c.phone);
  } catch {
    return [];
  }
}

export function findNativeAndroidContact(query: string): ZoyaNativeContact | null {
  try {
    if (!isNativeAndroidApk() || !window.ZoyaAndroidBridge?.findContactByName) {
      return null;
    }
    const raw = window.ZoyaAndroidBridge.findContactByName(query);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.found && parsed.phone) {
      return {
        name: String(parsed.name || query),
        phone: String(parsed.phone),
        label: String(parsed.label || 'Phonebook'),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function nativePlaceDirectCall(phone: string): AndroidBridgeActionResult {
  if (!isNativeAndroidApk() || !window.ZoyaAndroidBridge?.placeDirectCall) {
    return {
      success: false,
      message: 'Direct hands-free calling requires Zoya Android APK.',
    };
  }
  const raw = window.ZoyaAndroidBridge.placeDirectCall(phone);
  return parseBridgeResult(raw, 'Placing direct call');
}

export function nativeAnswerIncomingCall(): AndroidBridgeActionResult {
  if (!isNativeAndroidApk() || !window.ZoyaAndroidBridge?.answerIncomingCall) {
    return { success: false, message: 'Native call bridge unavailable' };
  }
  return parseBridgeResult(window.ZoyaAndroidBridge.answerIncomingCall(), 'Answering call');
}

export function nativeRejectIncomingCall(): AndroidBridgeActionResult {
  if (!isNativeAndroidApk() || !window.ZoyaAndroidBridge?.rejectIncomingCall) {
    return { success: false, message: 'Native call bridge unavailable' };
  }
  return parseBridgeResult(window.ZoyaAndroidBridge.rejectIncomingCall(), 'Rejecting call');
}

export function getWebFallbackUrlForApp(appName: string): string | null {
  const q = (appName || '').trim().toLowerCase();
  if (!q) return null;
  if (q.includes('youtube') || q === 'yt') return 'https://youtube.com';
  if (q.includes('whatsapp')) return 'https://web.whatsapp.com';
  if (q.includes('instagram') || q.includes('insta')) return 'https://instagram.com';
  if (q.includes('spotify')) return 'https://open.spotify.com';
  if (q.includes('chrome') || q.includes('google')) return 'https://google.com';
  if (q.includes('maps') || q.includes('map')) return 'https://maps.google.com';
  if (q.includes('gmail') || q.includes('mail')) return 'https://mail.google.com';
  if (q.includes('telegram')) return 'https://web.telegram.org';
  if (q.includes('facebook') || q === 'fb') return 'https://facebook.com';
  return null;
}
