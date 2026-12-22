import React, { useCallback, useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  Plus,
  RefreshCw,
  ExternalLink,
  Trash2,
  MessageSquare,
  AlertCircle,
  Inbox,
  Copy,
  Check,
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { authFetch } from '../lib/auth';

interface DriveFormFile {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

interface FormResponseEntry {
  responseId: string;
  createTime?: string;
  respondentEmail?: string;
  answers?: Record<
    string,
    {
      textAnswers?: {
        answers?: Array<{ value?: string }>;
      };
    }
  >;
}

interface GoogleFormsPanelProps {
  token: string | null;
  onAuthExpired: () => void;
  onReconnect: () => Promise<void>;
  isReconnecting?: boolean;
  reconnectNotice?: string | null;
  onDiagnoseText: (prompt: string) => void;
}

export const GoogleFormsPanel: React.FC<GoogleFormsPanelProps> = ({
  token,
  onAuthExpired,
  onReconnect,
  isReconnecting = false,
  reconnectNotice = null,
  onDiagnoseText,
}) => {
  const [forms, setForms] = useState<DriveFormFile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState<string>('استمارة فحص واستقبال أعطال السيارة');
  const [newDescription, setNewDescription] = useState<string>(
    'املأ بيانات السيارة وأعراض العطل ليتم تحليلها مباشرة عبر تطبيق Easy fault.'
  );
  const [showCreateConfirm, setShowCreateConfirm] = useState<boolean>(false);
  const [isCreating, setIsCreating] = useState<boolean>(false);

  const [selectedFormId, setSelectedFormId] = useState<string | null>(null);
  const [selectedFormMeta, setSelectedFormMeta] = useState<{ title?: string; responderUri?: string } | null>(null);
  const [questionTitles, setQuestionTitles] = useState<Record<string, string>>({});
  const [responses, setResponses] = useState<FormResponseEntry[]>([]);
  const [loadingResponses, setLoadingResponses] = useState<boolean>(false);
  const [copiedUri, setCopiedUri] = useState<boolean>(false);

  const [deleteTarget, setDeleteTarget] = useState<DriveFormFile | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const loadForms = useCallback(async () => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/forms', {
        includeGoogleToken: true,
        googleTokenOverride: token,
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'تعذر جلب النماذج من Google Drive.');
        return;
      }
      setForms(Array.isArray(data.files) ? data.files : []);
    } catch {
      setErrorMsg('تعذر الاتصال بالخادم لقراءة نماذج Google.');
    } finally {
      setIsLoading(false);
    }
  }, [token, onAuthExpired]);

  useEffect(() => {
    loadForms();
  }, [loadForms]);

  const loadResponses = async (formId: string) => {
    if (!token) {
      onAuthExpired();
      return;
    }
    setSelectedFormId(formId);
    setLoadingResponses(true);
    setErrorMsg(null);
    try {
      const safeId = encodeURIComponent(formId.trim());
      const res = await authFetch(`/api/forms/${safeId}/responses`, {
        includeGoogleToken: true,
        googleTokenOverride: token,
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'تعذر قراءة ردود النموذج.');
        return;
      }
      setSelectedFormMeta({
        title: data?.form?.info?.title,
        responderUri: data?.form?.responderUri,
      });
      setQuestionTitles(data?.questionTitles || {});
      setResponses(Array.isArray(data?.responses) ? data.responses : []);
    } catch {
      setErrorMsg('خطأ أثناء جلب الردود.');
    } finally {
      setLoadingResponses(false);
    }
  };

  const handleConfirmCreate = async () => {
    if (!token) {
      setShowCreateConfirm(false);
      onAuthExpired();
      return;
    }
    setIsCreating(true);
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/forms', {
        method: 'POST',
        includeGoogleToken: true,
        googleTokenOverride: token,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: newTitle.trim(),
          description: newDescription.trim(),
        }),
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'تعذر إنشاء النموذج.');
        return;
      }
      setShowCreateConfirm(false);
      await loadForms();
      if (data?.form?.formId) {
        await loadResponses(data.form.formId);
      }
    } catch {
      setErrorMsg('خطأ أثناء إنشاء نموذج Google Forms.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (!token) {
      setDeleteTarget(null);
      onAuthExpired();
      return;
    }
    setIsDeleting(true);
    setErrorMsg(null);
    try {
      const safeId = encodeURIComponent(deleteTarget.id.trim());
      const res = await authFetch(`/api/forms/${safeId}`, {
        method: 'DELETE',
        includeGoogleToken: true,
        googleTokenOverride: token,
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'تعذر نقل النموذج إلى سلة المهملات.');
        return;
      }
      if (selectedFormId === deleteTarget.id) {
        setSelectedFormId(null);
        setSelectedFormMeta(null);
        setResponses([]);
      }
      setDeleteTarget(null);
      await loadForms();
    } catch {
      setErrorMsg('خطأ أثناء حذف النموذج.');
    } finally {
      setIsDeleting(false);
    }
  };

  const buildDiagnosticPrompt = (entry: FormResponseEntry): string => {
    const lines: string[] = ['يرجى تشخيص بلاغ عطل السيارة التالي الوارد من Google Forms:'];
    for (const [qId, ans] of Object.entries(entry.answers || {})) {
      const title = questionTitles[qId] || qId;
      const val = (ans?.textAnswers?.answers || [])
        .map((a) => a.value || '')
        .filter(Boolean)
        .join('، ');
      if (val) {
        lines.push(`- ${title}: ${val}`);
      }
    }
    return lines.join('\n');
  };

  const copyResponderLink = async (uri: string) => {
    try {
      await navigator.clipboard.writeText(uri);
      setCopiedUri(true);
      setTimeout(() => setCopiedUri(false), 1800);
    } catch {
      // Ignore clipboard failure in restricted iframes
    }
  };

  if (!token) {
    return (
      <div className="rounded-2xl border border-white/15 bg-slate-950/76 backdrop-blur-xl p-6 sm:p-8 text-white space-y-4">
        <div className="flex items-start gap-3">
          <FileSpreadsheet className="h-6 w-6 shrink-0 mt-0.5" style={{ color: 'var(--ef-accent-icon)' }} />
          <div>
            <h2 className="text-lg sm:text-xl font-bold font-display">
              ربط نماذج Google Forms
            </h2>
            <p className="mt-1.5 text-sm text-slate-300 leading-relaxed max-w-2xl">
              أنت مسجّل الدخول حالياً وتستطيع استخدام التشخيص بالذكاء الاصطناعي وOBD-II مباشرة. ولحماية حسابك، لا يُخزّن رمز الوصول الخاص بـ Google Forms بعد تحديث الصفحة — اضغط أدناه لربط النماذج مجدداً بضغطة واحدة.
            </p>
          </div>
        </div>

        {reconnectNotice && (
          <div className="rounded-xl border border-amber-300/35 bg-amber-950/60 px-4 py-3 text-xs sm:text-sm text-amber-100 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
            <span>{reconnectNotice}</span>
          </div>
        )}

        <button
          type="button"
          onClick={onReconnect}
          disabled={isReconnecting}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--ef-accent)] px-5 py-2.5 text-sm font-bold text-[var(--ef-accent-on)] hover:bg-[var(--ef-accent-hover)] transition-colors disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${isReconnecting ? 'animate-spin' : ''}`} />
          <span>{isReconnecting ? 'جاري فتح نافذة Google...' : 'ربط Google Forms والمتابعة'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Create Form Card */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              إنشاء نموذج استقبال أعطال جديد على Google Forms
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              يتم إنشاء نموذج جاهز بأسئلة فحص السيارات (الموديل، المسافة، كود OBD-II، وصف الأعراض، ودرجة الخطورة).
            </p>
          </div>
          <button
            type="button"
            onClick={loadForms}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap self-start cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>تحديث القائمة</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              عنوان النموذج
            </label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 dark:focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              وصف قصير للعملاء أو الفنيين
            </label>
            <input
              type="text"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 dark:focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              disabled={!newTitle.trim() || isCreating}
              onClick={() => setShowCreateConfirm(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-amber-500 px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>إنشاء نموذج</span>
            </button>
          </div>
        </div>
      </section>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 flex items-center justify-between gap-4 text-sm text-red-800 dark:text-red-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadForms}
            className="text-xs font-semibold underline hover:no-underline whitespace-nowrap cursor-pointer"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {/* Forms List + Live Responses */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              نماذجك في Google Drive
            </h3>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {forms.length}
            </span>
          </div>

          {isLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : forms.length === 0 ? (
            <div className="p-8 text-center">
              <FileSpreadsheet className="h-8 w-8 mx-auto text-slate-400 mb-3" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                لا توجد نماذج Google مرتبطة بالتطبيق بعد
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                اضغط "إنشاء نموذج" بالأعلى لإنشاء أول استمارة لاستقبال أعطال السيارات.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {forms.map((form) => {
                const active = selectedFormId === form.id;
                return (
                  <li
                    key={form.id}
                    className={`p-4 flex items-center justify-between gap-3 transition-colors ${
                      active ? 'bg-slate-100/80 dark:bg-slate-800/70' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => loadResponses(form.id)}
                      className="min-w-0 flex-1 text-start cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {form.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {form.modifiedTime
                          ? `آخر تعديل: ${new Date(form.modifiedTime).toLocaleDateString('ar')}`
                          : 'Google Form'}
                      </p>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      {form.webViewLink && (
                        <a
                          href={form.webViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100"
                          title="فتح في Google Forms"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(form)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        title="نقل إلى سلة المهملات"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {selectedFormMeta?.title ? `ردود: ${selectedFormMeta.title}` : 'ردود النموذج'}
            </h3>
            {selectedFormMeta?.responderUri && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyResponderLink(selectedFormMeta.responderUri!)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  {copiedUri ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedUri ? 'تم النسخ' : 'نسخ رابط التعبئة'}</span>
                </button>
                <a
                  href={selectedFormMeta.responderUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 whitespace-nowrap"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>فتح الاستمارة</span>
                </a>
              </div>
            )}
          </div>

          {!selectedFormId ? (
            <div className="p-10 text-center">
              <Inbox className="h-8 w-8 mx-auto text-slate-400 mb-3" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                اختر نموذجاً من القائمة لعرض الردود الواردة وتشخيصها بالذكاء الاصطناعي.
              </p>
            </div>
          ) : loadingResponses ? (
            <div className="p-5 space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-24 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : responses.length === 0 ? (
            <div className="p-10 text-center">
              <Inbox className="h-8 w-8 mx-auto text-slate-400 mb-3" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                لا توجد ردود مرسلة لهذا النموذج حتى الآن
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                شارك رابط التعبئة مع العملاء أو الفنيين لتظهر البلاغات هنا مباشرة.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {responses.map((entry) => (
                <article key={entry.responseId} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      {entry.createTime ? new Date(entry.createTime).toLocaleString('ar') : 'رد مسجل'}
                      {entry.respondentEmail ? ` · ${entry.respondentEmail}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDiagnoseText(buildDiagnosticPrompt(entry))}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>تشخيص بالذكاء الاصطناعي</span>
                    </button>
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Object.entries(entry.answers || {}).map(([qId, ans]) => {
                      const val = (ans?.textAnswers?.answers || [])
                        .map((a) => a.value || '')
                        .filter(Boolean)
                        .join('، ');
                      if (!val) return null;
                      return (
                        <div key={qId} className="space-y-0.5">
                          <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {questionTitles[qId] || qId}
                          </dt>
                          <dd className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
                            {val}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Mandatory Confirmation Modals */}
      <ConfirmModal
        open={showCreateConfirm}
        title="تأكيد إنشاء نموذج Google Forms"
        description={`سيتم إنشاء نموذج جديد في حسابك على Google Drive باسم "${newTitle.trim()}" مع 5 أسئلة جاهزة لاستقبال وتشخيص أعطال السيارات. هل تريد المتابعة؟`}
        confirmLabel="نعم، إنشاء النموذج"
        busy={isCreating}
        onConfirm={handleConfirmCreate}
        onCancel={() => setShowCreateConfirm(false)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="نقل النموذج إلى سلة المهملات؟"
        description={`سيتم نقل النموذج "${deleteTarget?.name || ''}" إلى سلة مهملات Google Drive. يمكنك استعادته لاحقاً من سلة المهملات قبل الحذف النهائي.`}
        confirmLabel="نقل إلى السلة"
        destructive
        busy={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
