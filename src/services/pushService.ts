import { apiClient, type ApiClient } from '@/lib/api';
import { PushSubscribeResponseSchema, VapidPublicKeyResponseSchema } from '@/lib/apiSchemas';
import { runtimeEnv } from '@/lib/env';

export const PUSH_META_KEY = 'qr_push_meta_v1';
export const PUSH_PENDING_UNSUB_KEY = 'qr_push_pending_unsub_v1';

export type PushSupportState =
  | 'disabled'
  | 'unsupported'
  | 'ios-needs-install'
  | 'permission-denied'
  | 'ready'
  | 'subscribed'
  | 'failed';

export interface StoredPushMeta {
  readonly subscriptionId: string;
  readonly city?: string;
  readonly timezone: string;
  readonly madhab: 'shafi' | 'hanafi';
  readonly exactCoordsConsent: boolean;
  readonly updatedAt: number;
}

export interface PushStatusReport {
  readonly state: PushSupportState;
  readonly messageAr: string;
  readonly meta: StoredPushMeta | null;
}

function isIosBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    nav.standalone === true ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches)
  );
}

export function loadStoredPushMeta(): StoredPushMeta | null {
  try {
    const raw = localStorage.getItem(PUSH_META_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw) as StoredPushMeta;
    return typeof obj?.subscriptionId === 'string' ? obj : null;
  } catch {
    return null;
  }
}

export function getPushStatusReport(enabled = runtimeEnv.pushEnabled): PushStatusReport {
  const meta = loadStoredPushMeta();
  if (!enabled) {
    return {
      state: 'disabled',
      messageAr: 'إشعارات الأذان عبر الخادم غير متاحة حاليًا في هذا البناء الثابت.',
      meta: null,
    };
  }
  if (typeof window === 'undefined' || !window.isSecureContext) {
    return {
      state: 'unsupported',
      messageAr: 'يتطلب تفعيل الإشعارات اتصال HTTPS آمنًا.',
      meta,
    };
  }
  if (isIosBrowser() && !isStandaloneMode()) {
    return {
      state: 'ios-needs-install',
      messageAr:
        'على أجهزة iPhone وiPad، يجب إضافة التطبيق للشاشة الرئيسية أولًا (Add to Home Screen) لتفعيل إشعارات الأذان.',
      meta,
    };
  }
  if (
    !('serviceWorker' in navigator) ||
    !('Notification' in window) ||
    !('PushManager' in window)
  ) {
    return {
      state: 'unsupported',
      messageAr: 'متصفحك الحالي لا يدعم إشعارات الويب (Web Push).',
      meta,
    };
  }
  if (Notification.permission === 'denied') {
    return {
      state: 'permission-denied',
      messageAr: 'تم رفض إذن الإشعارات في المتصفح. يمكنك إعادة تفعيله من إعدادات الموقع.',
      meta: null,
    };
  }
  if (meta && Notification.permission === 'granted') {
    return {
      state: 'subscribed',
      messageAr: 'إشعارات الأذان مفعّلة لهذا الجهاز.',
      meta,
    };
  }
  return {
    state: 'ready',
    messageAr: 'جاهز لتفعيل إشعارات الأذان بموافقتك.',
    meta: null,
  };
}

export function urlBase64ToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const padded = base64Url.padEnd(base64Url.length + ((4 - (base64Url.length % 4)) % 4), '=');
  const base64 = padded.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const buf = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buf);
  for (let i = 0; i < raw.length; i++) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

function enqueuePendingUnsubscribe(endpoint: string): void {
  try {
    const raw = localStorage.getItem(PUSH_PENDING_UNSUB_KEY);
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    if (!list.includes(endpoint)) {
      localStorage.setItem(PUSH_PENDING_UNSUB_KEY, JSON.stringify([...list, endpoint]));
    }
  } catch {
    // Ignore storage failure
  }
}

export async function flushPendingUnsubscribes(
  client: ApiClient = apiClient,
  enabled = runtimeEnv.pushEnabled,
): Promise<void> {
  if (!enabled) return;
  let list: string[] = [];
  try {
    const raw = localStorage.getItem(PUSH_PENDING_UNSUB_KEY);
    if (raw) list = JSON.parse(raw) as string[];
  } catch {
    return;
  }
  if (!Array.isArray(list) || list.length === 0) return;

  const remaining: string[] = [];
  for (const endpoint of list) {
    try {
      await client.request('/api/push/unsubscribe', {
        method: 'POST',
        body: { endpoint },
        idempotencyKey: `unsub-${endpoint.slice(-24)}`,
        retryOnTransient: true,
      });
    } catch {
      remaining.push(endpoint);
    }
  }
  try {
    if (remaining.length === 0) localStorage.removeItem(PUSH_PENDING_UNSUB_KEY);
    else localStorage.setItem(PUSH_PENDING_UNSUB_KEY, JSON.stringify(remaining));
  } catch {
    // Ignore
  }
}

/**
 * Requests browser Notification permission directly in the user gesture FIRST
 * (before any network await), then completes VAPID subscription with the backend.
 */
export async function subscribeToAdhanPush(params: {
  timezone: string;
  city?: string;
  madhab: 'shafi' | 'hanafi';
  approxLat?: number;
  approxLon?: number;
  exactCoordsConsent?: boolean;
  client?: ApiClient;
  enabled?: boolean;
}): Promise<PushStatusReport> {
  const enabled = params.enabled ?? runtimeEnv.pushEnabled;
  const client = params.client ?? apiClient;
  const preStatus = getPushStatusReport(enabled);
  if (
    preStatus.state === 'disabled' ||
    preStatus.state === 'unsupported' ||
    preStatus.state === 'ios-needs-install'
  ) {
    return preStatus;
  }

  // Must happen directly inside user gesture before any awaited network call!
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      state: 'permission-denied',
      messageAr: 'لم يتم منح إذن الإشعارات؛ لن تُرسل أي تنبيهات.',
      meta: null,
    };
  }

  try {
    const keyRes = await client.request('/api/push/vapid-public-key', {
      schema: VapidPublicKeyResponseSchema,
    });
    if (!keyRes.data?.publicKey) {
      throw new Error('missing_vapid_key');
    }
    const appServerKey = urlBase64ToUint8Array(keyRes.data.publicKey);
    const registration = await navigator.serviceWorker.ready;
    const sub =
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey,
      }));

    const subJson = sub.toJSON();
    if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
      throw new Error('invalid_push_subscription');
    }

    const exactConsent = params.exactCoordsConsent === true;
    const safeLat =
      typeof params.approxLat === 'number'
        ? exactConsent
          ? params.approxLat
          : Math.round(params.approxLat * 10) / 10
        : undefined;
    const safeLon =
      typeof params.approxLon === 'number'
        ? exactConsent
          ? params.approxLon
          : Math.round(params.approxLon * 10) / 10
        : undefined;

    const saveRes = await client.request('/api/push/subscribe', {
      method: 'POST',
      schema: PushSubscribeResponseSchema,
      idempotencyKey: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      retryOnTransient: true,
      body: {
        subscription: {
          endpoint: subJson.endpoint,
          keys: {
            p256dh: subJson.keys.p256dh,
            auth: subJson.keys.auth,
          },
        },
        ...(params.city ? { city: params.city } : {}),
        timezone: params.timezone,
        madhab: params.madhab,
        ...(safeLat !== undefined ? { approxLat: safeLat } : {}),
        ...(safeLon !== undefined ? { approxLon: safeLon } : {}),
        exactCoordsConsent: exactConsent,
      },
    });

    if (!saveRes.data) {
      throw new Error('subscribe_empty_response');
    }

    const meta: StoredPushMeta = {
      subscriptionId: saveRes.data.subscriptionId,
      ...(params.city ? { city: params.city } : {}),
      timezone: params.timezone,
      madhab: params.madhab,
      exactCoordsConsent: exactConsent,
      updatedAt: Date.now(),
    };
    localStorage.setItem(PUSH_META_KEY, JSON.stringify(meta));
    return {
      state: 'subscribed',
      messageAr: 'تم تفعيل إشعارات الأذان بنجاح.',
      meta,
    };
  } catch {
    return {
      state: 'failed',
      messageAr: 'لم يكتمل تفعيل إشعارات الأذان حاليًا. لم يتم حفظ أي اشتراك نشط.',
      meta: null,
    };
  }
}

export async function unsubscribeFromAdhanPush(
  client: ApiClient = apiClient,
  enabled = runtimeEnv.pushEnabled,
): Promise<PushStatusReport> {
  let endpoint: string | null = null;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        endpoint = sub.endpoint;
        await sub.unsubscribe();
      }
    }
  } catch {
    // Continue local cleanup
  }
  localStorage.removeItem(PUSH_META_KEY);

  if (endpoint && enabled) {
    try {
      await client.request('/api/push/unsubscribe', {
        method: 'POST',
        body: { endpoint },
        idempotencyKey: `unsub-${Date.now()}`,
        retryOnTransient: true,
      });
    } catch {
      enqueuePendingUnsubscribe(endpoint);
    }
  }

  return getPushStatusReport(enabled);
}
