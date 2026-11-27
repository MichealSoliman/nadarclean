/**
 * صفحة دليل الخدمات (/services/) — الصفحة المحورية (Hub) لكل خدمات نضار بجدة
 * تستهدف: "خدمات تنظيف بجدة" وتوزع قوة الروابط الداخلية على كل صفحات الخدمات
 * وتكون الأب الفعلي لكل صفحات الخدمات في مسار التنقل (Breadcrumb).
 */
const fs = require('fs');
const path = require('path');
const { wrapPage, servicesList, serviceCategories, SITE_CONFIG, SITE_URL, PHONE_DISPLAY, PHONE_INT, WHATSAPP_URL, getServiceIconSvg } = require('./template');
const { buildPageGraph, getBreadcrumbsEntity, getFAQEntity } = require('./schema-generator');

const PAGE_PATH = '/services/';
const TITLE = 'خدمات تنظيف بجدة — دليل خدمات نضار الكامل | منازل، كنب، مكيفات';
const DESCRIPTION = `دليل خدمات شركة نضار للتنظيف بجدة: تنظيف منازل وفلل وشقق، غسيل كنب وسجاد ومجالس، تنظيف مكيفات وجلي رخام ومكاتب. تبدأ الأسعار من ${SITE_CONFIG.minPriceSAR} ريال.`;

// مقدمة وشرح كل تصنيف (محتوى فريد لهذه الصفحة)
const categoryIntros = {
  residential: 'خدمات مصممة للبيوت السعودية في جدة: من التنظيف الدوري للمنازل والشقق، إلى التنظيف العميق الشامل للفلل قبل المناسبات أو بعد فترات الإغلاق الطويلة في الصيف.',
  commercial: 'عقود تنظيف ونظافة دورية للمنشآت: مقرات الشركات، العماير السكنية واتحادات الملاك، العيادات والمراكز الصحية، وغسيل الواجهات الزجاجية للمباني.',
  furniture: 'غسيل المفروشات في مكانها بأجهزة الاستخلاص والبخار: أطقم الكنب، السجاد والموكيت، المجالس العربية الأرضية، والستائر دون الحاجة لفكها في أغلب الحالات.',
  specialized: 'خدمات تحتاج معدات وخبرة خاصة: غسيل المكيفات بأنواعها، جلي وتلميع الرخام، التعقيم بالبخار، تنظيف ما بعد التشطيب، وتنظيف المطابخ والحمامات المتخصص.'
};

// دليل الاختيار السريع: المشكلة ← الخدمة المناسبة
const quickGuide = [
  { need: 'بيت مسكون يحتاج نظافة شاملة دورية', slug: 'house-cleaning' },
  { need: 'تجهيز شقة قبل السكن أو بعد خروج المستأجر', slug: 'apartment-cleaning' },
  { need: 'غبار ومخلفات دهان وجبس بعد الترميم', slug: 'post-construction-cleaning' },
  { need: 'تنظيف تفصيلي لكل الزوايا خلف الأجهزة والأثاث', slug: 'deep-cleaning' },
  { need: 'بقع وروائح في أقمشة الكنب', slug: 'sofa-cleaning' },
  { need: 'مكيف ضعيف التبريد أو بريحة كتمة', slug: 'ac-cleaning' },
  { need: 'رخام باهت أو مخدوش', slug: 'marble-polishing' },
  { need: 'دهون متراكمة في المطبخ والشفاط', slug: 'kitchen-cleaning' }
];

const hubFaqs = [
  { q: 'ما هي خدمات التنظيف التي تقدمها نضار في جدة؟', a: `نقدم ${servicesList.length} خدمة تنظيف متخصصة مقسمة إلى أربعة أقسام: التنظيف السكني (منازل، فلل، شقق، تنظيف عميق)، التنظيف التجاري (مكاتب، عماير، مستشفيات، واجهات زجاج)، غسيل المفروشات (كنب، سجاد، مجالس، ستائر)، والتنظيف التخصصي (مكيفات، جلي رخام، بخار، ما بعد التشطيب، مطابخ، حمامات).` },
  { q: 'هل يمكن حجز أكثر من خدمة في زيارة واحدة؟', a: 'نعم، يمكن دمج أكثر من خدمة في نفس الزيارة مثل تنظيف المنزل مع غسيل الكنب والسجاد، ويُحدد السعر الإجمالي بعد معرفة تفاصيل كل خدمة؛ والدمج يوفر عليك وقت زيارة إضافية.' },
  { q: 'كيف أعرف الخدمة المناسبة لحالة بيتي؟', a: 'استخدم دليل الاختيار السريع في هذه الصفحة، أو أرسل لنا صوراً عبر واتساب ليحدد لك المشرف الخدمة الأنسب والسعر التقريبي قبل الحجز.' },
  { q: 'هل تغطي خدماتكم جميع أحياء جدة؟', a: 'نعم، تغطي فرقنا الميدانية أحياء شمال جدة ووسطها وجنوبها وشرقها، بما في ذلك أبحر، الشاطئ، المحمدية، النعيم، الروضة، السلامة، الصفا، المروة، والسامر.' }
];

function buildServicesHub() {
  const itemListEntity = {
    "@type": "ItemList",
    "@id": `${SITE_URL}${PAGE_PATH}#services-list`,
    "name": "خدمات نضار للتنظيف بجدة",
    "numberOfItems": servicesList.length,
    "itemListElement": servicesList.map((s, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "name": s.title,
      "url": `${SITE_URL}/${s.slug}/`
    }))
  };

  const schemaJson = buildPageGraph([
    {
      "@type": "CollectionPage",
      "@id": `${SITE_URL}${PAGE_PATH}#webpage`,
      "url": `${SITE_URL}${PAGE_PATH}`,
      "name": TITLE,
      "description": DESCRIPTION,
      "inLanguage": "ar",
      "mainEntity": { "@id": `${SITE_URL}${PAGE_PATH}#services-list` }
    },
    itemListEntity,
    getBreadcrumbsEntity([
      { name: 'الرئيسية', path: '/' },
      { name: 'خدماتنا', path: PAGE_PATH }
    ]),
    getFAQEntity(hubFaqs)
  ]);

  const categorySections = serviceCategories.map(cat => `
  <section id="cat-${cat.id}" class="py-16 border-b border-charcoal/5 ${cat.id === 'commercial' || cat.id === 'specialized' ? 'bg-ivory-100' : 'bg-white'}">
    <div class="container-custom">
      <div class="max-w-3xl mb-10 text-right space-y-2">
        <span class="badge-tag">${cat.desc}</span>
        <h2 class="text-2xl md:text-3xl font-extrabold text-emerald-800">${cat.title} بجدة</h2>
        <p class="text-muted-500 text-sm leading-relaxed">${categoryIntros[cat.id] || ''}</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 ${cat.slugs.length % 3 === 0 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-6">
        ${cat.slugs.map(slug => {
          const s = servicesList.find(item => item.slug === slug);
          if (!s) return '';
          return `
          <a href="/${s.slug}/" class="card-premium p-6 group block text-right hover:border-teal-700/30 transition flex flex-col justify-between">
            <div>
              <div class="w-11 h-11 rounded-xl bg-mint flex items-center justify-center mb-4 group-hover:bg-teal-700 group-hover:text-white transition">
                ${getServiceIconSvg(s.icon)}
              </div>
              <h3 class="font-bold text-emerald-800 text-lg group-hover:text-teal-700 transition mb-2">${s.title}</h3>
              <p class="text-xs text-muted-500 leading-relaxed">${s.desc}</p>
            </div>
            <div class="pt-4 mt-4 border-t border-charcoal/5 flex items-center justify-between text-xs font-bold text-teal-700">
              <span>تفاصيل الخدمة والأسعار</span>
              <span aria-hidden="true">&larr;</span>
            </div>
          </a>`;
        }).join('')}
      </div>
    </div>
  </section>`).join('');

  const content = `
  <!-- Breadcrumbs -->
  <div class="bg-white border-b border-charcoal/5 py-3">
    <div class="container-custom">
      <nav aria-label="مسار التنقل" class="text-xs text-muted-500 flex items-center gap-2">
        <a href="/" class="hover:text-teal-700 transition">الرئيسية</a>
        <span>/</span>
        <span class="text-emerald-800 font-bold" aria-current="page">خدماتنا</span>
      </nav>
    </div>
  </div>

  <!-- Page Header -->
  <section class="py-16 md:py-20 bg-gradient-to-b from-mint/40 to-ivory-100 border-b border-charcoal/5">
    <div class="container-custom text-center max-w-3xl space-y-5">
      <span class="badge-tag">${servicesList.length} خدمة متخصصة</span>
      <h1 class="text-3xl md:text-5xl font-extrabold text-emerald-800 leading-tight">خدمات تنظيف بجدة — دليل خدمات نضار الكامل</h1>
      <p class="text-base md:text-lg text-muted-500 leading-relaxed">
        كل ما يحتاجه بيتك أو منشأتك في جدة من خدمات النظافة في مكان واحد: تنظيف المنازل والفلل والشقق، غسيل الكنب والسجاد والمجالس، تنظيف المكيفات، جلي الرخام، وتنظيف المكاتب والعماير. اختر الخدمة لتطلع على نطاق العمل، خطوات التنفيذ، عوامل السعر والأسئلة الشائعة لكل خدمة.
      </p>
      <div class="flex flex-wrap justify-center gap-2 pt-2 text-xs font-bold">
        ${serviceCategories.map(cat => `<a href="#cat-${cat.id}" class="px-4 py-2 rounded-full bg-white border border-teal-700/15 text-emerald-800 hover:bg-mint transition">${cat.title}</a>`).join('')}
      </div>
    </div>
  </section>

  ${categorySections}

  <!-- Quick chooser -->
  <section id="quick-guide" class="py-16 bg-white border-b border-charcoal/5">
    <div class="container-custom max-w-4xl text-right">
      <div class="mb-8 space-y-2">
        <span class="badge-tag">دليل الاختيار السريع</span>
        <h2 class="text-2xl md:text-3xl font-extrabold text-emerald-800">أي خدمة تنظيف تناسب حالتك؟</h2>
        <p class="text-muted-500 text-sm">حدد المشكلة التي تواجهها وسنرشدك للخدمة الأنسب لها.</p>
      </div>
      <div class="overflow-x-auto rounded-2xl border border-charcoal/10">
        <table class="w-full text-sm text-right">
          <thead class="bg-mint text-emerald-800">
            <tr><th scope="col" class="p-4 font-bold">الحالة أو المشكلة</th><th scope="col" class="p-4 font-bold">الخدمة المناسبة</th></tr>
          </thead>
          <tbody>
            ${quickGuide.map((row, i) => {
              const s = servicesList.find(item => item.slug === row.slug);
              return `<tr class="${i % 2 ? 'bg-ivory-100' : 'bg-white'} border-t border-charcoal/5"><td class="p-4 text-charcoal">${row.need}</td><td class="p-4"><a href="/${s.slug}/" class="font-bold text-teal-700 hover:underline">${s.title}</a></td></tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- FAQs -->
  <section id="services-faqs" class="py-16 bg-ivory-100 border-b border-charcoal/5">
    <div class="container-custom max-w-4xl text-right">
      <h2 class="text-2xl md:text-3xl font-extrabold text-emerald-800 mb-8 text-center">أسئلة شائعة عن خدمات التنظيف بجدة</h2>
      <div class="space-y-4">
        ${hubFaqs.map(faq => `
        <details class="bg-white rounded-2xl border border-charcoal/5 p-6 shadow-soft group transition">
          <summary class="font-bold text-base text-emerald-800 cursor-pointer list-none flex items-center justify-between">
            <span>${faq.q}</span>
            <span class="text-teal-700 group-open:rotate-180 transition-transform">&darr;</span>
          </summary>
          <div class="mt-4 pt-4 border-t border-charcoal/5 text-sm text-muted-500 leading-relaxed">${faq.a}</div>
        </details>`).join('')}
      </div>
    </div>
  </section>

  <!-- CTA -->
  <section class="py-16 bg-emerald-800 text-white">
    <div class="container-custom text-center max-w-2xl space-y-5">
      <h2 class="text-2xl md:text-3xl font-extrabold">محتار في اختيار الخدمة؟</h2>
      <p class="text-white/80 text-sm leading-relaxed">أرسل صور المكان عبر واتساب وسيحدد لك المشرف الخدمة المناسبة والسعر التقريبي مباشرة.</p>
      <div class="flex flex-wrap justify-center gap-3">
        <a href="tel:${PHONE_INT}" class="btn-secondary text-base px-6 py-3"><span>اتصل: ${PHONE_DISPLAY}</span></a>
        <a href="${SITE_CONFIG.getWhatsAppUrl('السلام عليكم، أحتاج مساعدة في اختيار خدمة التنظيف المناسبة في جدة')}" target="_blank" rel="noopener noreferrer" class="btn-teal text-base px-6 py-3"><span>استشارة عبر واتساب</span></a>
      </div>
    </div>
  </section>
  `;

  const html = wrapPage({
    title: TITLE,
    description: DESCRIPTION,
    canonicalPath: PAGE_PATH,
    schemaJson,
    content,
    ogImage: '/assets/images/services/house-cleaning.webp'
  });

  const out = path.resolve(__dirname, '..', 'services/index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html, 'utf8');
  console.log('Generated: services/index.html');
}

buildServicesHub();
