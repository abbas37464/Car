import React from 'react';
import { ShieldCheck, Trash2, AlertTriangle, Lock, FileText } from 'lucide-react';

interface PrivacyPolicyProps {
  onRequestDeleteAccount?: () => void;
  showAccountControls?: boolean;
}

export const PrivacyPolicy: React.FC<PrivacyPolicyProps> = ({
  onRequestDeleteAccount,
  showAccountControls = false,
}) => {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-white/15 bg-slate-950/76 backdrop-blur-xl p-6 sm:p-8 text-white space-y-6">
        <div className="flex items-start gap-3 pb-5 border-b border-white/10">
          <ShieldCheck className="h-6 w-6 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-2xl font-bold font-display text-white">
              سياسة الخصوصية — Easy fault
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              آخر تحديث: ديسمبر 2026 · متوافقة مع متطلبات شفافية متجر Google Play
            </p>
          </div>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-slate-200">
          <div className="space-y-2">
            <h3 className="text-base font-bold font-display text-white flex items-center gap-2">
              <FileText className="h-4 w-4 text-amber-400 shrink-0" />
              <span>1. البيانات التي نستخدمها ولماذا</span>
            </h3>
            <ul className="list-disc list-inside space-y-1.5 text-slate-300">
              <li><strong>معلومات الحساب:</strong> نستخدم تسجيل الدخول عبر Google (الاسم والبريد الإلكتروني والمعرّف الفريد) للتحقق من هوية المستخدم وحماية الخدمات من الاستخدام غير المصرح به.</li>
              <li><strong>الصور والتسجيلات الصوتية ونوع السيارة:</strong> تُرسل فقط عند طلبك لتحليل العطل عبر نماذج الذكاء الاصطناعي في الخادم، ولا نحتفظ بها في قاعدة بيانات دائمة.</li>
              <li><strong>نماذج Google Forms وGoogle Drive:</strong> لا يصل التطبيق إلا إلى النماذج التي تنشئها أو تربطها عبر التطبيق وبإذنك الصريح فقط.</li>
              <li><strong>بلاغات الردود:</strong> عند الضغط على زر «إبلاغ» على أي رد، نحتفظ بملخص البلاغ وسببه ومعرّف حسابك لمراجعة جودة التشخيص وتحسين الأمان.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold font-display text-white flex items-center gap-2">
              <Lock className="h-4 w-4 text-amber-400 shrink-0" />
              <span>2. الحماية والأمان</span>
            </h3>
            <ul className="list-disc list-inside space-y-1.5 text-slate-300">
              <li>تُحفظ جميع مفاتيح الذكاء الاصطناعي (API Keys) على الخادم فقط ولا تُرسل أبداً إلى المتصفح أو جهاز المستخدم.</li>
              <li>تُحفظ رموز الوصول الخاصة بـ Google في الذاكرة المؤقتة للجلسة فقط، ولا تُخزّن في التخزين الدائم للمتصفح.</li>
              <li>تتحقق جميع نقاط الاتصال في الخادم من هوية المستخدم المسجّل وتطبّق حدوداً زمنية للطلبات لمنع إساءة الاستخدام.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold font-display text-white flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              <span>3. إخلاء المسؤولية (التشخيص تقديري)</span>
            </h3>
            <p className="text-slate-300">
              جميع نتائج التشخيص والمقترحات الصادرة عن الذكاء الاصطناعي في تطبيق <strong>Easy fault</strong> هي معلومات تقديرية ومساعدة فقط، ولا تُعد بديلاً عن الفحص الفني المباشر بواسطة فني مؤهل أو ورشة معتمدة. لا تقُد السيارة عند وجود تحذيرات سلامة حرجة مثل ارتفاع الحرارة أو عطل الفرامل.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold font-display text-white flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-red-400 shrink-0" />
              <span>4. حقوقك وحذف الحساب والبيانات</span>
            </h3>
            <p className="text-slate-300">
              يمكنك في أي وقت حذف حسابك وجميع البيانات المرتبطة به داخل التطبيق (بلاغات الردود المسجلة في الخادم والتفضيلات المحلية وحساب الدخول). يمكنك أيضاً إلغاء صلاحية التطبيق في حساب Google من إعدادات الأمان في حسابك.
            </p>
          </div>
        </div>

        {showAccountControls && onRequestDeleteAccount && (
          <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-white">حذف الحساب وجميع البيانات</h4>
              <p className="text-xs text-slate-400 mt-1">
                يحذف جميع بلاغاتك من الخادم والبيانات المحلية وحساب الدخول بشكل دائم.
              </p>
            </div>
            <button
              type="button"
              onClick={onRequestDeleteAccount}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors whitespace-nowrap cursor-pointer shrink-0"
            >
              <Trash2 className="h-4 w-4" />
              <span>حذف الحساب وبياناته</span>
            </button>
          </div>
        )}
        <p className="pt-4 border-t border-white/10 text-center text-xs text-slate-400">
          © 2026 Easy fault — جميع الحقوق محفوظة لـ عباس فيصل رياح
        </p>
      </section>
    </div>
  );
};
