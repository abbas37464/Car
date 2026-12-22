import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Search,
  Trash2,
  ExternalLink,
  AlertCircle,
  Lock,
  Loader2,
  RotateCcw,
  Mic,
  Square,
  Upload,
  Image as ImageIcon,
  X,
  Car,
  Wrench,
  Zap,
  BatteryCharging,
  Calculator,
  Flag,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { authFetch } from '../lib/auth';

export interface ChatSource {
  url: string;
  title?: string;
}

export interface MediaAttachment {
  id: string;
  kind: 'image' | 'audio';
  mimeType: string;
  data: string;
  dataUrl: string;
  name: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  vehicleInfo?: string;
  attachments?: MediaAttachment[];
  model?: string;
  sources?: ChatSource[];
  usedSearch?: boolean;
  timestamp: string;
}

interface ModelOption {
  id: string;
  name: string;
  tier: 'free' | 'paid';
  shortRole: string;
  supportsSearch: boolean;
}

const MODELS: ModelOption[] = [
  {
    id: 'gemini-helium',
    name: 'Gemini Helium',
    tier: 'free',
    shortRole: 'مجاني · بحث Google + صور وصوت',
    supportsSearch: true,
  },
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Flash Lite',
    tier: 'free',
    shortRole: 'مجاني · فحص سريع وفوري',
    supportsSearch: false,
  },
  {
    id: 'gemini-4-neon',
    name: 'Gemini 4 Neon',
    tier: 'paid',
    shortRole: 'مدفوع · تحليل متعدد الأنظمة',
    supportsSearch: true,
  },
  {
    id: 'gemini-4-carbon',
    name: 'Gemini 4 Carbon',
    tier: 'paid',
    shortRole: 'مدفوع · تحليل عميق للأعطال',
    supportsSearch: true,
  },
];

const PERSONAS = [
  { id: 'general', label: 'مهندس ميكانيكا', icon: Wrench },
  { id: 'electrical', label: 'كهرباء وOBD-II', icon: Zap },
  { id: 'hybrid', label: 'هجين وكهرباء', icon: BatteryCharging },
  { id: 'cost', label: 'تكلفة وقطع', icon: Calculator },
];

const QUICK_PROMPTS = [
  'اهتزاز عند التوقف + كود P0300',
  'ارتفاع الحرارة في الزحمة فقط',
  'صوت صفير عند الفرامل صباحاً',
];

const REPORT_REASONS = [
  'معلومات فنية غير دقيقة',
  'نصيحة قد تكون غير آمنة',
  'محتوى غير مناسب',
  'مشكلة في اللغة أو التنسيق',
  'أخرى',
];

function isSafeExternalUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

const MAX_FILE_BYTES = 8 * 1024 * 1024;

function fileToAttachment(file: File, kind: 'image' | 'audio'): Promise<MediaAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      const data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
      const rawMime = file.type || (kind === 'image' ? 'image/jpeg' : 'audio/webm');
      resolve({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        kind,
        mimeType: rawMime.split(';')[0].trim().toLowerCase(),
        data,
        dataUrl,
        name: file.name || (kind === 'image' ? 'صورة العطل' : 'تسجيل صوتي'),
      });
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الملف المحدد.'));
    reader.readAsDataURL(file);
  });
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

interface ChatWorkspaceProps {
  prefillPrompt: string | null;
  onPrefillConsumed: () => void;
  onOpenBilling?: () => void;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  prefillPrompt,
  onPrefillConsumed,
  onOpenBilling,
}) => {
  const [selectedModel, setSelectedModel] = useState<string>('gemini-helium');
  const [persona, setPersona] = useState<string>('general');
  const [useSearch, setUseSearch] = useState<boolean>(true);
  const [vehicleInfo, setVehicleInfo] = useState<string>('');
  const [input, setInput] = useState<string>('');
  const [pendingImages, setPendingImages] = useState<MediaAttachment[]>([]);
  const [pendingAudio, setPendingAudio] = useState<MediaAttachment | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<{ text: string; isPaidError?: boolean } | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Report modal state
  const [reportTarget, setReportTarget] = useState<ChatMessage | null>(null);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState<string>('');
  const [isSendingReport, setIsSendingReport] = useState<boolean>(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});

  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const currentModel = MODELS.find((m) => m.id === selectedModel) || MODELS[0];

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      onPrefillConsumed();
    }
  }, [prefillPrompt, onPrefillConsumed]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setMediaNotice(null);
    const added: MediaAttachment[] = [];
    for (const file of files.slice(0, Math.max(0, 3 - pendingImages.length))) {
      if (file.size > MAX_FILE_BYTES) {
        setMediaNotice('حجم الصورة أكبر من 8 ميجابايت.');
        continue;
      }
      try {
        added.push(await fileToAttachment(file, 'image'));
      } catch {
        setMediaNotice('تعذر قراءة الصورة.');
      }
    }
    if (added.length > 0) {
      setPendingImages((prev) => [...prev, ...added].slice(0, 3));
    }
  };

  const handleAudioPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setMediaNotice(null);
    if (file.size > MAX_FILE_BYTES) {
      setMediaNotice('حجم الملف الصوتي أكبر من 8 ميجابايت.');
      return;
    }
    try {
      const att = await fileToAttachment(file, 'audio');
      setPendingAudio(att);
    } catch {
      setMediaNotice('تعذر قراءة الملف الصوتي.');
    }
  };

  const startRecording = async () => {
    setMediaNotice(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMediaNotice('متصفحك لا يدعم التسجيل المباشر. ارفع ملفاً صوتياً بدلاً من ذلك.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const mimeRaw = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeRaw });
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        if (blob.size === 0) return;
        if (blob.size > MAX_FILE_BYTES) {
          setMediaNotice('التسجيل الصوتي أطول من الحد المسموح (8 ميجابايت).');
          return;
        }

        const file = new File([blob], `تسجيل-صوت-${Date.now()}.webm`, { type: mimeRaw });
        try {
          const att = await fileToAttachment(file, 'audio');
          setPendingAudio(att);
        } catch {
          setMediaNotice('تعذر حفظ التسجيل.');
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setMediaNotice('تعذر الوصول للميكروفون. اسمح بالصلاحية أو ارفع ملفاً صوتياً.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const sendMessage = async (textToSend?: string) => {
    if (isRecording) {
      stopRecording();
      return;
    }

    const content = (textToSend ?? input).trim();
    const attachmentsToSend: MediaAttachment[] = textToSend
      ? []
      : [...pendingImages, ...(pendingAudio ? [pendingAudio] : [])];

    if ((!content && attachmentsToSend.length === 0) || isLoading) return;

    setErrorMsg(null);
    setMediaNotice(null);

    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      text: content,
      vehicleInfo: vehicleInfo.trim() || undefined,
      attachments: attachmentsToSend.length > 0 ? attachmentsToSend : undefined,
      timestamp: new Date().toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    if (!textToSend) {
      setPendingImages([]);
      setPendingAudio(null);
    }
    setIsLoading(true);

    try {
      const payloadMessages = nextHistory.map((m, idx) => {
        const isLast = idx === nextHistory.length - 1;
        return {
          role: m.role,
          text:
            m.text ||
            (m.attachments && m.attachments.length > 0 && !isLast
              ? '[تم إرفاق صورة أو تسجيل صوتي في رسالة سابقة]'
              : ''),
          attachments:
            isLast && m.attachments
              ? m.attachments.map((a) => ({
                  kind: a.kind,
                  mimeType: a.mimeType,
                  data: a.data,
                  name: a.name,
                }))
              : undefined,
        };
      });

      const res = await authFetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          persona,
          vehicleInfo: vehicleInfo.trim(),
          useSearch: currentModel.supportsSearch ? useSearch : false,
          messages: payloadMessages,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg({
          text: data?.error || 'تعذر إكمال التشخيص حالياً.',
          isPaidError: data?.code === 'PAID_KEY_REQUIRED',
        });
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `${Date.now()}-a`,
        role: 'assistant',
        text: data.text,
        model: data.model,
        sources: Array.isArray(data.sources) ? data.sources : [],
        usedSearch: Boolean(data.usedSearch),
        timestamp: new Date().toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setErrorMsg({
        text: 'تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت وحاول مجدداً.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
    setPendingImages([]);
    setPendingAudio(null);
    setErrorMsg(null);
    setMediaNotice(null);
    setReportedIds({});
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || isSendingReport) return;

    setIsSendingReport(true);
    setReportError(null);
    try {
      const res = await authFetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: reportReason,
          details: reportDetails.trim(),
          model: reportTarget.model || selectedModel,
          messageText: reportTarget.text,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReportError(data?.error || 'تعذر إرسال البلاغ حالياً.');
        return;
      }
      setReportedIds((prev) => ({ ...prev, [reportTarget.id]: true }));
      setReportTarget(null);
      setReportDetails('');
      setReportReason(REPORT_REASONS[0]);
    } catch {
      setReportError('تعذر الاتصال بالخادم لإرسال البلاغ.');
    } finally {
      setIsSendingReport(false);
    }
  };

  const canSend =
    !isLoading &&
    !isRecording &&
    (Boolean(input.trim()) || pendingImages.length > 0 || Boolean(pendingAudio));

  // Shared translucent glass surface for clean contrast over the black Mercedes workshop photo
  const glassCard =
    'rounded-2xl border border-white/15 bg-slate-950/72 backdrop-blur-xl text-white shadow-xl';

  return (
    <div className="space-y-6">
      {/* 3 Airy Separated Panels (RTL Order: Right = Tools/Engineer, Next Right = Audio, Left = Image + Car Model) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* 1. RIGHT BOX: Tools & Specialist Engineer */}
        <section className="lg:col-span-4 flex flex-col">
          <div className={`${glassCard} p-5 flex-1 flex flex-col justify-between gap-4`}>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white font-display">الأدوات والمهندس المختص</h2>
                <Wrench className="h-4 w-4 shrink-0" style={{ color: 'var(--ef-accent-icon)' }} />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {PERSONAS.map((p) => {
                  const Icon = p.icon;
                  const active = persona === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPersona(p.id)}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer border text-start ${
                        active
                          ? 'border-transparent bg-[var(--ef-accent)] text-[var(--ef-accent-on)]'
                          : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/12'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="model-select" className="text-[11px] text-slate-300 shrink-0">
                  النموذج
                </label>
                <select
                  id="model-select"
                  value={selectedModel}
                  onChange={(e) => {
                    setSelectedModel(e.target.value);
                    setErrorMsg(null);
                  }}
                  className="flex-1 min-w-0 rounded-lg border border-white/15 bg-slate-900/90 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                >
                  {MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.tier === 'free' ? 'مجاني' : 'مدفوع'})
                    </option>
                  ))}
                </select>
              </div>

              {currentModel.supportsSearch && (
                <button
                  type="button"
                  onClick={() => setUseSearch((v) => !v)}
                  className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                    useSearch
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Search className="h-3.5 w-3.5" />
                    <span>بحث Google المباشر</span>
                  </span>
                  <span className="text-[11px] font-semibold">{useSearch ? 'مفعّل' : 'متوقف'}</span>
                </button>
              )}
            </div>
          </div>
          <p className="mt-2.5 text-center text-sm font-bold font-display text-slate-900 dark:text-white">
            المساعد والأدوات
          </p>
        </section>

        {/* 2. CENTER-RIGHT BOX (Next to Tools with clear gap): Audio Diagnosis */}
        <section className="lg:col-span-4 flex flex-col">
          <div className={`${glassCard} p-5 flex-1 flex flex-col justify-between gap-4`}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white font-display">تسجيل صوت المحرك أو العطل</h2>
              <Mic className="h-4 w-4 shrink-0" style={{ color: 'var(--ef-accent-icon)' }} />
            </div>

            {pendingAudio ? (
              <div className="rounded-xl border border-white/15 bg-white/10 p-3 flex items-center gap-2">
                <audio src={pendingAudio.dataUrl} controls className="h-9 flex-1 min-w-0" />
                <button
                  type="button"
                  onClick={() => setPendingAudio(null)}
                  className="p-1.5 rounded-lg text-slate-300 hover:bg-red-500/20 hover:text-red-300 cursor-pointer shrink-0"
                  aria-label="حذف التسجيل الصوتي"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-slate-300">
                {isRecording
                  ? `جاري التسجيل... ${formatDuration(recordingSeconds)} — قرّب الهاتف من مصدر الصوت ثم اضغط إيقاف.`
                  : 'سجّل صوت الطقطقة أو الصفير أو ارفع ملفاً صوتياً جاهزاً لتحليله فوراً.'}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--ef-accent)] px-3.5 py-2.5 text-xs font-bold text-[var(--ef-accent-on)] hover:bg-[var(--ef-accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Mic className="h-4 w-4 shrink-0" />
                  <span>تسجيل الصوت</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-red-500 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Square className="h-3.5 w-3.5 fill-current shrink-0" />
                  <span className="tabular-nums">إيقاف ({formatDuration(recordingSeconds)})</span>
                </button>
              )}

              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                onChange={handleAudioPick}
                className="hidden"
              />
              <button
                type="button"
                disabled={isRecording}
                onClick={() => audioInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-white/18 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5 shrink-0" />
                <span>رفع ملف</span>
              </button>
            </div>
          </div>
          <p className="mt-2.5 text-center text-sm font-bold font-display text-slate-900 dark:text-white">
            تشخيص العطل بالصوت
          </p>
        </section>

        {/* 3. LEFT BOX: Image Diagnosis + Car Make & Model + Quick Fault Picks */}
        <section className="lg:col-span-4 flex flex-col">
          <div className={`${glassCard} p-5 flex-1 flex flex-col justify-between gap-4`}>
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="vehicle-info-input"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 mb-1.5"
                >
                  <Car className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--ef-accent-icon)' }} />
                  <span>نوع وموديل السيارة</span>
                </label>
                <input
                  id="vehicle-info-input"
                  type="text"
                  value={vehicleInfo}
                  onChange={(e) => setVehicleInfo(e.target.value)}
                  placeholder="مثال: مرسيدس E300 2022"
                  className="w-full rounded-xl border border-white/15 bg-slate-900/85 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImagePick}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={pendingImages.length >= 3}
                  onClick={() => imageInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 border border-white/20 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/25 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <ImageIcon className="h-4 w-4 shrink-0" style={{ color: 'var(--ef-accent-icon)' }} />
                  <span>إضافة صورة ({pendingImages.length}/3)</span>
                </button>
              </div>

              {pendingImages.length > 0 ? (
                <div className="flex items-center gap-2">
                  {pendingImages.map((img) => (
                    <div
                      key={img.id}
                      className="relative h-14 w-16 overflow-hidden rounded-lg border border-white/20 bg-slate-900"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxUrl(img.dataUrl)}
                        className="h-full w-full block cursor-zoom-in"
                      >
                        <img src={img.dataUrl} alt={img.name} className="h-full w-full object-cover" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingImages((prev) => prev.filter((item) => item.id !== img.id))}
                        className="absolute top-0.5 end-0.5 rounded-full bg-slate-950/80 p-0.5 text-white hover:bg-red-600 cursor-pointer"
                        aria-label="إزالة الصورة"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      onClick={() => sendMessage(qp)}
                      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 hover:border-amber-400/60 hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      {qp}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <p className="mt-2.5 text-center text-sm font-bold font-display text-slate-900 dark:text-white">
            تشخيص العطل بالصورة
          </p>
        </section>
      </div>

      {mediaNotice && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-950/80 backdrop-blur-md px-4 py-2.5 text-xs text-amber-100 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{mediaNotice}</span>
        </div>
      )}

      {currentModel.tier === 'paid' && (
        <div className="rounded-xl border border-amber-400/40 bg-slate-950/80 backdrop-blur-md px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-200">
          <span className="inline-flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>
              <strong>{currentModel.name}</strong> من الفئة المدفوعة ويتطلب مفتاح API مدفوعاً. للتشخيص المجاني الفوري اختر Gemini Helium.
            </span>
          </span>
          <div className="flex items-center gap-3 shrink-0">
            {onOpenBilling && (
              <button
                type="button"
                onClick={onOpenBilling}
                className="rounded-lg bg-[var(--ef-accent)] px-3 py-1.5 font-bold text-[var(--ef-accent-on)] hover:bg-[var(--ef-accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
              >
                اشترك لتفعيل النموذج
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedModel('gemini-helium')}
              className="shrink-0 font-semibold text-amber-300 underline hover:no-underline cursor-pointer whitespace-nowrap"
            >
              التبديل للمجاني
            </button>
          </div>
        </div>
      )}

      {/* Sleek Minimal Chat Thread & Composer */}
      <div className={`${glassCard} flex flex-col min-h-[360px] max-h-[56vh] overflow-hidden`}>
        <div className="border-b border-white/10 px-5 py-3 flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-slate-300">
            نتائج التشخيص والمحادثة · {currentModel.name}
          </span>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>جديد</span>
            </button>
          )}
        </div>

        {/* Estimated Diagnosis Disclaimer Banner */}
        <div className="border-b border-amber-400/20 bg-amber-500/10 px-5 py-2 flex items-center gap-2 text-[11px] text-amber-200">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>تنبيه: هذا التشخيص تقديري ومساعد فقط ولا يُغني عن الفحص الفني المباشر لدى فني أو ورشة معتمدة.</span>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-base font-bold font-display text-white">
                جاهز لتشخيص عطل سيارتك
              </p>
              <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                اختر المهندس من اليمين، سجّل الصوت أو أضف صورة العطل، ثم اكتب ملاحظتك واضغط تشخيص.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-start' : 'items-stretch'}`}
              >
                <div
                  className={`max-w-3xl rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-amber-500/95 text-slate-950 font-medium'
                      : 'border border-white/12 bg-white/8 text-slate-100'
                  }`}
                >
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] opacity-80 tabular-nums">
                    <span className="font-semibold">
                      {msg.role === 'user' ? 'أنت' : msg.model || 'المشخّص الذكي'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{msg.timestamp}</span>
                    {msg.vehicleInfo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{msg.vehicleInfo}</span>
                      </>
                    )}
                    {msg.usedSearch && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>بحث Google</span>
                      </>
                    )}
                  </div>

                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-3 space-y-2">
                      {msg.attachments.some((a) => a.kind === 'image') && (
                        <div className="flex flex-wrap gap-2">
                          {msg.attachments
                            .filter((a) => a.kind === 'image')
                            .map((img) => (
                              <button
                                key={img.id}
                                type="button"
                                onClick={() => setLightboxUrl(img.dataUrl)}
                                className="overflow-hidden rounded-lg border border-black/20 bg-slate-950 cursor-zoom-in"
                              >
                                <img
                                  src={img.dataUrl}
                                  alt={img.name}
                                  className="max-h-44 w-auto object-cover"
                                />
                              </button>
                            ))}
                        </div>
                      )}
                      {msg.attachments
                        .filter((a) => a.kind === 'audio')
                        .map((aud) => (
                          <div key={aud.id} className="rounded-lg bg-slate-950/20 p-1.5">
                            <audio src={aud.dataUrl} controls className="h-9 w-full max-w-sm" />
                          </div>
                        ))}
                    </div>
                  )}

                  {msg.text && <div>{msg.text}</div>}

                  {msg.sources && msg.sources.filter((s) => isSafeExternalUrl(s.url)).length > 0 && (
                    <div className="mt-3 pt-3 border-t border-white/15">
                      <p className="text-xs font-semibold text-amber-300 mb-1.5">المصادر:</p>
                      <ul className="space-y-1">
                        {msg.sources
                          .filter((s) => isSafeExternalUrl(s.url))
                          .map((src) => (
                            <li key={src.url}>
                              <a
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs text-amber-300 hover:underline break-all"
                              >
                                <ExternalLink className="h-3 w-3 shrink-0" />
                                <span>{src.title || src.url}</span>
                              </a>
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}

                  {msg.role === 'assistant' && (
                    <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-400">
                        تشخيص تقديري — يُنصح بالتحقق لدى فني مختص
                      </span>
                      {reportedIds[msg.id] ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                          <Check className="h-3.5 w-3.5" />
                          <span>تم إرسال البلاغ</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setReportTarget(msg);
                            setReportError(null);
                            setReportReason(REPORT_REASONS[0]);
                            setReportDetails('');
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1 text-slate-300 hover:bg-red-500/15 hover:border-red-400/40 hover:text-red-200 transition-colors cursor-pointer"
                        >
                          <Flag className="h-3 w-3" />
                          <span>إبلاغ</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {isLoading && (
            <div className="flex items-center gap-2 text-sm text-amber-300">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>جاري التحليل عبر {currentModel.name}...</span>
            </div>
          )}

          {errorMsg && (
            <div className="max-w-3xl rounded-xl border border-red-400/40 bg-red-950/70 p-4 text-sm text-red-100">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <div className="space-y-2">
                  <p className="leading-relaxed">{errorMsg.text}</p>
                  {errorMsg.isPaidError && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedModel('gemini-helium');
                        setErrorMsg(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>التبديل إلى Gemini Helium المجاني</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Clean Single-Row Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="border-t border-white/10 p-3.5 bg-slate-950/50"
        >
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب وصف العطل هنا أو اضغط تشخيص مباشرة لتحليل الصوت/الصورة..."
              className="flex-1 rounded-xl border border-white/15 bg-white/8 px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!canSend}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>تشخيص</span>
            </button>
          </div>
        </form>
      </div>

      {/* Report AI Response Modal */}
      {reportTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!isSendingReport) setReportTarget(null);
          }}
        >
          <form
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-900 p-6 text-white shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Flag className="h-4 w-4 text-red-400" />
                <h3 className="text-base font-bold font-display">الإبلاغ عن هذا الرد</h3>
              </div>
              <button
                type="button"
                disabled={isSendingReport}
                onClick={() => setReportTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label htmlFor="report-reason" className="block text-xs font-semibold text-slate-300">
                سبب الإبلاغ
              </label>
              <select
                id="report-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="report-details" className="block text-xs font-semibold text-slate-300">
                ملاحظة إضافية (اختياري)
              </label>
              <textarea
                id="report-details"
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="اشرح باختصار المشكلة في هذا الرد..."
                className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            {reportError && (
              <p className="rounded-lg border border-red-400/40 bg-red-950/60 px-3 py-2 text-xs text-red-200">
                {reportError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isSendingReport}
                onClick={() => setReportTarget(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isSendingReport}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {isSendingReport ? 'جاري الإرسال...' : 'إرسال البلاغ'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Image Zoom Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 end-4 rounded-lg bg-white/15 p-2 text-white hover:bg-white/25 cursor-pointer"
            aria-label="إغلاق المعاينة"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="معاينة الصورة بالحجم الكامل"
            className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
