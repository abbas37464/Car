import React, { useState } from 'react';
import { Video, Lock, Loader2, AlertCircle, Download } from 'lucide-react';
import { authFetch } from '../lib/auth';

const VIDEO_PRESETS = [
  'مشهد هندسي توضيحي لآلية احتراق الوقود داخل أسطوانة محرك رباعي الأسطوانات مع ظهور شرارة البوجي بوضوح',
  'مقطع تعليمي نظيف يوضح كيفية فحص وتغيير فلتر الهواء وحساس MAF في حجرة محرك حديثة',
  'تصوير مقرب لمكبس الفرامل وقرص التهوية أثناء الضغط على دواسة الفرامل مع إضاءة ورشة هادئة',
];

interface VideoStudioProps {
  onOpenBilling?: () => void;
}

export const VideoStudio: React.FC<VideoStudioProps> = ({ onOpenBilling }) => {
  const [prompt, setPrompt] = useState(VIDEO_PRESETS[0]);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [duration, setDuration] = useState<'5s' | '10s'>('5s');
  const [resolution, setResolution] = useState<'360p' | '720p'>('720p');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [videoResult, setVideoResult] = useState<{ url: string; aspectRatio: string } | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const res = await authFetch('/api/video/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, aspectRatio, duration, resolution }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'تعذر توليد الفيديو عبر النموذج المدفوع.');
        return;
      }

      setVideoResult({ url: data.videoUrl, aspectRatio: data.aspectRatio });
    } catch {
      setErrorMsg('تعذر الاتصال بالخادم لتوليد الفيديو.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/90 dark:bg-amber-950/60 backdrop-blur-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Lock className="h-5 w-5 text-amber-700 dark:text-amber-400 mt-0.5 shrink-0" />
          <div className="text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
            <strong>استوديو الفيديو التوضيحي (فئة مدفوعة — Gemini Omni 1.2 Flash)</strong>
            <p className="mt-1 opacity-90">
              هذه الميزة مربوطة فعلياً بواجهة Interactions API وتتطلب اشتراكاً في الباقة الاحترافية أو باقة الورش وتفعيل مفتاح API المدفوع في الخادم.
            </p>
          </div>
        </div>
        {onOpenBilling && (
          <button
            type="button"
            onClick={onOpenBilling}
            className="shrink-0 rounded-lg bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            اشترك لتفعيل الاستوديو
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
        >
          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
              وصف الفيديو التشخيصي
            </label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="اكتب وصفاً دقيقاً لآلية العطل أو خطوة الفحص المطلوب تمثيلها..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 dark:focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">نماذج وصف جاهزة:</span>
            <div className="flex flex-col gap-2">
              {VIDEO_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPrompt(preset)}
                  className="text-start rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">أبعاد الفيديو</span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setAspectRatio('16:9')}
                  className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    aspectRatio === '16:9'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  16:9 عرضي
                </button>
                <button
                  type="button"
                  onClick={() => setAspectRatio('9:16')}
                  className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    aspectRatio === '9:16'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  9:16 طولي
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">المدة والدقة</span>
              <div className="flex items-center gap-2">
                <select
                  value={duration}
                  onChange={(e) => setDuration(e.target.value as '5s' | '10s')}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="5s">5 ثوانٍ</option>
                  <option value="10s">10 ثوانٍ</option>
                </select>
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value as '360p' | '720p')}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="720p">720p</option>
                  <option value="360p">360p</option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isGenerating || !prompt.trim()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>جاري التوليد (قد يستغرق دقيقة)...</span>
              </>
            ) : (
              <>
                <Video className="h-4 w-4" />
                <span>توليد الفيديو التوضيحي</span>
              </>
            )}
          </button>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-800 dark:text-red-200 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{errorMsg}</p>
            </div>
          )}
        </form>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">منطقة معاينة الفيديو</h3>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {aspectRatio} · {duration} · {resolution}
            </span>
          </div>

          {videoResult ? (
            <div className="space-y-4">
              <div className={`mx-auto overflow-hidden rounded-lg bg-slate-950 ${videoResult.aspectRatio === '9:16' ? 'max-w-xs aspect-[9/16]' : 'aspect-video w-full'}`}>
                <video src={videoResult.url} controls className="h-full w-full object-contain" />
              </div>
              <a
                href={videoResult.url}
                download="easy-fault-explainer.mp4"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="h-4 w-4" />
                <span>تحميل الفيديو</span>
              </a>
            </div>
          ) : (
            <div className={`mx-auto flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 p-8 text-center ${aspectRatio === '9:16' ? 'max-w-xs aspect-[9/16]' : 'aspect-video w-full'}`}>
              <Video className="h-10 w-10 text-slate-400 mb-3" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                سيظهر الفيديو المولّد هنا
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                النموذج المستخدم: gemini-omni-1.2-flash عبر Interactions API
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
