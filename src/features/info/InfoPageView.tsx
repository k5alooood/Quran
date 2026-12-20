import { ExternalLink, Info } from 'lucide-react';
import type { InfoPageSlug } from '@/types/domain';

interface InfoPageViewProps {
  page: InfoPageSlug;
}

const CONTENT: Record<InfoPageSlug, { title: string; sections: Array<{ h: string; p: string }> }> =
  {
    about: {
      title: 'من نحن',
      sections: [
        {
          h: 'رسالة القرآن الكريم مباشر',
          p: 'منصة ويب عربية مجانية بالكامل وخالية من الإعلانات المزعجة، تتيح الاستماع لإذاعات القرآن الكريم الرسمية حول العالم، وتصفح التلاوات الكاملة والمصحف الشريف بالرسم العثماني الموثق، مع مواقيت الصلاة واتجاه القبلة والأذكار اليومية.',
        },
        {
          h: 'التقنية والأداء',
          p: 'يعمل الموقع كتطبيق ويب تقدمي (PWA) خفيف وسريع متوافق مع الهواتف والحواسيب ويمكن تثبيته على الشاشة الرئيسية للعمل السلس والاستماع للتلاوات المحفوظة بدون إنترنت.',
        },
      ],
    },
    privacy: {
      title: 'سياسة الخصوصية',
      sections: [
        {
          h: 'تخزين محلي أولًا (Local-First)',
          p: 'تُحفظ المفضلة، سجل الاستماع، قوائم التشغيل، الإشارات المرجعية، خطط الختمة، عدّاد السبحة، وتقدّم الأذكار محليًا على جهازك فقط عبر localStorage و IndexedDB، ولا تُرفع إلى أي خادم خارجي افتراضيًا.',
        },
        {
          h: 'بيانات الموقع الجغرافي وخدمات الخرائط',
          p: 'لا يرسل التطبيق أي طلب لتقدير الموقع عبر IP (مثل ipwho.is أو geojs.io أو ipapi.co) تلقائيًا؛ هذه الميزة معطّلة افتراضيًا ولا تعمل إلا بعد موافقة صريحة من الإعدادات ويمكنك سحبها في أي وقت. يمكنك اختيار مدينتك يدويًا دون أي طلب خارجي. كما يُفصل إذن GPS عن الموافقة على إرسال الإحداثيات (مقرّبة لمنزلتين عشريتين فقط) إلى خدمة OpenStreetMap Nominatim لجلب اسم المدينة العربي.',
        },
        {
          h: 'المصادر الخارجية للمحتوى والبث',
          p: 'عند الاستماع أو جلب نصوص غير محفوظة أو التلاوات، يتصل المتصفح مباشرة بمصادر المحتوى الأصلية (Quran.com API v4 وMP3Quran API v3 وخوادم الإذاعات الرسمية)، وهذه الجهات قد ترى عنوان IP التقني بحكم طبيعة بروتوكول HTTP.',
        },
        {
          h: 'إشعارات Web Push والقياسات الاختيارية',
          p: 'تتطلب إشعارات الأذان عن بُعد وميزات الخادم المستقبلية خدمة مفعّلة وموافقة منفصلة؛ يُرسل عند التفعيل فقط موقع مركز المدينة (أو الإحداثيات بعد موافقة صريحة) مع إعدادات الحساب. الإحصاءات المجهولة اختيارية وموقوفة افتراضيًا وتحترم إشارات منع التتبع، ولا تستخدم ملفات تعريف الارتباط أو بصمة الجهاز.',
        },
        {
          h: 'التحكم الكامل وحذف البيانات',
          p: 'من صفحة الإعدادات يمكنك تصدير نسخة احتياطية JSON (لا تتضمن أسرارًا أو اشتراكات Push أو إحداثيات GPS دقيقة افتراضيًا)، أو إعادة ضبط التفضيلات وحدها، أو حذف جميع بياناتك المحلية بالكامل من الجهاز. الحذف المحلي لا يدّعي تنفيذ حذف عن بُعد إلا بعد تأكيد الخادم الفعلي.',
        },
      ],
    },
    sources: {
      title: 'مصادر المحتوى الديني والبث',
      sections: [
        {
          h: 'النص القرآني العثماني وتوقيت الآيات',
          p: 'يُجلب نص المصحف الشريف بالرسم العثماني وبيانات السور والآيات وتوقيتات التزامن المعتمدة من واجهة Quran.com API v4 (المستندة إلى إصدارات مجمع الملك فهد لطباعة المصحف الشريف و QuranicAudio). لا يتم توليد أي آيات أو توقيتات تقريبية بالذكاء الاصطناعي.',
        },
        {
          h: 'التلاوات القرآنية',
          p: 'تُستمد قائمة القرّاء والروايات والتلاوات المسجلة من واجهة MP3Quran API v3 الرسمية.',
        },
        {
          h: 'إذاعات القرآن الكريم ومواقيت الصلاة',
          p: 'تعتمد الإذاعات على روابط البث الرسمية والمصادر الموثقة مع التحقق من الهوية، وتُحسب مواقيت الصلاة محليًا عبر مكتبة Adhan وفق طرق الحساب المعتمدة لكل دولة.',
        },
      ],
    },
    faq: {
      title: 'الأسئلة الشائعة',
      sections: [
        {
          h: 'هل التطبيق مجاني وخالٍ من الإعلانات؟',
          p: 'نعم، القرآن الكريم مباشر مجاني بالكامل ويعمل فورًا من المتصفح بدون أي إعلانات أو اشتراكات.',
        },
        {
          h: 'كيف أستمع للتلاوات أو أقرأ المصحف بدون إنترنت؟',
          p: 'من قسم التلاوات اضغط أيقونة التنزيل بجانب أي سورة لحفظها في قسم «التنزيلات». كما تُحفظ السور المفتوحة داخل «المصحف الشريف» تلقائيًا للقراءة دون اتصال.',
        },
        {
          h: 'لماذا يختلف وقت صلاة بدقيقة أو دقيقتين أحيانًا؟',
          p: 'تُحسب المواقيت فلكيًا وفق طريقة الحساب الرسمية لكل دولة والمذهب المختار لصلاة العصر، وقد تختلف التقاويم الورقية المحلية بحدود دقيقة واحدة للتقريب.',
        },
      ],
    },
    contact: {
      title: 'تواصل معنا',
      sections: [
        {
          h: 'المشروع والتطوير',
          p: 'تم تطوير منصة القرآن الكريم مباشر بواسطة خالد سامح. لأي اقتراحات أو إبلاغ عن رابط إذاعة متوقف يمكنكم التواصل عبر القنوات الرسمية الموثقة أدناه.',
        },
      ],
    },
  };

export function InfoPageView({ page }: InfoPageViewProps) {
  const data = CONTENT[page];
  return (
    <section className="surface-card p-5 sm:p-6 space-y-5" aria-label={data.title}>
      <h1 className="font-display font-bold text-2xl text-[var(--color-primary)] flex items-center gap-2">
        <Info className="w-5 h-5" />
        <span>{data.title}</span>
      </h1>

      <div className="space-y-4">
        {data.sections.map((sec) => (
          <div
            key={sec.h}
            className="p-4 rounded-2xl bg-[var(--color-bg-secondary)]/70 border border-[var(--color-separator)] space-y-1.5"
          >
            <h2 className="font-display font-bold text-lg text-[var(--color-text-primary)]">
              {sec.h}
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{sec.p}</p>
          </div>
        ))}
      </div>

      {page === 'contact' && (
        <div className="flex flex-wrap gap-2.5 pt-2">
          <a
            href="https://t.me/Quran_Live24h"
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target px-4 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <span>قناة تيليجرام @Quran_Live24h</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href="https://www.linkedin.com/in/k5aloood"
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target px-4 rounded-full border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)] inline-flex items-center gap-1.5"
          >
            <span>حساب المطور على LinkedIn</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href="https://github.com/k5alooood/Quran"
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target px-4 rounded-full border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)] inline-flex items-center gap-1.5"
          >
            <span>المستودع على GitHub</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </section>
  );
}
