import React, { useMemo, useState } from 'react';
import { Search, MessageSquare, ChevronDown, ChevronUp } from 'lucide-react';
import {
  OBD_DATABASE,
  SEVERITY_LABELS,
  SYSTEM_LABELS,
  type FaultSeverity,
  type FaultSystem,
} from '../lib/obdData';

interface ObdDatabaseProps {
  onDiagnoseCode: (prompt: string) => void;
}

const SYSTEM_FILTERS: Array<{ id: 'all' | FaultSystem; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'engine', label: 'المحرك (P)' },
  { id: 'chassis', label: 'الشاصيه (C)' },
  { id: 'body', label: 'الهيكل (B)' },
  { id: 'network', label: 'الشبكات (U)' },
];

const SEVERITY_FILTERS: Array<{ id: 'all' | FaultSeverity; label: string }> = [
  { id: 'all', label: 'كل الخطورة' },
  { id: 'critical', label: 'حرج' },
  { id: 'moderate', label: 'متوسط' },
  { id: 'minor', label: 'خفيف' },
];

export const ObdDatabase: React.FC<ObdDatabaseProps> = ({ onDiagnoseCode }) => {
  const [query, setQuery] = useState('');
  const [systemFilter, setSystemFilter] = useState<'all' | FaultSystem>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | FaultSeverity>('all');
  const [expandedCode, setExpandedCode] = useState<string | null>(OBD_DATABASE[0].code);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OBD_DATABASE.filter((entry) => {
      if (systemFilter !== 'all' && entry.system !== systemFilter) return false;
      if (severityFilter !== 'all' && entry.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        entry.code.toLowerCase().includes(q) ||
        entry.titleAr.toLowerCase().includes(q) ||
        entry.titleEn.toLowerCase().includes(q) ||
        entry.symptoms.toLowerCase().includes(q)
      );
    });
  }, [query, systemFilter, severityFilter]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-lg">
            <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالكود (مثل P0300 أو U0100) أو وصف العطل..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 ps-9 pe-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 dark:focus:border-amber-500 focus:outline-none"
            />
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {filtered.length} من {OBD_DATABASE.length} كود متاح دون إنترنت
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {SYSTEM_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSystemFilter(f.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  systemFilter === f.id
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {SEVERITY_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSeverityFilter(f.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  severityFilter === f.id
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            لا توجد أكواد مطابقة لبحثك
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSystemFilter('all');
              setSeverityFilter('all');
            }}
            className="mt-3 text-xs font-semibold text-amber-700 dark:text-amber-400 underline cursor-pointer"
          >
            إعادة ضبط البحث
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
          {filtered.map((entry) => {
            const isOpen = expandedCode === entry.code;
            const severityTextClass =
              entry.severity === 'critical'
                ? 'text-red-700 dark:text-red-400'
                : entry.severity === 'moderate'
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-emerald-700 dark:text-emerald-400';

            return (
              <div key={entry.code}>
                <button
                  type="button"
                  onClick={() => setExpandedCode(isOpen ? null : entry.code)}
                  className="w-full p-5 flex items-center justify-between gap-4 text-start hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {entry.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{SYSTEM_LABELS[entry.system]}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${severityTextClass}`}>
                        درجة الخطورة: {SEVERITY_LABELS[entry.severity]}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                      {entry.titleAr}
                    </h3>
                    <p className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400">
                      {entry.titleEn}
                    </p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-5 w-5 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-5 w-5 shrink-0 text-slate-400" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 bg-slate-50/70 dark:bg-slate-950/40 space-y-4">
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      <strong className="text-slate-900 dark:text-slate-100">الأعراض الشائعة: </strong>
                      {entry.symptoms}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <h4 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">
                          الأسباب الأكثر احتمالاً
                        </h4>
                        <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc list-inside leading-relaxed">
                          {entry.causes.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">
                          خطوات الفحص الموصى بها
                        </h4>
                        <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc list-inside leading-relaxed">
                          {entry.checks.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          onDiagnoseCode(
                            `ظهر عندي كود العطل ${entry.code} (${entry.titleAr}). أعطني خطة تشخيص وفحص عملية مرتبة حسب التكلفة والأولوية، مع احتمالية الأعطال الشائعة حسب الموديل.`
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-amber-500 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>تشخيص {entry.code} بالذكاء الاصطناعي</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
