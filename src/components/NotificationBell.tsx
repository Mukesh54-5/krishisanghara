import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  BellOff,
  BellRing,
  Calendar,
  Check,
  CheckCheck,
  ExternalLink,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { TranslatedText } from '../context/DynamicTranslationContext';

interface NotificationBellProps {
  compact?: boolean;
  onNavigate?: () => void;
}

interface FloatingPanelCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  compact = false,
  onNavigate,
}) => {
  const { t } = useTranslation();
  const {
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
  } = useNotifications();

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<FloatingPanelCoords | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const updatePanelCoords = useCallback(() => {
    if (!buttonRef.current || typeof window === 'undefined') return;
    const rect = buttonRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gutter = 12;
    const top = Math.max(8, Math.round(rect.bottom + 8));
    const maxHeight = Math.max(240, Math.min(540, vh - top - gutter));

    if (vw < 640) {
      setCoords({
        top,
        left: gutter,
        width: vw - gutter * 2,
        maxHeight,
      });
      return;
    }

    const panelWidth = Math.min(400, vw - gutter * 2);
    const preferredLeft = rect.right - panelWidth;
    const clampedLeft = Math.min(Math.max(gutter, preferredLeft), vw - panelWidth - gutter);
    setCoords({
      top,
      left: Math.round(clampedLeft),
      width: panelWidth,
      maxHeight,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePanelCoords();
    refreshBrowserPermission();
    void refreshNotifications();

    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const handleReposition = () => updatePanelCoords();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updatePanelCoords, refreshBrowserPermission, refreshNotifications]);

  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <div ref={containerRef} className="relative inline-flex items-center shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            if (next) {
              updatePanelCoords();
            }
            return next;
          });
        }}
        aria-label={
          unreadCount > 0
            ? t('notifications.bellAriaUnread', { count: unreadCount })
            : t('notifications.bellAria')
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        data-testid="notification-bell-button"
        className={`relative inline-flex items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F47721] ${
          compact ? 'p-1.5 min-w-[36px] min-h-[36px]' : 'p-2 min-w-[38px] min-h-[38px]'
        } ${
          open
            ? 'bg-[#207747] text-[#F47721]'
            : 'text-white hover:bg-[#207747] hover:text-[#F47721]'
        }`}
      >
        <Bell className={compact ? 'w-5 h-5' : 'w-[18px] h-[18px]'} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            data-testid="notification-unread-badge"
            className="absolute -top-0.5 -end-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F47721] text-white text-[10px] font-extrabold leading-none flex items-center justify-center ring-2 ring-[#17613A] tabular-nums shadow-sm"
          >
            {badgeLabel}
          </span>
        )}
      </button>

      {open && coords && (
        <div
          role="dialog"
          aria-label={t('notifications.panelTitle')}
          data-testid="notification-panel"
          style={{
            position: 'fixed',
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            width: `${coords.width}px`,
            maxHeight: `${coords.maxHeight}px`,
          }}
          className="z-[60] flex flex-col bg-white text-[#303030] border border-[#E5E7EB] rounded-xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#17613A] text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Bell className="w-4 h-4 text-[#F47721] shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-bold truncate">{t('notifications.panelTitle')}</h2>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#F47721] text-white rounded-full tabular-nums shrink-0">
                  {unreadCount}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('notifications.closePanelAria')}
              className="p-1 rounded-md text-white/80 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Action Toolbar */}
          <div className="px-3.5 py-2 bg-[#F5F8F5] border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            {notifications.length > 0 ? (
              <div className="flex items-center gap-3 flex-wrap">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllAsRead()}
                    className="inline-flex items-center gap-1 font-semibold text-[#17613A] hover:text-[#F47721] transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('notifications.markAllRead')}</span>
                  </button>
                )}
              </div>
            ) : (
              <span className="text-[#303030]/65 font-medium">
                {t('notifications.upToDate')}
              </span>
            )}

            {notifications.length > 0 && (
              <button
                type="button"
                onClick={() => void clearAllNotifications()}
                data-testid="notification-clear-all"
                className="inline-flex items-center gap-1 font-semibold text-red-600 hover:text-red-700 transition-colors ms-auto"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('notifications.clearAll')}</span>
              </button>
            )}
          </div>

          {/* Browser Push Notification Permission Strip */}
          {browserPermission === 'default' && (
            <div className="px-3.5 py-2 bg-[#FFF8F3] border-b border-[#F47721]/20 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              <div className="flex items-center gap-1.5 text-[#303030]/90 min-w-0 flex-1">
                <BellRing className="w-3.5 h-3.5 text-[#F47721] shrink-0" aria-hidden="true" />
                <span className="font-medium leading-snug break-words">
                  {t('notifications.browserPromptDesc')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void requestBrowserPermission()}
                data-testid="enable-browser-notifications"
                className="px-2.5 py-1 bg-[#F47721] hover:bg-[#d96312] text-white font-semibold rounded text-[11px] shrink-0 transition-colors"
              >
                {t('notifications.enableBrowserAlerts')}
              </button>
            </div>
          )}

          {browserPermission === 'granted' && (
            <div className="px-3.5 py-2 bg-[#F0F7F2] border-b border-[#17613A]/15 flex items-center gap-1.5 text-xs text-[#17613A] font-medium shrink-0">
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="leading-snug break-words">
                {t('notifications.browserAlertsActive')}
              </span>
            </div>
          )}

          {browserPermission === 'denied' && (
            <div
              role="status"
              data-testid="browser-notifications-blocked-banner"
              className="px-3.5 py-2.5 bg-[#FEF3C7] border-b border-[#F59E0B]/30 text-[#78350F] text-xs shrink-0 space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-1.5 min-w-0">
                  <BellOff className="w-3.5 h-3.5 mt-0.5 text-[#B45309] shrink-0" aria-hidden="true" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-bold leading-snug break-words">
                      {t('notifications.browserAlertsBlockedTitle')}
                    </p>
                    <p className="text-[11px] text-[#78350F]/90 leading-relaxed break-words">
                      {t('notifications.browserAlertsBlockedHelp')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    refreshBrowserPermission();
                  }}
                  data-testid="recheck-browser-notifications"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/80 hover:bg-white border border-[#F59E0B]/40 text-[#92400E] font-semibold text-[11px] shrink-0 transition-colors"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>{t('notifications.recheckPermission')}</span>
                </button>
              </div>
            </div>
          )}

          {browserPermission === 'unsupported' && (
            <div className="px-3.5 py-2 bg-[#F5F8F5] border-b border-[#E5E7EB] flex items-center gap-1.5 text-[11px] text-[#303030]/75 font-medium shrink-0">
              <BellOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="leading-snug break-words">
                {t('notifications.browserAlertsUnsupported')}
              </span>
            </div>
          )}

          {/* Notification Items List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#E5E7EB]">
            {loading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 rounded-lg bg-[#F5F8F5] animate-pulse" />
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <div
                data-testid="notification-empty-state"
                className="px-5 py-10 text-center space-y-2"
              >
                <div className="w-10 h-10 rounded-full bg-[#F5F8F5] text-[#17613A]/60 flex items-center justify-center mx-auto">
                  <Bell className="w-5 h-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-[#17613A]">
                  {t('notifications.emptyTitle')}
                </p>
                <p className="text-xs text-[#303030]/75 leading-relaxed">
                  {t('notifications.emptyDesc')}
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const isUpdated = item.eventType === 'updated';
                return (
                  <div
                    key={item.eventKey}
                    data-testid="notification-item"
                    data-event-key={item.eventKey}
                    className={`p-3.5 transition-colors relative group ${
                      item.isRead
                        ? 'bg-white hover:bg-[#F5F8F5]/70'
                        : 'bg-[#F0F7F2] hover:bg-[#E7F3EB]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          {!item.isRead && (
                            <span
                              className="w-2 h-2 rounded-full bg-[#F47721] shrink-0"
                              aria-label={t('notifications.unreadLabel')}
                            />
                          )}
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                              isUpdated
                                ? 'bg-[#FFF0E5] text-[#C85A0D] border border-[#F47721]/30'
                                : 'bg-[#E1F1E6] text-[#17613A] border border-[#17613A]/25'
                            }`}
                          >
                            {isUpdated
                              ? t('notifications.badgeUpdated')
                              : t('notifications.badgeNew')}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#303030]/70 tabular-nums">
                            <Calendar className="w-3 h-3 text-[#207747]" aria-hidden="true" />
                            <span>{item.announcementDate}</span>
                          </span>
                        </div>

                        <Link
                          to={`/schemes/${item.schemeSlug}`}
                          onClick={() => {
                            if (!item.isRead) void markAsRead(item.eventKey);
                            setOpen(false);
                            onNavigate?.();
                          }}
                          className="block text-sm font-bold text-[#17613A] hover:text-[#F47721] transition-colors leading-snug break-words"
                        >
                          <TranslatedText text={item.schemeName} />
                        </Link>

                        <p className="mt-1 text-xs text-[#303030]/85 leading-relaxed line-clamp-2 break-words">
                          <TranslatedText text={item.description} />
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px]">
                          <Link
                            to={`/schemes/${item.schemeSlug}`}
                            onClick={() => {
                              if (!item.isRead) void markAsRead(item.eventKey);
                              setOpen(false);
                              onNavigate?.();
                            }}
                            className="inline-flex items-center gap-1 font-semibold text-[#17613A] hover:text-[#F47721] transition-colors"
                          >
                            <span>{t('notifications.viewScheme')}</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </Link>

                          {!item.isRead && (
                            <button
                              type="button"
                              onClick={() => void markAsRead(item.eventKey)}
                              data-testid="notification-mark-read"
                              className="inline-flex items-center gap-1 font-semibold text-[#207747] hover:text-[#17613A] transition-colors"
                            >
                              <Check className="w-3 h-3" aria-hidden="true" />
                              <span>{t('notifications.markRead')}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void dismissNotification(item.eventKey)}
                        aria-label={t('notifications.dismissAria', { name: item.schemeName })}
                        title={t('notifications.dismiss')}
                        data-testid="notification-dismiss"
                        className="p-1 rounded-md text-[#303030]/55 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
