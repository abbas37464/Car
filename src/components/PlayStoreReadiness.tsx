import React, { useEffect, useState } from 'react';
import { HardDrive, PackageCheck, Smartphone, CheckCircle2, Info } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { OBD_DATABASE } from '../lib/obdData';

interface StorageInfo {
  usageMB: number;
  quotaMB: number;
}

const MODEL_MATRIX = [
  {
    name: 'Gemini Helium',
    tier: 'مجاني',
    free: true,
    useCase: 'التشخيص العام والبحث المباشر في Google Search',
    offline: 'يحتاج اتصال إنترنت',
  },
  {
    name: 'Gemini 3.5 Flash Lite',
    tier: 'مجاني',
    free: true,
    useCase: 'الفحص السريع وتفسير أكواد OBD-II الفوري',
    offline: 'يحتاج اتصال إنترنت',
  },
  {
    name: 'Gemini 4 Neon',
    tier: 'مدفوع',
    free: false,
    useCase: 'التشخيص التفاعلي المتعدد الأنظمة',
    offline: 'يتطلب مفتاح API مدفوع',
  },
  {
    name: 'Gemini 4 Carbon',
    tier: 'مدفوع',
    free: false,
    useCase: 'تحليل عميق لجذور الأعطال المعقدة والمتقطعة',
    offline: 'يتطلب مفتاح API مدفوع',
  },
  {
    name: 'Gemini Omni 1.2 Flash',
    tier: 'مدفوع',
    free: false,
    useCase: 'توليد فيديو توضيحي للعطل (16:9 / 9:16)',
    offline: 'يتطلب مفتاح API مدفوع',
  },
  {
    name: 'دليل OBD-II المدمج',
    tier: 'مجاني محلي',
    free: true,
    useCase: `بحث وفحص ${OBD_DATABASE.length} كود أعطال أساسي مع الأسباب والخطوات`,
    offline: 'يعمل 100% دون إنترنت',
  },
];

export const PlayStoreReadiness: React.FC = () => {
  const [storage, setStorage] = useState<StorageInfo | null>(null);

  useEffect(() => {
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          setStorage({
            usageMB: Number(((est.usage || 0) / (1024 * 1024)).toFixed(2)),
            quotaMB: Number(((est.quota || 0) / (1024 * 1024)).toFixed(0)),
          });
        })
        .catch(() => setStorage(null));
    }
  }, []);

  return (
    <div className="space-y-6">
      {/* Important Truthful Clarification about 100MB Google Play Goal */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              توضيح مهم حول شرط حجم التطبيق (100 ميجابايت) للنشر في Google Play
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              متجر <strong>Google Play</strong> لا يشترط أن يصل حجم التطبيق إلى 100 ميجابايت أو أكثر؛ بل يفضّل التطبيقات الأخف حجماً لأنها أسرع في التحميل والتثبيت، ويضع فقط <em>حداً أقصى</em> للحجم الأساسي. إذا كنت ترغب مستقبلاً في أن يصل حجم حزمة أندرويد (AAB) إلى 100 ميجابايت أو أكثر بقيمة حقيقية للمستخدمين، يمكنك إرفاق ملفات محلية فعلية مثل:
            </p>
            <ul className="text-sm text-slate-600 dark:text-slate-300 list-disc list-inside space-y-1.5 leading-relaxed">
              <li>نماذج ذكاء اصطناعي تعمل محلياً على الهاتف (TensorFlow Lite أو MediaPipe / Gemma) لتشخيص أصوات المحرك وصور الطبلون دون إنترنت.</li>
              <li>أدلة صيانة PDF عالية الدقة ومخططات الأسلاك الكهربائية لأشهر موديلات السيارات.</li>
              <li>حزم Play Asset Delivery تتجاوز 100 ميجابايت لتحميل قواعد البيانات الموسّعة عند الطلب.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Live Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold text-sm">
            <Smartphone className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>جاهزية التثبيت (PWA / TWA)</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            تم إعداد ملف manifest وأيقونات 192px و512px وmaskable وService Worker للتحويل المباشر إلى حزمة Google Play عبر أداة Bubblewrap.
          </p>
          <PWAInstallButton compact />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold text-sm">
            <HardDrive className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>استهلاك التخزين المحلي الفعلي</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {storage ? `${storage.usageMB} MB` : 'غير متاح'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {storage ? `السعة المسموحة في المتصفح: ${storage.quotaMB} MB` : 'يعمل التخزين المؤقت عبر Service Worker.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold text-sm">
            <PackageCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>قاعدة بيانات دون إنترنت</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {OBD_DATABASE.length} كود
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            تشمل المحرك (P)، الشاصيه (C)، الهيكل (B)، والشبكات (U).
          </p>
        </div>
      </div>

      {/* Models Comparison Matrix */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            مقارنة نماذج التشخيص المتاحة في Easy fault
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-3 px-5 font-semibold text-start">النموذج</th>
                <th className="py-3 px-5 font-semibold text-start">الفئة</th>
                <th className="py-3 px-5 font-semibold text-start">الاستخدام الأساسي</th>
                <th className="py-3 px-5 font-semibold text-start">حالة التشغيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {MODEL_MATRIX.map((row) => (
                <tr key={row.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <td className="py-3.5 px-5 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {row.name}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <span className={row.free ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-amber-700 dark:text-amber-400 font-medium'}>
                      {row.tier}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-slate-600 dark:text-slate-300">{row.useCase}</td>
                  <td className="py-3.5 px-5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {row.offline}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Play Store Packaging Steps */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-4">
          خطوات تحويل Easy fault للنشر على متجر Google Play
        </h3>
        <ol className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-1 shrink-0" />
            <span><strong>1. النشر عبر HTTPS:</strong> انشر التطبيق على نطاق عام يدعم شهادة SSL صالحة.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-1 shrink-0" />
            <span><strong>2. توليد حزمة أندرويد (AAB):</strong> استخدم أداة Bubblewrap الرسمية (<code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">npx @bubblewrap/cli init --manifest=&lt;URL&gt;/manifest.webmanifest</code>) لبناء ملف Android App Bundle جاهز للرفع.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-1 shrink-0" />
            <span><strong>3. ربط الدفع للمشتركين:</strong> فعّل Google Play Billing للوصول إلى النماذج المدفوعة (Gemini 4 Carbon / Neon والفيديو) عبر الخادم بعد التحقق من الاشتراك.</span>
          </li>
        </ol>
      </section>
    </div>
  );
};
