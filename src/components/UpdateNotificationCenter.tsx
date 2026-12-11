import React, {useEffect, useState} from 'react';
import {
  Bell,
  BellRing,
  CheckCircle2,
  Paintbrush,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  APP_UPDATE_LOG,
  CURRENT_APP_VERSION,
  UI_STYLE_PRESETS,
  type UiStylePresetId,
} from '../data/appUpdates';
import {audioEngine} from '../utils/audioEngine';
import type {AppTabId} from './OrderedCurriculumView';

const SEEN_VERSION_STORAGE_KEY = 'swaraloka_seen_version_v1';
const PUSH_NOTIF_PREF_KEY = 'swaraloka_update_notif_enabled_v1';

interface UpdateNotificationCenterProps {
  langCode: string;
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
  activeStylePreset: UiStylePresetId;
  onApplyStylePreset: (presetId: UiStylePresetId) => void;
  onOpenStyleCustomizer: () => void;
  onNavigate: (tab: AppTabId, subSection?: string) => void;
  onHasUnreadChange?: (hasUnread: boolean) => void;
}

export const UpdateNotificationCenter: React.FC<UpdateNotificationCenterProps> = ({
  langCode,
  isOpen,
  onClose,
  onOpen,
  activeStylePreset,
  onApplyStylePreset,
  onOpenStyleCustomizer,
  onNavigate,
  onHasUnreadChange,
}) => {
  const isMl = langCode === 'ml';
  const [showUpdateBanner, setShowUpdateBanner] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [checkStatusMsg, setCheckStatusMsg] = useState('');
  const [notifEnabled, setNotifEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PUSH_NOTIF_PREF_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // Detect new version or Service Worker update
  useEffect(() => {
    try {
      const seenVersion = localStorage.getItem(SEEN_VERSION_STORAGE_KEY);
      if (seenVersion !== CURRENT_APP_VERSION) {
        setHasUnread(true);
        setShowUpdateBanner(true);
        onHasUnreadChange?.(true);

        if (
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted' &&
          localStorage.getItem(PUSH_NOTIF_PREF_KEY) === 'true'
        ) {
          try {
            new Notification(`SwaraLoka v${CURRENT_APP_VERSION}`, {
              body: isMl
                ? 'പുതിയ അപ്‌ഡേറ്റ്: ലൈവ് കോർഡ്സ്, പാട്ടുകാരുടെ വിവരങ്ങൾ, പുതിയ സ്റ്റൈലുകൾ!'
                : 'New update ready: Live Chord Analyzer, Famous Musicians & Style Themes!',
              icon: '/pwa-192x192.png',
            });
          } catch {
            // ignore on browsers blocking constructor directly
          }
        }
      }
    } catch {
      // ignore
    }

    const handleSwControllerChange = () => {
      setHasUnread(true);
      setShowUpdateBanner(true);
      onHasUnreadChange?.(true);
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', handleSwControllerChange);
      return () => {
        navigator.serviceWorker.removeEventListener('controllerchange', handleSwControllerChange);
      };
    }
  }, [isMl, onHasUnreadChange]);

  const markUpdatesAsRead = () => {
    setHasUnread(false);
    setShowUpdateBanner(false);
    onHasUnreadChange?.(false);
    try {
      localStorage.setItem(SEEN_VERSION_STORAGE_KEY, CURRENT_APP_VERSION);
    } catch {
      // ignore
    }
  };

  const handleToggleBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setCheckStatusMsg(
        isMl
          ? 'ഈ ബ്രൗസറിൽ നോട്ടിഫിക്കേഷൻ സപ്പോർട്ട് ലഭ്യമല്ല.'
          : 'Browser notifications are unavailable here.'
      );
      return;
    }

    if (notifEnabled) {
      setNotifEnabled(false);
      localStorage.setItem(PUSH_NOTIF_PREF_KEY, 'false');
      return;
    }

    const permission =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();

    if (permission === 'granted') {
      setNotifEnabled(true);
      localStorage.setItem(PUSH_NOTIF_PREF_KEY, 'true');
      audioEngine.playNote(523.25, 'piano', 0.3);
      audioEngine.playNote(659.25, 'piano', 0.45);
      try {
        new Notification('SwaraLoka Notifications Active', {
          body: isMl
            ? `പുതിയ അപ്‌ഡേറ്റുകളും സ്റ്റൈൽ മാറ്റങ്ങളും വരുമ്പോൾ അറിയിപ്പ് ലഭിക്കും (v${CURRENT_APP_VERSION}).`
            : `You will be notified whenever new music features and style updates arrive (v${CURRENT_APP_VERSION}).`,
          icon: '/pwa-192x192.png',
        });
      } catch {
        // fallback inline toast
      }
      setCheckStatusMsg(
        isMl
          ? 'അപ്‌ഡേറ്റ് നോട്ടിഫിക്കേഷൻ ഓൺ ആക്കി!'
          : 'Update notifications enabled!'
      );
    } else {
      setCheckStatusMsg(
        isMl
          ? 'നോട്ടിഫിക്കേഷൻ അനുമതി നൽകിയില്ല. ആപ്പിനുള്ളിലെ ബെൽ ഐക്കണിൽ എപ്പോഴും കാണാം.'
          : 'Permission declined. Updates still appear in the Notification Bell.'
      );
    }
  };

  const handleManualUpdateCheck = async () => {
    setCheckingUpdate(true);
    setCheckStatusMsg('');
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
        }
      }
      audioEngine.playNote(659.25, 'piano', 0.35);
      setCheckStatusMsg(
        isMl
          ? `ഏറ്റവും പുതിയ പതിപ്പ് (v${CURRENT_APP_VERSION}) ഇപ്പോൾ ആക്റ്റീവ് ആണ്!`
          : `You are running the latest version (v${CURRENT_APP_VERSION})!`
      );
    } catch {
      setCheckStatusMsg(
        isMl ? `നിലവിലെ പതിപ്പ്: v${CURRENT_APP_VERSION}` : `Current version: v${CURRENT_APP_VERSION}`
      );
    } finally {
      setCheckingUpdate(false);
    }
  };

  return (
    <>
      {/* Live Slide-In Update Toast Banner when a new version is released */}
      {showUpdateBanner && !isOpen && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-14 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 rounded-2xl border-2 border-amber-500 bg-slate-900/95 p-3.5 text-white shadow-2xl backdrop-blur-md sm:top-20"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white">
                <BellRing className="h-4 w-4 animate-bounce" aria-hidden="true" />
              </span>
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-amber-300">
                  {isMl
                    ? `പുതിയ അപ്‌ഡേറ്റ് എത്തി! (v${CURRENT_APP_VERSION})`
                    : `New Update Available (v${CURRENT_APP_VERSION})`}
                </div>
                <p className="text-[11px] text-slate-200 leading-snug">
                  {isMl
                    ? 'ലൈവ് പാട്ട് കോർഡ്സ് ഡിറ്റക്ടർ, പാട്ടുകാരുടെ ലിസ്റ്റ്, പുതിയ സ്റ്റൈൽ ഓപ്ഷനുകൾ & വാൾപേപ്പറുകൾ ചേർത്തു.'
                    : 'Live Song Chord & Raga Detector, Famous Singers, New Style Options & Music Wallpapers.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => {
                  onApplyStylePreset('royal-concert');
                  markUpdatesAsRead();
                  onOpenStyleCustomizer();
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-amber-500 whitespace-nowrap"
              >
                <Paintbrush className="h-3 w-3" />
                <span>{isMl ? 'പുതിയ സ്റ്റൈൽ ഇടു' : 'New Style'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUpdateBanner(false);
                  onOpen();
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/25 whitespace-nowrap"
              >
                <span>{isMl ? 'കാണൂ' : 'Details'}</span>
              </button>
              <button
                type="button"
                onClick={markUpdatesAsRead}
                aria-label="Dismiss update notification"
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Notifications & Style Update Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="App updates and notification center"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-5"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  <span>
                    v{CURRENT_APP_VERSION} ·{' '}
                    {isMl ? 'അപ്‌ഡേഷൻ & നോട്ടിഫിക്കേഷൻ സെന്റർ' : 'Updates & Notification Center'}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                  {isMl
                    ? 'പുതിയ ഫീച്ചറുകളും സ്റ്റൈൽ മാറ്റങ്ങളും'
                    : "What's New, Style Updates & Alerts"}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  markUpdatesAsRead();
                  onClose();
                }}
                aria-label="Close notifications"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Notification Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/70">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {isMl ? 'പുതിയ അപ്‌ഡേറ്റ് നോട്ടിഫിക്കേഷൻ (Alerts)' : 'Update Alert Notifications'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {notifEnabled
                    ? isMl
                      ? 'അപ്‌ഡേഷനുകൾ വരുമ്പോൾ ഡിവൈസ് നോട്ടിഫിക്കേഷൻ ഓൺ ആണ്'
                      : 'Browser/Device notifications are active for new releases'
                    : isMl
                      ? 'നോട്ടിഫിക്കേഷൻ ലഭിക്കാൻ ബട്ടൺ ഓൺ ആക്കുക'
                      : 'Turn on to receive push alerts when updates arrive'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggleBrowserNotifications()}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    notifEnabled
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-amber-700 text-white hover:bg-amber-800'
                  }`}
                >
                  <BellRing className="h-3.5 w-3.5" />
                  <span>
                    {notifEnabled
                      ? isMl
                        ? 'നോട്ടിഫിക്കേഷൻ ഓൺ'
                        : 'Alerts ON'
                      : isMl
                        ? 'നോട്ടിഫിക്കേഷൻ ഓൺ ആക്കൂ'
                        : 'Enable Alerts'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleManualUpdateCheck()}
                  disabled={checkingUpdate}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                  <span>{isMl ? 'ചെക്ക് ചെയ്യൂ' : 'Check'}</span>
                </button>
              </div>
            </div>

            {checkStatusMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{checkStatusMsg}</span>
              </div>
            )}

            {/* Quick Style Switcher inside Updates */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {isMl
                    ? 'പുതിയ സ്റ്റൈൽ ഓപ്ഷനുകൾ (1-ക്ലിക്ക് സ്റ്റൈൽ മാറ്റം):'
                    : 'Update Style Presets (Instant Theme Transformation):'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    markUpdatesAsRead();
                    onClose();
                    onOpenStyleCustomizer();
                  }}
                  className="text-xs font-bold text-amber-700 hover:underline dark:text-amber-300"
                >
                  {isMl ? 'എല്ലാ വാൾപേപ്പറുകളും ->' : 'All Wallpapers ->'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {UI_STYLE_PRESETS.map((preset) => {
                  const selected = activeStylePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyStylePreset(preset.id)}
                      className={`rounded-xl border p-2.5 text-left transition-all ${
                        selected
                          ? 'border-amber-600 ring-2 ring-amber-500/30 bg-amber-50/70 dark:bg-amber-950/40'
                          : 'border-slate-200 bg-white hover:border-amber-400 dark:border-slate-800 dark:bg-slate-800/70'
                      }`}
                    >
                      <div className={`mb-2 h-8 w-full rounded-lg bg-gradient-to-r ${preset.previewGradient} border border-slate-200/60 dark:border-slate-700`} />
                      <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 leading-tight">
                        {isMl ? preset.nameMl : preset.nameEn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Structured Changelog Entries */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {isMl ? `v${CURRENT_APP_VERSION} പുതിയ വിശേഷങ്ങൾ:` : `v${CURRENT_APP_VERSION} Release Highlights:`}
              </div>
              {APP_UPDATE_LOG.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/60 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      {entry.dateLabel} · v{entry.version}
                    </span>
                    {hasUnread && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        {isMl ? 'പുതിയത്' : 'NEW'}
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isMl ? entry.titleMl : entry.titleEn}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {isMl ? entry.summaryMl : entry.summaryEn}
                  </p>
                  {entry.targetAction && (
                    <button
                      type="button"
                      onClick={() => {
                        markUpdatesAsRead();
                        onClose();
                        onNavigate(entry.targetAction!.tab, entry.targetAction!.subSection);
                      }}
                      className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500"
                    >
                      <span>{isMl ? entry.targetAction.labelMl : entry.targetAction.labelEn}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
