import React, { useEffect, useState } from 'react';
import { Check, Crown, ExternalLink, Loader2, ShieldCheck, Wrench, AlertCircle } from 'lucide-react';

interface BillingConfig {
  proCheckoutUrl: string | null;
  workshopCheckoutUrl: string | null;
  configured: boolean;
}

interface PlanDef {
  id: 'free' | 'pro' | 'workshop';
  name: string;
  audience: string;
  price: string;
  cadence: string;
  highlight?: boolean;
  features: string[];
}

const PLANS: PlanDef[] = [
  {
    id: 'free',
    name: 'الباقة المجانية',
    audience: 'للسائقين والفحص اليومي',
    price: '$0',
    cadence: 'مجاناً دائماً',
    features: [
      'التشخيص الذكي بنموذج Gemini Helium وFlash Lite',
      'تحليل الصور والتسجيلات الصوتية ونوع السيارة',
      'دليل أكواد OBD-II دون إنترنت',
      'الوصول إلى 6 واجهات فاخرة قابلة للاختيار',
    ],
  },
  {
    id: 'pro',
    name: 'الباقة الاحترافية',
    audience: 'لملاك السيارات والفنيين الأفراد',
    price: '$9.99',
    cadence: 'شهرياً · دفع خارجي آمن',
    highlight: true,
    features: [
      'كل مزايا الباقة المجانية',
      'تفعيل النماذج المتقدمة Gemini 4 Neon وCarbon',
      'الوصول إلى استوديو الفيديو التوضيحي Gemini Omni',
      'أولوية في سرعة التحليل وتشخيص الأعطال المتقاطعة',
    ],
  },
  {
    id: 'workshop',
    name: 'باقة الورش والمراكز',
    audience: 'للمراكز والورش المتخصصة',
    price: '$29.99',
    cadence: 'شهرياً · دفع خارجي آمن',
    features: [
      'كل مزايا الباقة الاحترافية',
      'إدارة نماذج Google Forms لاستقبال بلاغات العملاء',
      'قراءة الردود وتشخيصها مباشرة بالذكاء الاصطناعي',
      'أولوية دعم وتحديثات مستمرة لقاعدة الأعطال',
    ],
  },
];

export const BillingPanel: React.FC = () => {
  const [config, setConfig] = useState<BillingConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [unconfiguredNotice, setUnconfiguredNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/billing/config')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('failed'))))
      .then((data: BillingConfig) => {
        if (!cancelled) {
          setConfig({
            proCheckoutUrl: data?.proCheckoutUrl || null,
            workshopCheckoutUrl: data?.workshopCheckoutUrl || null,
            configured: Boolean(data?.configured),
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setConfig({ proCheckoutUrl: null, workshopCheckoutUrl: null, configured: false });
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const getCheckoutUrl = (planId: PlanDef['id']): string | null => {
    if (planId === 'pro') return config?.proCheckoutUrl || null;
    if (planId === 'workshop') return config?.workshopCheckoutUrl || null;
    return null;
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-white/15 bg-slate-950/76 backdrop-blur-xl p-6 sm:p-8 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-start gap-3">
            <Crown className="h-6 w-6 shrink-0 mt-0.5" style={{ color: 'var(--ef-accent-icon)' }} />
            <div>
              <h2 className="text-xl sm:text-2xl font-bold font-display">
                باقات الاشتراك والنماذج المدفوعة
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-300">
                اختر الباقة المناسبة لك · يتم الدفع عبر رابط خارجي آمن ومشفّر (HTTPS)
              </p>
            </div>
          </div>
          {isLoading && (
            <span className="inline-flex items-center gap-2 text-xs text-slate-300 shrink-0">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>جاري التحقق من روابط الدفع...</span>
            </span>
          )}
        </div>

        {unconfiguredNotice && (
          <div className="mt-5 rounded-xl border border-amber-300/35 bg-amber-950/60 px-4 py-3 text-xs sm:text-sm text-amber-100 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
            <span>{unconfiguredNotice}</span>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {PLANS.map((plan) => {
            const checkoutUrl = getCheckoutUrl(plan.id);
            const isFree = plan.id === 'free';

            return (
              <article
                key={plan.id}
                className={`rounded-2xl border p-5 sm:p-6 flex flex-col justify-between gap-6 transition-colors ${
                  plan.highlight
                    ? 'border-[var(--ef-accent)] bg-white/[0.08]'
                    : 'border-white/12 bg-white/[0.04]'
                }`}
              >
                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold font-display text-white">
                        {plan.name}
                      </h3>
                      {plan.id === 'workshop' && (
                        <Wrench className="h-4 w-4 text-slate-300 shrink-0" />
                      )}
                      {plan.highlight && (
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: 'var(--ef-accent-icon)' }}
                        >
                          الأكثر طلباً
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300">{plan.audience}</p>
                  </div>

                  <div className="pt-2 pb-4 border-b border-white/10">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold tabular-nums text-white font-display">
                        {plan.price}
                      </span>
                      <span className="text-xs text-slate-300">{plan.cadence}</span>
                    </div>
                  </div>

                  <ul className="space-y-2.5 text-xs sm:text-sm text-slate-200">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check
                          className="h-4 w-4 shrink-0 mt-0.5"
                          style={{ color: isFree ? '#34d399' : 'var(--ef-accent-icon)' }}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  {isFree ? (
                    <div className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-center text-xs sm:text-sm font-semibold text-slate-200">
                      مفعّلة لحسابك حالياً
                    </div>
                  ) : checkoutUrl ? (
                    <a
                      href={checkoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
                        plan.highlight
                          ? 'bg-[var(--ef-accent)] text-[var(--ef-accent-on)] hover:bg-[var(--ef-accent-hover)]'
                          : 'bg-white text-slate-950 hover:bg-slate-200'
                      }`}
                    >
                      <span>{plan.id === 'workshop' ? 'اشترك لباقة الورش' : 'اشترك الآن'}</span>
                      <ExternalLink className="h-4 w-4 shrink-0" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setUnconfiguredNotice(
                          `رابط الدفع لـ ${plan.name} غير مهيأ بعد من الإدارة. يمكن لصاحب التطبيق إضافة الرابط المعتمد (https://) في إعدادات الخادم لتفعيل هذا الزر فوراً.`
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
                    >
                      <span>{plan.id === 'workshop' ? 'اشترك لباقة الورش' : 'اشترك الآن'}</span>
                      <ExternalLink className="h-4 w-4 shrink-0 opacity-75" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 flex items-center gap-2.5 text-xs text-slate-300">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            تُدار عمليات الدفع بالكامل عبر صفحة الدفع الخارجية المعتمدة، ولا يطلب التطبيق أو يخزّن بيانات البطاقة البنكية. عند تفعيل الاشتراك يمكنك استخدام النماذج المدفوعة بمجرد ربط مفتاح API المدفوع في الخادم.
          </span>
        </div>
      </section>
    </div>
  );
};
