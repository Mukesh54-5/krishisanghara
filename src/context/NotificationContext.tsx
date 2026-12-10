import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from './AuthContext';
import {
  clearAllNotificationsApi,
  dismissNotificationApi,
  fetchNotifications,
  fetchVapidPublicKey,
  invalidateSchemeCache,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  subscribeWebPushApi,
} from '../services/api';
import type { SchemeNotificationItem } from '../types';

const LEGACY_GUEST_STATE_KEY = 'krishi_guest_notif_state_v1';
const PUSHED_KEYS_STORAGE_KEY = 'krishi_pushed_notif_keys_v1';
const PUSH_INIT_STORAGE_KEY = 'krishi_notif_push_init_v1';
const POLL_INTERVAL_MS = 20_000;

interface LocalNotificationState {
  readKeys: string[];
  dismissedKeys: string[];
}

export type BrowserNotificationSupport = NotificationPermission | 'unsupported';

interface NotificationContextValue {
  notifications: SchemeNotificationItem[];
  unreadCount: number;
  loading: boolean;
  browserPermission: BrowserNotificationSupport;
  refreshBrowserPermission: () => BrowserNotificationSupport;
  requestBrowserPermission: () => Promise<BrowserNotificationSupport>;
  markAsRead: (eventKey: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  dismissNotification: (eventKey: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

function getUserStateStorageKey(userId: number | null): string {
  return `krishi_notif_state_u_${userId ?? 'guest'}_v1`;
}

function getUserCacheStorageKey(userId: number | null): string {
  return `krishi_notif_cache_u_${userId ?? 'guest'}_v1`;
}

function readLocalState(userId: number | null): LocalNotificationState {
  try {
    const key = getUserStateStorageKey(userId);
    let raw = localStorage.getItem(key);
    if (!raw && userId === null) {
      raw = localStorage.getItem(LEGACY_GUEST_STATE_KEY);
    }
    if (!raw) return { readKeys: [], dismissedKeys: [] };
    const parsed = JSON.parse(raw) as Partial<LocalNotificationState>;
    return {
      readKeys: Array.isArray(parsed.readKeys) ? parsed.readKeys.map(String) : [],
      dismissedKeys: Array.isArray(parsed.dismissedKeys) ? parsed.dismissedKeys.map(String) : [],
    };
  } catch {
    return { readKeys: [], dismissedKeys: [] };
  }
}

function writeLocalState(userId: number | null, state: LocalNotificationState): void {
  try {
    const payload: LocalNotificationState = {
      readKeys: Array.from(new Set(state.readKeys)).slice(-300),
      dismissedKeys: Array.from(new Set(state.dismissedKeys)).slice(-300),
    };
    localStorage.setItem(getUserStateStorageKey(userId), JSON.stringify(payload));
    if (userId === null) {
      localStorage.setItem(LEGACY_GUEST_STATE_KEY, JSON.stringify(payload));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function readCachedNotifications(userId: number | null): SchemeNotificationItem[] {
  try {
    const raw = localStorage.getItem(getUserCacheStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SchemeNotificationItem[]) : [];
  } catch {
    return [];
  }
}

function writeCachedNotifications(userId: number | null, items: SchemeNotificationItem[]): void {
  try {
    localStorage.setItem(getUserCacheStorageKey(userId), JSON.stringify(items.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

function readPushedKeys(): Set<string> {
  try {
    const raw = localStorage.getItem(PUSHED_KEYS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function writePushedKeys(keys: Set<string>): void {
  try {
    const arr = Array.from(keys).slice(-250);
    localStorage.setItem(PUSHED_KEYS_STORAGE_KEY, JSON.stringify(arr));
  } catch {
    // Ignore storage quota errors
  }
}

function isPushBaselineInitialized(): boolean {
  try {
    return localStorage.getItem(PUSH_INIT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function markPushBaselineInitialized(): void {
  try {
    localStorage.setItem(PUSH_INIT_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

function getBrowserNotificationPermission(): BrowserNotificationSupport {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function uint8ArraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function sortAndDedupe(items: SchemeNotificationItem[]): SchemeNotificationItem[] {
  const map = new Map<string, SchemeNotificationItem>();
  for (const item of items) {
    if (!item?.eventKey) continue;
    if (!map.has(item.eventKey)) {
      map.set(item.eventKey, item);
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    const aTime = new Date(a.createdAt).getTime() || 0;
    const bTime = new Date(b.createdAt).getTime() || 0;
    if (bTime !== aTime) return bTime - aTime;
    const dateCmp = String(b.announcementDate).localeCompare(String(a.announcementDate));
    if (dateCmp !== 0) return dateCmp;
    return (b.id || 0) - (a.id || 0);
  });
}

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, token, loading: authLoading } = useAuth();
  const [notifications, setNotifications] = useState<SchemeNotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [browserPermission, setBrowserPermission] = useState<BrowserNotificationSupport>(() =>
    getBrowserNotificationPermission()
  );

  const lastFetchAtRef = useRef<number>(0);
  const mutationSeqRef = useRef<number>(0);
  const authRef = useRef<{ userId: number | null; token: string | null }>({
    userId: user?.id ?? null,
    token: token ?? null,
  });
  authRef.current = {
    userId: user?.id ?? null,
    token: token ?? null,
  };

  const refreshBrowserPermission = useCallback((): BrowserNotificationSupport => {
    const perm = getBrowserNotificationPermission();
    setBrowserPermission(perm);
    return perm;
  }, []);

  const syncWebPushSubscription = useCallback(async () => {
    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      !('serviceWorker' in navigator) ||
      !('PushManager' in window)
    ) {
      return;
    }
    if (window.Notification.permission !== 'granted') return;

    try {
      const publicKey = await fetchVapidPublicKey();
      if (!publicKey) return;

      await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      const registration = await navigator.serviceWorker.ready;
      if (!registration?.pushManager) return;

      const applicationServerKey = urlBase64ToUint8Array(publicKey);
      let subscription = await registration.pushManager.getSubscription();

      if (subscription?.options?.applicationServerKey) {
        const existingKey = new Uint8Array(subscription.options.applicationServerKey);
        if (!uint8ArraysEqual(existingKey, applicationServerKey)) {
          await subscription.unsubscribe().catch(() => false);
          subscription = null;
        }
      }

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });
      }

      const subJson = subscription.toJSON();
      if (subJson?.endpoint && subJson.keys?.p256dh && subJson.keys?.auth) {
        await subscribeWebPushApi(subJson, authRef.current.token);
      }
    } catch {
      // Ignore push registration errors in restricted preview/webview environments
    }
  }, []);

  const dispatchBrowserNotification = useCallback(
    (item: SchemeNotificationItem) => {
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (window.Notification.permission !== 'granted') return;

      const pushed = readPushedKeys();
      if (pushed.has(item.eventKey)) return;

      try {
        const prefix =
          item.eventType === 'updated'
            ? t('notifications.pushUpdatedPrefix')
            : t('notifications.pushNewPrefix');
        const n = new window.Notification(`${prefix}: ${item.schemeName}`, {
          body: `${item.announcementDate} — ${item.description}`,
          tag: item.eventKey,
        });
        n.onclick = () => {
          window.focus();
          if (item.schemeSlug) {
            navigate(`/schemes/${item.schemeSlug}`);
          }
          n.close?.();
        };
        pushed.add(item.eventKey);
        writePushedKeys(pushed);
      } catch {
        // Ignore browser notification failure in restricted webviews
      }
    },
    [navigate, t]
  );

  const applyClientStateFilter = useCallback(
    (items: SchemeNotificationItem[], userId: number | null): {
      filtered: SchemeNotificationItem[];
      unsyncedReadKeys: string[];
      unsyncedDismissKeys: string[];
    } => {
      const deduped = sortAndDedupe(items);
      const localState = readLocalState(userId);
      const dismissedSet = new Set(localState.dismissedKeys);
      const readSet = new Set(localState.readKeys);
      const unsyncedReadKeys: string[] = [];
      const unsyncedDismissKeys: string[] = [];

      const filtered: SchemeNotificationItem[] = [];
      for (const item of deduped) {
        if (dismissedSet.has(item.eventKey)) {
          unsyncedDismissKeys.push(item.eventKey);
          continue;
        }
        const locallyRead = readSet.has(item.eventKey);
        if (locallyRead && !item.isRead) {
          unsyncedReadKeys.push(item.eventKey);
        }
        filtered.push({
          ...item,
          isRead: item.isRead || locallyRead,
        });
      }

      return { filtered, unsyncedReadKeys, unsyncedDismissKeys };
    },
    []
  );

  const refreshNotifications = useCallback(async () => {
    const activeUserId = authRef.current.userId;
    const activeToken = authRef.current.token;
    const isAuthenticated = Boolean(activeUserId && activeToken);
    const startSeq = mutationSeqRef.current;
    lastFetchAtRef.current = Date.now();

    try {
      const data = await fetchNotifications(activeToken);
      if (mutationSeqRef.current !== startSeq) {
        return;
      }
      const { filtered, unsyncedReadKeys, unsyncedDismissKeys } = applyClientStateFilter(
        data.notifications,
        activeUserId
      );
      setNotifications(filtered);
      writeCachedNotifications(activeUserId, filtered);

      if (isAuthenticated && activeToken) {
        for (const key of unsyncedDismissKeys.slice(0, 15)) {
          void dismissNotificationApi(key, activeToken).catch(() => {});
        }
        for (const key of unsyncedReadKeys.slice(0, 15)) {
          void markNotificationAsRead(key, activeToken).catch(() => {});
        }
      }

      const pushed = readPushedKeys();
      if (!isPushBaselineInitialized()) {
        for (const item of filtered) pushed.add(item.eventKey);
        writePushedKeys(pushed);
        markPushBaselineInitialized();
      } else if (getBrowserNotificationPermission() === 'granted') {
        const unseen = filtered.filter((n) => !n.isRead && !pushed.has(n.eventKey)).slice(0, 3);
        for (const item of unseen) {
          dispatchBrowserNotification(item);
        }
      }
    } catch {
      // Keep cached/previous notifications on transient network error
    } finally {
      setLoading(false);
    }
  }, [applyClientStateFilter, dispatchBrowserNotification]);

  useEffect(() => {
    if (authLoading) return;
    const uid = user?.id ?? null;
    const cached = readCachedNotifications(uid);
    if (cached.length > 0) {
      const { filtered } = applyClientStateFilter(cached, uid);
      setNotifications(filtered);
      setLoading(false);
    } else {
      setLoading(true);
    }
    void refreshNotifications();
    if (getBrowserNotificationPermission() === 'granted') {
      void syncWebPushSubscription();
    }
  }, [
    authLoading,
    user?.id,
    token,
    applyClientStateFilter,
    refreshNotifications,
    syncWebPushSubscription,
  ]);

  // Real-time Server-Sent Events subscription for new / updated scheme announcements
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.EventSource === 'undefined') return;

    const es = new window.EventSource('/api/notifications/stream');
    const handleIncoming = (event: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(event.data) as SchemeNotificationItem;
        if (!parsed?.eventKey) return;

        invalidateSchemeCache();

        const activeUserId = authRef.current.userId;
        const localState = readLocalState(activeUserId);
        if (localState.dismissedKeys.includes(parsed.eventKey)) return;

        const normalizedItem: SchemeNotificationItem = {
          ...parsed,
          isRead: parsed.isRead || localState.readKeys.includes(parsed.eventKey),
        };

        setNotifications((prev) => {
          if (prev.some((n) => n.eventKey === normalizedItem.eventKey)) {
            return prev;
          }
          const updated = sortAndDedupe([normalizedItem, ...prev]);
          writeCachedNotifications(activeUserId, updated);
          return updated;
        });

        markPushBaselineInitialized();
        dispatchBrowserNotification(normalizedItem);
      } catch {
        // Ignore malformed SSE payload
      }
    };

    es.addEventListener('scheme_notification', handleIncoming as EventListener);
    return () => {
      es.removeEventListener('scheme_notification', handleIncoming as EventListener);
      es.close();
    };
  }, [dispatchBrowserNotification]);

  // Keep browser notification permission and notification list synced across tab switches & polling
  useEffect(() => {
    refreshBrowserPermission();

    let permStatus: PermissionStatus | null = null;
    let disposed = false;
    const handlePermChange = () => {
      if (!disposed) refreshBrowserPermission();
    };

    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'notifications' as PermissionName })
        .then((status) => {
          if (disposed) return;
          permStatus = status;
          status.addEventListener?.('change', handlePermChange);
        })
        .catch(() => {
          // Permissions query for notifications not supported in some browsers
        });
    }

    const handleVisibilityOrFocus = () => {
      refreshBrowserPermission();
      if (typeof document !== 'undefined' && document.hidden) return;
      if (Date.now() - lastFetchAtRef.current >= 3000) {
        void refreshNotifications();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const interval = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void refreshNotifications();
    }, POLL_INTERVAL_MS);

    return () => {
      disposed = true;
      permStatus?.removeEventListener?.('change', handlePermChange);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.clearInterval(interval);
    };
  }, [refreshBrowserPermission, refreshNotifications]);

  const requestBrowserPermission = useCallback(async (): Promise<BrowserNotificationSupport> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPermission('unsupported');
      return 'unsupported';
    }
    try {
      const reqFn = window.Notification.requestPermission;
      const result = await new Promise<NotificationPermission>((resolve, reject) => {
        try {
          const maybePromise = reqFn.call(window.Notification, (perm: NotificationPermission) =>
            resolve(perm)
          );
          if (maybePromise && typeof maybePromise.then === 'function') {
            maybePromise.then(resolve, reject);
          }
        } catch (err) {
          reject(err);
        }
      });

      setBrowserPermission(result);
      if (result === 'granted') {
        const pushed = readPushedKeys();
        notifications.forEach((n) => pushed.add(n.eventKey));
        writePushedKeys(pushed);
        markPushBaselineInitialized();
        void syncWebPushSubscription();
        try {
          new window.Notification(t('notifications.alertsEnabledTitle'), {
            body: t('notifications.alertsEnabledBody'),
            tag: 'krishi-alerts-enabled',
          });
        } catch {
          // Ignore confirmation push failure
        }
      }
      return result;
    } catch {
      const current = getBrowserNotificationPermission();
      setBrowserPermission(current);
      return current;
    }
  }, [notifications, syncWebPushSubscription, t]);

  const markAsRead = useCallback(async (eventKey: string) => {
    if (!eventKey) return;
    mutationSeqRef.current += 1;
    const activeUserId = authRef.current.userId;
    const activeToken = authRef.current.token;
    const isAuthenticated = Boolean(activeUserId && activeToken);

    setNotifications((prev) => {
      const updated = prev.map((item) =>
        item.eventKey === eventKey ? { ...item, isRead: true } : item
      );
      writeCachedNotifications(activeUserId, updated);
      return updated;
    });

    const localState = readLocalState(activeUserId);
    if (!localState.readKeys.includes(eventKey)) {
      writeLocalState(activeUserId, {
        ...localState,
        readKeys: [...localState.readKeys, eventKey],
      });
    }

    if (isAuthenticated && activeToken) {
      try {
        await markNotificationAsRead(eventKey, activeToken);
      } catch {
        // Optimistic + local persistent state already saved
      }
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    mutationSeqRef.current += 1;
    const activeUserId = authRef.current.userId;
    const activeToken = authRef.current.token;
    const isAuthenticated = Boolean(activeUserId && activeToken);

    setNotifications((prev) => {
      const updated = prev.map((item) => ({ ...item, isRead: true }));
      writeCachedNotifications(activeUserId, updated);
      return updated;
    });

    const localState = readLocalState(activeUserId);
    const readSet = new Set(localState.readKeys);
    for (const n of notifications) readSet.add(n.eventKey);
    writeLocalState(activeUserId, {
      ...localState,
      readKeys: Array.from(readSet),
    });

    if (isAuthenticated && activeToken) {
      try {
        await markAllNotificationsAsRead(activeToken);
      } catch {
        // Optimistic + local persistent state already saved
      }
    }
  }, [notifications]);

  const dismissNotification = useCallback(async (eventKey: string) => {
    if (!eventKey) return;
    mutationSeqRef.current += 1;
    const activeUserId = authRef.current.userId;
    const activeToken = authRef.current.token;
    const isAuthenticated = Boolean(activeUserId && activeToken);

    setNotifications((prev) => {
      const updated = prev.filter((item) => item.eventKey !== eventKey);
      writeCachedNotifications(activeUserId, updated);
      return updated;
    });

    const localState = readLocalState(activeUserId);
    const dismissedSet = new Set(localState.dismissedKeys);
    const readSet = new Set(localState.readKeys);
    dismissedSet.add(eventKey);
    readSet.add(eventKey);
    writeLocalState(activeUserId, {
      readKeys: Array.from(readSet),
      dismissedKeys: Array.from(dismissedSet),
    });

    if (isAuthenticated && activeToken) {
      try {
        await dismissNotificationApi(eventKey, activeToken);
      } catch {
        // Persisted locally and optimistically dismissed
      }
    }
  }, []);

  const clearAllNotifications = useCallback(async () => {
    mutationSeqRef.current += 1;
    const activeUserId = authRef.current.userId;
    const activeToken = authRef.current.token;
    const isAuthenticated = Boolean(activeUserId && activeToken);
    const keysToDismiss = notifications.map((n) => n.eventKey);

    setNotifications([]);
    writeCachedNotifications(activeUserId, []);

    const localState = readLocalState(activeUserId);
    const dismissedSet = new Set([...localState.dismissedKeys, ...keysToDismiss]);
    const readSet = new Set([...localState.readKeys, ...keysToDismiss]);
    writeLocalState(activeUserId, {
      readKeys: Array.from(readSet),
      dismissedKeys: Array.from(dismissedSet),
    });

    if (isAuthenticated && activeToken) {
      try {
        await clearAllNotificationsApi(activeToken);
      } catch {
        // Persisted locally and cleared in UI
      }
    }
  }, [notifications]);

  const unreadCount = useMemo(
    () => notifications.reduce((acc, item) => acc + (item.isRead ? 0 : 1), 0),
    [notifications]
  );

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      unreadCount,
      loading,
      browserPermission,
      refreshBrowserPermission,
      requestBrowserPermission,
      markAsRead,
      markAllAsRead,
      dismissNotification,
      clearAllNotifications,
      refreshNotifications,
    }),
    [
      notifications,
      unreadCount,
      loading,
      browserPermission,
      refreshBrowserPermission,
      requestBrowserPermission,
      markAsRead,
      markAllAsRead,
      dismissNotification,
      clearAllNotifications,
      refreshNotifications,
    ]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
};

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return ctx;
}
