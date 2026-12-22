import React, { useState } from 'react';
import { ShieldCheck, Wrench, Database, Mic, RefreshCw, X } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { PrivacyPolicy } from './PrivacyPolicy';
import { EfGoldMark } from './EfGoldEmblem';
import { ThemePickerButton } from './ThemePicker';
import type { UITheme } from '../lib/themes';

interface SignedOutLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
  needsPopupReopen?: boolean;
  activeTheme: UITheme;
  onOpenThemePicker: () => void;
}

const GoogleMark: React.FC = () => (
  <svg
    className="gsi-material-button-icon"
    version="1.1"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 48 48"
    aria-hidden="true"
  >
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    <path fill="none" d="M0 0h48v48H0z" />
  </svg>
);

export const SignedOutLanding: React.FC<SignedOutLandingProps> = ({
  onSignIn,
  isSigningIn,
  notice,
  needsPopupReopen = false,
  activeTheme,
  onOpenThemePicker,
}) => {
  const [showPrivacy, setShowPrivacy] = useState(false);
  const isLight = activeTheme.mode === 'light';

  return (
    <div
      className={`relative min-h-screen overflow-hidden ${activeTheme.landingTextClass}`}
      style={{ background: activeTheme.fallbackGradient }}
    >
      {/* Dynamic Luxury Automotive Backdrop */}
      <img
        src={activeTheme.backgroundUrl}
        alt={activeTheme.backgroundAlt}
        referrerPolicy="no-referrer"
        className="fixed inset-0 h-full w-full object-cover object-center transition-opacity duration-500"
      />
      <div
        className="fixed inset-0 transition-all duration-500"
        style={{ background: activeTheme.overlayGradient }}
      />

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Clean 3-Zone Top Bar */}
        <header className={`border-b backdrop-blur-md transition-colors duration-300 ${activeTheme.landingHeaderClass}`}>
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 h-16">
            <a
              href="#top"
              className="flex items-center gap-2 text-lg sm:text-xl font-bold tracking-tight font-display whitespace-nowrap shrink-0"
            >
              <EfGoldMark size={42} label="Ef" />
              <span>Easy fault</span>
            </a>

            <nav
              className={`hidden md:flex items-center gap-6 text-sm font-medium ${
                isLight ? 'text-slate-700' : 'text-slate-200'
              }`}
            >
              <a
                href="#features"
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  isLight ? 'hover:text-slate-950' : 'hover:text-white'
                }`}
              >
                المزايا
              </a>
              <a
                href="#workspace"
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  isLight ? 'hover:text-slate-950' : 'hover:text-white'
                }`}
              >
                نماذج Google
              </a>
            </nav>

            <div className="flex items-center gap-2.5 shrink-0">
              <ThemePickerButton activeTheme={activeTheme} onOpen={onOpenThemePicker} />
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer ${activeTheme.primaryButtonClass}`}
              >
                {isSigningIn ? 'جاري الدخول...' : 'دخول'}
              </button>
            </div>
          </div>
        </header>

        {/* Minimal Hero */}
        <main id="top" className="flex-1 mx-auto max-w-6xl w-full px-4 sm:px-6 py-12 sm:py-16 flex flex-col justify-center">
          <div className="max-w-2xl">
            <p
              className="text-sm font-semibold mb-3"
              style={{ color: activeTheme.accentTextHex }}
            >
              تشخيص ذكي بالصوت والصورة · 6 واجهات فاخرة
            </p>
            <h1
              className={`text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight [text-wrap:balance] ${activeTheme.landingTextClass}`}
            >
              شخّص أعطال سيارتك بسهولة واحترافية
            </h1>
            <p
              className={`mt-5 text-base lg:text-lg leading-relaxed max-w-xl ${activeTheme.landingMutedClass}`}
            >
              سجّل صوت المحرك، أرفق صورة العطل، وحدد نوع وموديل سيارتك لتحصل على تشخيص هندسي فوري مدعوم بنماذج الذكاء الاصطناعي وGoogle Forms.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="gsi-material-button"
              >
                <GoogleMark />
                <span>
                  {isSigningIn
                    ? 'جاري فتح نافذة Google...'
                    : needsPopupReopen
                      ? 'إعادة فتح نافذة Google للدخول'
                      : 'تسجيل الدخول بحساب Google'}
                </span>
              </button>
              <PWAInstallButton />
            </div>

            {notice && (
              <div
                className={`mt-4 max-w-xl rounded-xl border backdrop-blur-sm px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isLight
                    ? 'border-amber-300 bg-amber-50/95 text-amber-950'
                    : 'border-amber-300/35 bg-slate-950/75 text-amber-100'
                }`}
              >
                <span>{notice}</span>
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={isSigningIn}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold shrink-0 cursor-pointer transition-colors ${activeTheme.primaryButtonClass}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>فتح النافذة</span>
                </button>
              </div>
            )}

            <div
              className={`mt-6 flex items-center gap-2 text-xs ${
                isLight ? 'text-slate-700' : 'text-slate-300'
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: activeTheme.accentTextHex }} />
              <span>يتم الربط بحساب Google بإذنك لإنشاء نماذج الفحص وقراءة الردود فقط · التشخيص تقديري.</span>
            </div>
          </div>

          {/* 3 Airy Feature Highlights */}
          <section id="features" className="mt-14 sm:mt-16 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            <div className={`rounded-xl border backdrop-blur-md p-5 space-y-2 transition-colors duration-300 ${activeTheme.landingCardClass}`}>
              <Wrench className="h-5 w-5" style={{ color: activeTheme.accentTextHex }} />
              <h3 className="text-base font-bold">الأدوات والمهندس المختص</h3>
              <p className={`text-sm leading-relaxed ${activeTheme.landingMutedClass}`}>
                اختر بين مهندس ميكانيكا، كهرباء وOBD-II، هجين وكهرباء، أو مستشار التكلفة.
              </p>
            </div>
            <div className={`rounded-xl border backdrop-blur-md p-5 space-y-2 transition-colors duration-300 ${activeTheme.landingCardClass}`}>
              <Mic className="h-5 w-5" style={{ color: activeTheme.accentTextHex }} />
              <h3 className="text-base font-bold">تشخيص العطل بالصوت والصورة</h3>
              <p className={`text-sm leading-relaxed ${activeTheme.landingMutedClass}`}>
                سجّل صوت العطل مباشرة أو ارفع صوراً للقطع والطبلون مع تحديد موديل السيارة.
              </p>
            </div>
            <div id="workspace" className={`rounded-xl border backdrop-blur-md p-5 space-y-2 transition-colors duration-300 ${activeTheme.landingCardClass}`}>
              <Database className="h-5 w-5" style={{ color: activeTheme.accentTextHex }} />
              <h3 className="text-base font-bold">نماذج Google + عمل دون إنترنت</h3>
              <p className={`text-sm leading-relaxed ${activeTheme.landingMutedClass}`}>
                استقبل بلاغات السيارات عبر Google Forms واستعرض أكواد OBD-II دون إنترنت.
              </p>
            </div>
          </section>
        </main>

        <footer
          className={`border-t backdrop-blur-sm py-5 ${
            isLight
              ? 'border-slate-900/10 bg-white/70 text-slate-700'
              : 'border-white/10 bg-slate-950/45 text-slate-300'
          }`}
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <span>© 2026 Easy fault — جميع الحقوق محفوظة لـ عباس فيصل رياح · التشخيص تقديري ومساعد</span>
            <button
              type="button"
              onClick={() => setShowPrivacy(true)}
              className="font-semibold hover:underline cursor-pointer"
              style={{ color: activeTheme.accentTextHex }}
            >
              سياسة الخصوصية
            </button>
          </div>
        </footer>
      </div>

      {showPrivacy && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 overflow-y-auto"
          onClick={() => setShowPrivacy(false)}
        >
          <div
            className="relative w-full max-w-3xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowPrivacy(false)}
              className="absolute top-4 end-4 z-10 rounded-lg bg-white/15 p-2 text-white hover:bg-white/25 cursor-pointer"
              aria-label="إغلاق سياسة الخصوصية"
            >
              <X className="h-4 w-4" />
            </button>
            <PrivacyPolicy />
          </div>
        </div>
      )}
    </div>
  );
};
