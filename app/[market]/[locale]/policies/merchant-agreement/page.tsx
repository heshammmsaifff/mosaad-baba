import type { Metadata } from "next";
import { localeAlternates } from "@/lib/seo";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { getDictionary } from "@/i18n/dictionaries";
import { hasEnvVars } from "@/lib/utils";
import { toLocale } from "@/i18n/config";
import { Suspense } from "react";
import { toMarket } from "@/lib/market";

export const revalidate = 2592000; // 30d fallback; content refreshes on-demand via cache tags

export async function generateMetadata({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  return {
    title: locale === "ar" ? "اتفاقية التاجر" : "Merchant Agreement",
    description:
      locale === "ar"
        ? "اتفاقية التاجر والبيع عبر منصة Mosaad Baba"
        : "Merchant selling agreement on the Mosaad Baba platform",
    alternates: localeAlternates("/policies/merchant-agreement", locale, market),
  };
}

const AGREEMENT_VERSION = "1.0";

export default async function MerchantAgreementPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const other = locale === "ar" ? "en" : "ar";

  const authSlot = !hasEnvVars ? (
    <EnvVarWarning />
  ) : (
    <Suspense>
      <AuthButton locale={locale} dict={dict.auth} />
    </Suspense>
  );

  return (
    <main className="flex min-h-screen w-full flex-col bg-brand-bg">
      <SiteNav locale={locale} other={other} authSlot={authSlot} dict={dict} />

      <div className="mx-auto w-full max-w-3xl px-5 py-10">
        <Breadcrumbs
          items={[
            { label: dict.nav.home, href: `/${locale}` },
            { label: locale === "ar" ? "سياسات المتجر" : "Store Policies", href: `/${locale}/policies` },
            { label: locale === "ar" ? "اتفاقية التاجر" : "Merchant Agreement" },
          ]}
        />

        <header className="mb-10 mt-4">
          <p className="mb-2 font-mono text-xs uppercase tracking-widest text-brand-secondary">
            v{AGREEMENT_VERSION}
          </p>
          <h1 className="font-arabic text-3xl font-bold text-brand-text sm:text-4xl">
            اتفاقية التاجر والبيع عبر منصة Mosaad Baba
          </h1>
        </header>

        <article className="prose-agreement flex flex-col gap-8 text-brand-text/90 leading-relaxed">
          {/* ── أولاً: أطراف الاتفاقية ─────────── */}
          <Section title="أولًا: أطراف الاتفاقية">
            <p>تم إبرام هذه الاتفاقية إلكترونيًا بين منصة Mosaad Baba، ويشار إليها فيما بعد بـ &ldquo;المنصة&rdquo;، وبين الشخص الطبيعي أو الاعتباري المسجل كبائع على المنصة، ويشار إليه فيما بعد بـ &ldquo;التاجر&rdquo;.</p>
            <p>ويُعد إنشاء حساب تاجر والموافقة إلكترونيًا على هذه الاتفاقية إقرارًا بقراءة وفهم وقبول جميع أحكامها وسياساتها.</p>
          </Section>

          {/* ── المادة 1 ─────────── */}
          <Section title="المادة (1): موضوع الاتفاقية">
            <p>تتيح منصة Mosaad Baba للتاجر عرض منتجاته وبيعها للعملاء من خلال المنصة، مقابل عمولة تستحق للمنصة عن عمليات البيع المكتملة.</p>
            <p>ويكون التاجر مسؤولًا عن المنتجات التي يقوم بعرضها وعن صحة جميع البيانات والمواصفات والأسعار والصور الخاصة بها.</p>
          </Section>

          {/* ── المادة 2 ─────────── */}
          <Section title="المادة (2): إضافة المنتجات">
            <p>يلتزم التاجر عند إضافة أي منتج بما يلي:</p>
            <ul>
              <li>إدخال بيانات المنتج بصورة صحيحة.</li>
              <li>تحديد سعر البيع النهائي للعميل.</li>
              <li>توضيح مواصفات المنتج وحالته ومقاساته أو أبعاده عند الحاجة.</li>
              <li>استخدام صور حقيقية أو صور مصرح باستخدامها.</li>
              <li>تحديث المخزون والأسعار بصورة مستمرة.</li>
              <li>عدم عرض منتجات محظورة أو مقلدة أو مخالفة للقانون.</li>
            </ul>
            <p>ويتحمل التاجر مسؤولية صحة البيانات التي يقوم بإدخالها.</p>
          </Section>

          {/* ── المادة 3 ─────────── */}
          <Section title="المادة (3): تحديد سعر البيع">
            <p>للتاجر حرية تحديد سعر بيع منتجاته على المنصة.</p>
            <p>وبمجرد تأكيد طلب العميل، يلتزم التاجر بالسعر المسجل للطلب ولا يجوز زيادته على العميل بعد تأكيد الطلب.</p>
          </Section>

          {/* ── المادة 4 ─────────── */}
          <Section title="المادة (4): عمولة المنصة">
            <p>تستحق منصة Mosaad Baba عمولة عن كل عملية بيع مكتملة تتم من خلالها.</p>
            <p>وتحدد نسبة العمولة وفق سعر بيع القطعة الواحدة كالتالي:</p>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-brand-secondary/20">
                    <th className="px-4 py-2 text-start font-semibold">سعر القطعة</th>
                    <th className="px-4 py-2 text-start font-semibold">نسبة العمولة</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-brand-secondary/10"><td className="px-4 py-2">أقل من 500 جنيه</td><td className="px-4 py-2 font-mono">12%</td></tr>
                  <tr className="border-b border-brand-secondary/10"><td className="px-4 py-2">من 500 إلى 1,999 جنيه</td><td className="px-4 py-2 font-mono">10%</td></tr>
                  <tr className="border-b border-brand-secondary/10"><td className="px-4 py-2">من 2,000 إلى 4,999 جنيه</td><td className="px-4 py-2 font-mono">8%</td></tr>
                  <tr className="border-b border-brand-secondary/10"><td className="px-4 py-2">من 5,000 إلى 9,999 جنيه</td><td className="px-4 py-2 font-mono">6%</td></tr>
                  <tr><td className="px-4 py-2">10,000 جنيه فأكثر</td><td className="px-4 py-2 font-mono">4%</td></tr>
                </tbody>
              </table>
            </div>
            <p>وتخصم العمولة من مستحقات التاجر عن الطلبات المكتملة.</p>
            <p>وفي حالة احتواء الطلب على أكثر من منتج، يتم احتساب عمولة كل منتج بصورة مستقلة وفق الشريحة السعرية الخاصة به.</p>
          </Section>

          {/* ── المادة 5 ─────────── */}
          <Section title="المادة (5): الرسوم والخدمات الإضافية">
            <p>عمولة المنصة هي عمولة البيع عبر المنصة فقط، ولا تشمل رسوم الخدمات الإضافية.</p>
            <p>ويتم احتساب الخدمات التالية بصورة مستقلة عند استخدامها:</p>
            <ul>
              <li>الشحن والتوصيل.</li>
              <li>التحصيل عند الاستلام.</li>
              <li>رسوم بوابات الدفع الإلكتروني.</li>
              <li>التخزين.</li>
              <li>تجهيز الطلبات.</li>
              <li>التعبئة والتغليف.</li>
              <li>الإعلانات والحملات التسويقية.</li>
              <li>خدمات التصوير أو إنشاء المحتوى، إن وجدت.</li>
              <li>أي خدمات إضافية أخرى يتم الاتفاق عليها.</li>
            </ul>
          </Section>

          {/* ── المادة 6 ─────────── */}
          <Section title="المادة (6): طريقة احتساب العمولة">
            <p>تُحسب العمولة على السعر الفعلي الذي تم بيع المنتج به للعميل.</p>
            <p>وفي حالة وجود أكثر من منتج داخل الطلب، يتم احتساب كل منتج بصورة مستقلة وليس على إجمالي قيمة الطلب.</p>
          </Section>

          {/* ── المادة 7 ─────────── */}
          <Section title="المادة (7): الخصومات والعروض">
            <p>يجوز للتاجر المشاركة في الخصومات والعروض الترويجية.</p>
            <p>ويتم احتساب عمولة المنصة على السعر الفعلي الذي تم بيع المنتج به بعد الخصم، ما لم يتم الاتفاق أو الإعلان عن خلاف ذلك قبل الاشتراك في العرض.</p>
          </Section>

          {/* ── المادة 8 ─────────── */}
          <Section title="المادة (8): تنفيذ الطلبات">
            <p>يلتزم التاجر بعد استلام طلب مؤكد بما يلي:</p>
            <ul>
              <li>التأكد من توافر المنتج.</li>
              <li>تجهيز المنتج خلال المدة المحددة.</li>
              <li>تسليم نفس المنتج والمواصفات المعروضة.</li>
              <li>تغليف المنتج بطريقة مناسبة لطبيعته.</li>
              <li>عدم استبدال المنتج بمنتج آخر دون موافقة العميل.</li>
            </ul>
            <p>ويحق للمنصة اتخاذ الإجراءات المناسبة عند تكرار إلغاء الطلبات أو التأخير أو عدم توافر المنتجات.</p>
          </Section>

          {/* ── المادة 9 ─────────── */}
          <Section title="المادة (9): الشحن والتوصيل">
            <p>يتم احتساب رسوم الشحن بصورة منفصلة عن عمولة المنصة.</p>
            <p>وتحدد تكلفة الشحن وفق شركة الشحن ووزن وحجم المنتج ومكان الاستلام والتسليم وأي عوامل أخرى مرتبطة بالشحنة.</p>
          </Section>

          {/* ── المادة 10 ─────────── */}
          <Section title="المادة (10): إلغاء الطلبات">
            <p>لا تستحق المنصة عمولة بيع عن الطلب الذي تم إلغاؤه قبل إتمام عملية البيع.</p>
            <p>ومع ذلك، قد تظل الرسوم الفعلية التي تم تحملها لتنفيذ الطلب مستحقة، مثل رسوم الشحن أو التحصيل أو الخدمات الأخرى، وفقًا لسبب الإلغاء والمرحلة التي وصل إليها الطلب.</p>
          </Section>

          {/* ── المادة 11 ─────────── */}
          <Section title="المادة (11): الاسترجاع والاستبدال">
            <p>تخضع عمليات الاسترجاع والاستبدال لسياسة المنصة والقوانين واللوائح المنظمة لحماية المستهلك.</p>
            <p>وفي حالة الاسترجاع نتيجة عيب في المنتج، أو اختلافه عن المواصفات المعروضة، أو إرسال منتج خاطئ، أو وجود خطأ يرجع إلى التاجر، يتحمل التاجر الرسوم والتكاليف الناتجة عن ذلك وفق سياسة المنصة.</p>
          </Section>

          {/* ── المادة 12 ─────────── */}
          <Section title="المادة (12): مستحقات التاجر">
            <p>يتم حساب صافي مستحقات التاجر وفق المعادلة التالية:</p>
            <p className="rounded-sharp border border-brand-secondary/15 bg-brand-secondary/5 px-4 py-3 text-sm font-medium">
              إجمالي المبيعات المكتملة − عمولة المنصة − رسوم الخدمات المستحقة − المرتجعات والتسويات = صافي مستحقات التاجر
            </p>
            <p>وتحول مستحقات التاجر وفق دورة التحويل المعتمدة لدى المنصة.</p>
          </Section>

          {/* ── المادة 13 ─────────── */}
          <Section title="المادة (13): مسؤولية التاجر عن المنتجات">
            <p>يقر التاجر بأن جميع المنتجات المعروضة من خلال حسابه مملوكة له أو لديه الحق القانوني في بيعها.</p>
            <p>ويتحمل التاجر المسؤولية عن جودة وسلامة وأصالة المنتج، وصحة مواصفاته وبياناته، والضمان الخاص به إن وجد، والالتزام بالمتطلبات القانونية الخاصة بتداوله.</p>
          </Section>

          {/* ── المادة 14 ─────────── */}
          <Section title="المادة (14): المنتجات المحظورة">
            <p>يحظر على التاجر عرض أو بيع أي منتج مخالف للقوانين واللوائح المعمول بها، أو أي منتج مقلد أو مجهول المصدر أو غير مصرح بتداوله.</p>
            <p>ويحق للمنصة حذف المنتج أو تعليق حساب التاجر عند وجود مخالفة.</p>
          </Section>

          {/* ── المادة 15 ─────────── */}
          <Section title="المادة (15): بيانات العملاء">
            <p>تستخدم بيانات العملاء التي يحصل عليها التاجر من خلال المنصة لتنفيذ الطلبات فقط.</p>
            <p>ولا يجوز للتاجر استخدامها بصورة غير مشروعة أو مشاركتها مع طرف آخر أو استخدامها لأغراض تسويقية دون الحصول على الموافقات اللازمة وفقًا للقانون.</p>
          </Section>

          {/* ── المادة 16 ─────────── */}
          <Section title="المادة (16): البيع خارج المنصة">
            <p>لا يجوز للتاجر استخدام بيانات أو وسائل التواصل الخاصة بالعملاء الذين وصلوا إليه من خلال Mosaad Baba بهدف تحويل عملية البيع خارج المنصة للتحايل على العمولة أو الرسوم المستحقة.</p>
            <p>ويحق للمنصة اتخاذ الإجراءات المناسبة تجاه حساب التاجر عند ثبوت ذلك.</p>
          </Section>

          {/* ── المادة 17 ─────────── */}
          <Section title="المادة (17): الضرائب والفواتير">
            <p>يتحمل كل طرف الالتزامات الضريبية والقانونية المقررة عليه وفقًا للقوانين واللوائح السارية.</p>
            <p>ويلتزم التاجر بتقديم البيانات والمستندات القانونية والضريبية المطلوبة بحسب طبيعة نشاطه.</p>
          </Section>

          {/* ── المادة 18 ─────────── */}
          <Section title="المادة (18): تعليق أو إغلاق حساب التاجر">
            <p>يحق للمنصة تعليق أو إغلاق حساب التاجر في حالات تشمل:</p>
            <ul>
              <li>بيع منتجات مقلدة أو مخالفة.</li>
              <li>تقديم بيانات أو مستندات غير صحيحة.</li>
              <li>تكرار شكاوى العملاء المثبتة.</li>
              <li>التلاعب بالطلبات أو الأسعار.</li>
              <li>محاولة التحايل على عمولة المنصة.</li>
              <li>إساءة استخدام بيانات العملاء.</li>
              <li>تكرار إلغاء الطلبات دون سبب مقبول.</li>
              <li>مخالفة أحكام هذه الاتفاقية.</li>
            </ul>
            <p>ولا يؤثر إغلاق الحساب على الحقوق والمستحقات المالية القائمة لأي من الطرفين.</p>
          </Section>

          {/* ── المادة 19 ─────────── */}
          <Section title="المادة (19): تعديل العمولات والرسوم">
            <p>يجوز لمنصة Mosaad Baba تعديل شرائح العمولة أو رسوم الخدمات مستقبلًا وفق متطلبات التشغيل.</p>
            <p>ويتم إخطار التاجر بأي تعديل قبل سريانه من خلال الوسائل الإلكترونية المعتمدة لدى المنصة.</p>
            <p>ولا تسري النسب الجديدة على الطلبات التي تم تأكيدها قبل تاريخ سريان التعديل.</p>
          </Section>

          {/* ── المادة 20 ─────────── */}
          <Section title="المادة (20): إنهاء الاتفاقية">
            <p>يجوز للتاجر طلب إنهاء الاتفاقية وإغلاق حسابه، بشرط الانتهاء من الطلبات القائمة وتسوية جميع المستحقات والالتزامات المالية.</p>
            <p>ويحق للمنصة إنهاء الاتفاقية أو تعليق الحساب في حالة مخالفة شروطها.</p>
          </Section>

          {/* ── المادة 21 ─────────── */}
          <Section title="المادة (21): القانون الواجب التطبيق">
            <p>تخضع هذه الاتفاقية وتفسر وفقًا للقوانين واللوائح السارية في جمهورية مصر العربية.</p>
            <p>وتكون الجهات القضائية المختصة في جمهورية مصر العربية هي المختصة بنظر أي نزاع، ما لم ينص القانون على خلاف ذلك.</p>
          </Section>

          {/* ── الموافقة الإلكترونية ─────────── */}
          <div className="mt-4 rounded-sharp border-2 border-brand-primary/20 bg-brand-primary/5 p-6">
            <h2 className="mb-4 text-xl font-bold text-brand-text">الموافقة الإلكترونية</h2>
            <p className="mb-3">بالضغط على زر &ldquo;أوافق على اتفاقية التاجر وسياسة العمولات والرسوم&rdquo; يقر التاجر بأنه:</p>
            <ul className="mb-4">
              <li>قرأ الاتفاقية كاملة.</li>
              <li>فهم نظام العمولة المتدرجة ووافق عليه.</li>
              <li>وافق على طريقة احتساب العمولة.</li>
              <li>اطلع على أن رسوم الخدمات الإضافية منفصلة عن عمولة البيع.</li>
              <li>أقر بصحة البيانات والمستندات المقدمة منه.</li>
              <li>وافق على الالتزام بسياسات المنصة.</li>
            </ul>
            <p className="text-xs text-brand-text/60">يتم تسجيل تاريخ ووقت الموافقة ورقم إصدار الاتفاقية إلكترونيًا وحفظهما ضمن بيانات حساب التاجر.</p>
          </div>
        </article>
      </div>

      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-xl font-bold text-brand-text">{title}</h2>
      <div className="flex flex-col gap-2 [&_ul]:list-disc [&_ul]:ps-5 [&_ul]:space-y-1 [&_li]:text-sm">
        {children}
      </div>
    </section>
  );
}
