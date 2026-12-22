import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  MessageSquare,
  FileSpreadsheet,
  Video,
  Database,
  Smartphone,
  LogOut,
  WifiOff,
  Loader2,
  Menu,
  X,
  ShieldCheck,
  Trash2,
  Crown,
} from 'lucide-react';
import {
  clearAccessToken,
  deleteCurrentAccount,
  getGooglePopupErrorMessage,
  googleSignIn,
  initAuth,
  logout,
} from './lib/auth';
import {
  applyThemeToDocument,
  getThemeById,
  loadSavedThemeId,
  saveThemeId,
  type UIThemeId,
} from './lib/themes';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { SignedOutLanding } from './components/SignedOutLanding';
import { ChatWorkspace } from './components/ChatWorkspace';
import { GoogleFormsPanel } from './components/GoogleFormsPanel';
import { VideoStudio } from './components/VideoStudio';
import { ObdDatabase } from './components/ObdDatabase';
import { PlayStoreReadiness } from './components/PlayStoreReadiness';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { BillingPanel } from './components/BillingPanel';
import { ConfirmModal } from './components/ConfirmModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { EfGoldMark, EfIntroOverlay } from './components/EfGoldEmblem';
import { ThemePickerButton, ThemePickerModal } from './components/ThemePicker';

type ActiveTab = 'chat' | 'forms' | 'video' | 'obd' | 'billing' | 'store' | 'privacy';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'chat', label: 'التشخيص الذكي', icon: MessageSquare },
  { id: 'forms', label: 'نماذج Google', icon: FileSpreadsheet },
  { id: 'obd', label: 'أكواد OBD-II', icon: Database },
  { id: 'video', label: 'استوديو الفيديو', icon: Video },
  { id: 'billing', label: 'الاشتراك والباقات', icon: Crown },
  { id: 'store', label: 'متجر Google Play', icon: Smartphone },
  { id: 'privacy', label: 'سياسة الخصوصية', icon: ShieldCheck },
];

const TAB_TITLES: Record<ActiveTab, { title: string; subtitle: string }> = {
  chat: {
    title: 'المحادثة التشخيصية والبحث المباشر',
    subtitle: 'نماذج مجانية ومدفوعة مع حفظ سياق المحادثة ودعم البحث في Google',
  },
  forms: {
    title: 'إدارة نماذج استقبال الأعطال (Google Forms)',
    subtitle: 'أنشئ نماذج فحص حقيقية واقرأ ردود العملاء لتشخيصها مباشرة بالذكاء الاصطناعي',
  },
  obd: {
    title: 'دليل أكواد الأعطال OBD-II دون إنترنت',
    subtitle: 'قاعدة بيانات مدمجة وسريعة لأكواد المحرك والشاصيه والهيكل والشبكات',
  },
  video: {
    title: 'توليد فيديو توضيحي للأعطال',
    subtitle: 'مربوط بنموذج Gemini Omni 1.2 Flash المدفوع عبر Interactions API',
  },
  billing: {
    title: 'الاشتراك والباقات المدفوعة',
    subtitle: 'قارن بين الباقة المجانية والاحترافية وباقة الورش مع دفع خارجي آمن',
  },
  store: {
    title: 'جاهزية متجر Google Play والتخزين المحلي',
    subtitle: 'حالة التثبيت كتطبيق PWA ومقارنة النماذج المجانية والمدفوعة وخطة التوسع',
  },
  privacy: {
    title: 'سياسة الخصوصية وإدارة الحساب',
    subtitle: 'كيف نحمي بياناتك وخيار حذف الحساب وجميع البيانات المرتبطة به',
  },
};

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [needsPopupReopen, setNeedsPopupReopen] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [prefillPrompt, setPrefillPrompt] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);

  // Luxury 6-theme switcher state
  const [themeId, setThemeId] = useState<UIThemeId>(() => loadSavedThemeId());
  const [showThemePicker, setShowThemePicker] = useState(false);
  const activeTheme = getThemeById(themeId);
  const isLight = activeTheme.mode === 'light';

  // 2-second animated golden "Ef" entrance reveal on entering the app
  const [showEfIntro, setShowEfIntro] = useState(false);
  const [isReconnectingForms, setIsReconnectingForms] = useState(false);
  const [formsNotice, setFormsNotice] = useState<string | null>(null);
  const hasShownEntryIntroRef = useRef(false);

  const isOnline = useOnlineStatus();

  useEffect(() => {
    applyThemeToDocument(activeTheme);
  }, [activeTheme]);

  const handleSelectTheme = (nextId: UIThemeId) => {
    setThemeId(nextId);
    saveThemeId(nextId);
  };

  const handleIntroComplete = useCallback(() => {
    setShowEfIntro(false);
  }, []);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setNeedsPopupReopen(false);
        setAuthNotice(null);
        setIsCheckingAuth(false);
        if (!hasShownEntryIntroRef.current) {
          hasShownEntryIntroRef.current = true;
          setShowEfIntro(true);
        }
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setNeedsPopupReopen(false);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setToken(result.accessToken);
      setUser(result.user);
      setNeedsAuth(false);
      setNeedsPopupReopen(false);
      hasShownEntryIntroRef.current = true;
      setShowEfIntro(true);
    } catch (err) {
      setNeedsPopupReopen(true);
      setAuthNotice(getGooglePopupErrorMessage(err));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleReconnectGoogleForms = async () => {
    setIsReconnectingForms(true);
    setFormsNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      if (!result.accessToken) {
        setFormsNotice('لم يمنح Google صلاحية النماذج. يرجى المحاولة مجدداً والموافقة على صلاحية Google Forms.');
      }
    } catch (err) {
      setFormsNotice(getGooglePopupErrorMessage(err));
    } finally {
      setIsReconnectingForms(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    hasShownEntryIntroRef.current = false;
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setNeedsPopupReopen(false);
    setShowEfIntro(false);
    setFormsNotice(null);
  };

  const handleConfirmDeleteAccount = async () => {
    setIsDeletingAccount(true);
    setAccountError(null);
    try {
      await deleteCurrentAccount();
      hasShownEntryIntroRef.current = false;
      setShowDeleteModal(false);
      setUser(null);
      setToken(null);
      setNeedsAuth(true);
      setNeedsPopupReopen(false);
      setShowEfIntro(false);
      setFormsNotice(null);
      setAuthNotice('تم حذف حسابك وجميع بياناتك من التطبيق بنجاح.');
    } catch (err) {
      setAccountError(err instanceof Error ? err.message : 'تعذر حذف الحساب حالياً.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleAuthExpired = () => {
    // Only clear the in-memory Google Forms token without kicking the user out of the app
    clearAccessToken();
    setToken(null);
    setFormsNotice('انتهت صلاحية ربط Google Forms. اضغط الزر أدناه لإعادة ربط النماذج ومتابعة العمل.');
  };

  const handleDiagnoseFromSource = (prompt: string) => {
    setPrefillPrompt(prompt);
    setActiveTab('chat');
  };

  if (isCheckingAuth) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-[#070604] text-amber-100"
      >
        <div className="flex flex-col items-center gap-4">
          <EfGoldMark size={64} animateSheen label="Ef" />
          <div className="flex items-center gap-2 text-sm font-medium text-amber-100/80">
            <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
            <span>جاري التحقق من الجلسة...</span>
          </div>
        </div>
      </div>
    );
  }

  if (needsAuth || !user) {
    return (
      <>
        <SignedOutLanding
          onSignIn={handleLogin}
          isSigningIn={isLoggingIn}
          notice={authNotice}
          needsPopupReopen={needsPopupReopen}
          activeTheme={activeTheme}
          onOpenThemePicker={() => setShowThemePicker(true)}
        />
        <ThemePickerModal
          open={showThemePicker}
          activeThemeId={themeId}
          onSelect={handleSelectTheme}
          onClose={() => setShowThemePicker(false)}
        />
      </>
    );
  }

  const headerMeta = TAB_TITLES[activeTab];

  return (
    <div
      className={`relative min-h-screen flex ${isLight ? 'text-slate-900' : 'text-slate-100'}`}
      style={{ background: activeTheme.fallbackGradient }}
    >
      {/* 2-second Golden "Ef" Intro Overlay that settles to the corner mark */}
      <EfIntroOverlay visible={showEfIntro} onComplete={handleIntroComplete} />

      {/* Dynamic Luxury Automotive Background */}
      <img
        src={activeTheme.backgroundUrl}
        alt={activeTheme.backgroundAlt}
        referrerPolicy="no-referrer"
        className="fixed inset-0 h-full w-full object-cover object-center pointer-events-none select-none transition-opacity duration-500"
      />
      <div
        className="fixed inset-0 pointer-events-none transition-all duration-500"
        style={{ background: activeTheme.overlayGradient }}
      />

      {/* Desktop Sidebar */}
      <aside
        className={`relative z-20 hidden lg:flex w-64 shrink-0 flex-col border-e backdrop-blur-xl transition-colors duration-300 ${activeTheme.sidebarClass}`}
      >
        {/* Corner Golden "Ef" Mark + Brand */}
        <div
          className={`h-16 px-4 border-b flex items-center justify-between gap-2 ${
            isLight ? 'border-slate-900/10' : 'border-white/10'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowEfIntro(true)}
            className="flex items-center gap-2.5 group cursor-pointer"
            title="إعادة عرض شعار Ef الذهبي"
            aria-label="إعادة عرض شعار Ef الذهبي"
          >
            <EfGoldMark
              size={46}
              className="transition-transform duration-200 group-hover:scale-105 drop-shadow-[0_2px_10px_rgba(212,155,47,0.35)]"
              label="شعار Ef الذهبي"
            />
            <span className="text-xl font-bold font-display tracking-tight whitespace-nowrap">
              Easy fault
            </span>
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active ? activeTheme.activeNavClass : activeTheme.inactiveNavClass
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div
          className={`p-4 border-t space-y-3 ${
            isLight ? 'border-slate-900/10' : 'border-white/10'
          }`}
        >
          <PWAInstallButton compact />
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">
                {user?.displayName || 'مستخدم Google'}
              </p>
              <p className={`text-[11px] truncate ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {user?.email || ''}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setAccountError(null);
                  setShowDeleteModal(true);
                }}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  isLight
                    ? 'text-slate-500 hover:bg-red-50 hover:text-red-600'
                    : 'text-slate-400 hover:bg-red-500/15 hover:text-red-400'
                }`}
                title="حذف الحساب وبياناته"
                aria-label="حذف الحساب وبياناته"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  isLight
                    ? 'text-slate-500 hover:bg-slate-900/8 hover:text-slate-900'
                    : 'text-slate-400 hover:bg-white/10 hover:text-white'
                }`}
                title="تسجيل الخروج"
                aria-label="تسجيل الخروج"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/65"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-72 h-full bg-white dark:bg-slate-900 border-e border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <EfGoldMark size={34} label="Ef" />
                <span className="text-xl font-bold font-display">Easy fault</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="إغلاق القائمة"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                      active
                        ? activeTheme.activeNavClass
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {user?.email}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    setAccountError(null);
                    setShowDeleteModal(true);
                  }}
                  className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10"
                  aria-label="حذف الحساب وبياناته"
                  title="حذف الحساب"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs font-semibold text-red-600 dark:text-red-400"
                >
                  خروج
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <header
          className={`sticky top-0 z-20 h-16 border-b backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-4 transition-colors duration-300 ${activeTheme.headerClass}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className={`lg:hidden p-2 rounded-lg border ${activeTheme.iconButtonClass}`}
              aria-label="القائمة"
            >
              <Menu className="h-4 w-4" />
            </button>
            {/* Mobile Compact Corner Golden "Ef" Mark */}
            <button
              type="button"
              onClick={() => setShowEfIntro(true)}
              className="lg:hidden shrink-0 cursor-pointer"
              title="إعادة عرض شعار Ef الذهبي"
              aria-label="شعار Ef الذهبي"
            >
              <EfGoldMark size={40} label="Ef" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold truncate">
                {headerMeta.title}
              </h1>
              <p className={`hidden sm:block text-xs truncate ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                {headerMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('billing')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${activeTheme.primaryButtonClass}`}
              title="الترقية والاشتراك في النماذج المدفوعة"
            >
              <Crown className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">ترقية / اشتراك</span>
              <span className="sm:hidden">اشتراك</span>
            </button>
            <ThemePickerButton activeTheme={activeTheme} onOpen={() => setShowThemePicker(true)} compact />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'chat' && (
            <ChatWorkspace
              prefillPrompt={prefillPrompt}
              onPrefillConsumed={() => setPrefillPrompt(null)}
              onOpenBilling={() => setActiveTab('billing')}
            />
          )}
          {activeTab === 'forms' && (
            <GoogleFormsPanel
              token={token}
              onAuthExpired={handleAuthExpired}
              onReconnect={handleReconnectGoogleForms}
              isReconnecting={isReconnectingForms}
              reconnectNotice={formsNotice}
              onDiagnoseText={handleDiagnoseFromSource}
            />
          )}
          {activeTab === 'obd' && (
            <ObdDatabase onDiagnoseCode={handleDiagnoseFromSource} />
          )}
          {activeTab === 'video' && (
            <VideoStudio onOpenBilling={() => setActiveTab('billing')} />
          )}
          {activeTab === 'billing' && <BillingPanel />}
          {activeTab === 'store' && <PlayStoreReadiness />}
          {activeTab === 'privacy' && (
            <PrivacyPolicy
              showAccountControls
              onRequestDeleteAccount={() => {
                setAccountError(null);
                setShowDeleteModal(true);
              }}
            />
          )}
        </main>

        {/* Subtle Page Footer Copyright (as requested: Welcome screen & bottom of pages only) */}
        <footer
          className={`px-4 sm:px-6 py-4 text-center text-xs border-t backdrop-blur-sm ${
            isLight
              ? 'border-slate-900/10 bg-white/60 text-slate-700'
              : 'border-white/10 bg-slate-950/45 text-slate-300'
          }`}
        >
          © 2026 Easy fault — جميع الحقوق محفوظة لـ عباس فيصل رياح
        </footer>
      </div>

      {/* 6 Luxury Themes Picker Modal */}
      <ThemePickerModal
        open={showThemePicker}
        activeThemeId={themeId}
        onSelect={handleSelectTheme}
        onClose={() => setShowThemePicker(false)}
      />

      <ConfirmModal
        open={showDeleteModal}
        title="حذف الحساب وجميع البيانات نهائياً؟"
        description={
          accountError
            ? accountError
            : 'سيتم حذف جميع بلاغاتك المسجلة على الخادم، ومسح التفضيلات المحلية، وحذف حساب الدخول نهائياً. لا يمكن التراجع عن هذا الإجراء.'
        }
        confirmLabel="نعم، حذف الحساب نهائياً"
        destructive
        busy={isDeletingAccount}
        onConfirm={handleConfirmDeleteAccount}
        onCancel={() => {
          if (!isDeletingAccount) {
            setShowDeleteModal(false);
            setAccountError(null);
          }
        }}
      />

      {/* Real Offline Banner (only rendered when offline) */}
      {!isOnline && (
        <div className="fixed bottom-4 start-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>وضع عدم الاتصال — دليل OBD-II متاح محلياً.</span>
        </div>
      )}
    </div>
  );
}
