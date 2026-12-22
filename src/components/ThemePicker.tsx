import React from 'react';
import { Check, Palette, X } from 'lucide-react';
import { UI_THEMES, type UITheme, type UIThemeId } from '../lib/themes';

interface ThemePickerButtonProps {
  activeTheme: UITheme;
  onOpen: () => void;
  compact?: boolean;
}

export const ThemePickerButton: React.FC<ThemePickerButtonProps> = ({
  activeTheme,
  onOpen,
  compact = false,
}) => {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${activeTheme.iconButtonClass}`}
      aria-label="تغيير واجهة التطبيق"
      title="اختيار واجهة التطبيق (6 واجهات)"
    >
      <Palette className="h-4 w-4 shrink-0" />
      {!compact && <span>الواجهات ({UI_THEMES.length})</span>}
    </button>
  );
};

interface ThemePickerModalProps {
  open: boolean;
  activeThemeId: UIThemeId;
  onSelect: (id: UIThemeId) => void;
  onClose: () => void;
}

export const ThemePickerModal: React.FC<ThemePickerModalProps> = ({
  open,
  activeThemeId,
  onSelect,
  onClose,
}) => {
  if (!open) return null;

  const isLight = activeThemeId === 'gallery';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="معرض الواجهات الفاخرة"
    >
      <div
        className={`relative w-full max-w-4xl rounded-2xl border p-5 sm:p-6 shadow-2xl my-auto ${
          isLight
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-slate-950/95 border-white/15 text-white'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-current/10">
          <div>
            <h2 className="text-lg sm:text-xl font-bold font-display">
              اختر الواجهة التي تعجبك
            </h2>
            <p className={`mt-1 text-xs sm:text-sm ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              6 واجهات فاخرة بخلفيات وألوان مميزة · يتم تطبيق اختيارك فوراً وحفظه تلقائياً
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg p-2 transition-colors cursor-pointer shrink-0 ${
              isLight ? 'text-slate-500 hover:bg-slate-100' : 'text-slate-300 hover:bg-white/10'
            }`}
            aria-label="إغلاق معرض الواجهات"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {UI_THEMES.map((theme) => {
            const active = theme.id === activeThemeId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onSelect(theme.id)}
                className={`group relative overflow-hidden rounded-xl border text-start transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                  active
                    ? isLight
                      ? 'border-slate-900 ring-2 ring-slate-900/20'
                      : 'border-amber-300 ring-2 ring-amber-300/30'
                    : isLight
                      ? 'border-slate-200 hover:border-slate-400'
                      : 'border-white/12 hover:border-white/35'
                }`}
              >
                {/* Theme Preview Image */}
                <div
                  className="relative h-28 w-full overflow-hidden"
                  style={{ background: theme.fallbackGradient }}
                >
                  <img
                    src={theme.backgroundUrl}
                    alt={theme.backgroundAlt}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0"
                    style={{ background: theme.overlayGradient }}
                  />
                  {/* Palette Swatches */}
                  <div className="absolute bottom-2.5 start-2.5 flex items-center gap-1.5">
                    {theme.swatchColors.map((hex) => (
                      <span
                        key={hex}
                        className="h-3.5 w-3.5 rounded-full border border-white/40 shadow-sm"
                        style={{ backgroundColor: hex }}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  {active && (
                    <span
                      className="absolute top-2.5 end-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full shadow-md"
                      style={{
                        backgroundColor: theme.accentHex,
                        color: theme.accentOnSolidHex,
                      }}
                      aria-label="الواجهة النشطة"
                    >
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </div>

                {/* Clean Unboxed Theme Metadata */}
                <div
                  className={`p-3.5 ${
                    isLight ? 'bg-slate-50 text-slate-900' : 'bg-white/[0.04] text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold truncate">{theme.name}</span>
                    <span className={`text-[11px] shrink-0 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {theme.modeLabel}
                    </span>
                  </div>
                  <p className={`mt-1 text-xs truncate ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                    {theme.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 pt-4 border-t border-current/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg px-5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              isLight
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] hover:bg-[var(--ef-accent-hover)]'
            }`}
          >
            اعتماد وإغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
