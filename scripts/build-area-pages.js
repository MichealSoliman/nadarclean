/**
 * بناء صفحات المناطق (/areas/ و /areas/<slug>/) — استهداف البحث المحلي:
 * "شركة تنظيف شمال جدة"، "شركة تنظيف شرق جدة"... مع ربط داخلي قوي بصفحات الخدمات.
 */
const fs = require('fs');
const path = require('path');
const { wrapPage, servicesList, SITE_CONFIG, SITE_URL, PHONE_DISPLAY, PHONE_INT, WORKING_HOURS_DISPLAY, getServiceIconSvg } = require('./template');
const { BUSINESS_ID, buildPageGraph, getBreadcrumbsEntity, getFAQEntity } = require('./schema-generator');
const areas = require('./area-content');

function writeHtml(relPath, html) {
  const full = path.resolve(__dirname, '..', relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, html, 'utf8');
  console.log(`Generated: ${relPath}`);
}

const link = (href, text) => `<a href="${href}" class="text-teal-700 font-bold hover:underline">${text}</a>`;

function breadcrumbsHtml(items) {
  return `
  <div class="bg-white border-b border-charcoal/5 py-3">
    <div class="container-custom">
      <nav aria-label="مسار التنقل" class="text-xs text-muted-500 flex items-center gap-2">
        ${items.map((it, i) => i === items.length - 1
          ? `<span class="text-emerald-800 font-bold" aria-current="page">${it.name}</span>`
          : `<a href="${it.path}" class="hover:text-teal-700 transition">${it.name}</a><span>/</span>`).join('\n        ')}
      </nav>
    </div>
  </div>`;
}

function faqHtml(faqs, title) {
  return `
  <section id="area-faqs" class="py-20 bg-ivory-100 border-b border-charcoal/5">
    <div class="container-custom max-w-4xl text-right">
      <h2 class="text-2xl md:text-3xl font-extrabold text-emerald-800 mb-8 text-center">${title}</h2>
      <div class="space-y-4">
        ${faqs.map(faq => `
        <details class="bg-white rounded-2xl border border-charcoal/5 p-6 shadow-soft group transition">
          <summary class="font-bold text-base text-emerald-800 cursor-pointer list-none flex items-center justify-between">
            <span>${faq.q}</span>
            <span class="text-teal-700 group-open:rotate-180 transition-transform">&darr;</span>
          </summary>
          <div class="mt-4 pt-4 border-t border-charcoal/5 text-sm text-muted-500 leading-relaxed">${faq.a}</div>
        </details>`).join('')}
      </div>
    </div>
  </section>`;
}

function buildAreaPage(area) {
  const pagePath = `/areas/${area.slug}/`;
  const waUrl = SITE_CONFIG.getWhatsAppUrl(`السلام عليكم، أريد عرض سعر لخدمة تنظيف في ${area.name}`);
  const crumbs = [
    { name: 'الرئيسية', path: '/' },
    { name: 'مناطق الخدمة', path: '/areas/' },
    { name: area.keyword, path: pagePath }
  ];

  const schemaJson = buildPageGraph([
    {
      "@type": "Service",
      "@id": `${SITE_URL}${pagePath}#service`,
      "name": area.h1,
      "serviceType": "خدمات التنظيف",
      "provider": { "@id": BUSINESS_ID },
      "url": `${SITE_URL}${pagePath}`,
      "description": area.metaDesc,
      "image": `${SITE_URL}${area.heroImg}`,
      "areaServed": [
        { "@type": "AdministrativeArea", "name": `${area.name}، جدة`, "containedInPlace": { "@type": "City", "name": "جدة" } },
        ...area.neighborhoods.map(n => ({ "@type": "Place", "name": `حي ${n.name}، جدة` }))
      ],
      "offers": {
        "@type": "Offer",
        "priceCurrency": "SAR",
        "priceSpecification": { "@type": "PriceSpecification", "minPrice": SITE_CONFIG.minPriceSAR, "priceCurrency": "SAR" }
      }
    },
    getBreadcrumbsEntity(crumbs),
    getFAQEntity(area.faqs)
  ]);

  const otherAreas = areas.filter(a => a.slug !== area.slug);

  const content = `
  ${breadcrumbsHtml(crumbs)}

  <!-- Hero -->
  <section class="relative bg-gradient-to-b from-mint/40 to-ivory-100 py-14 md:py-20 border-b border-charcoal/5">
    <div class="container-custom">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div class="lg:col-span-7 space-y-6 text-right">
          <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-mint text-emerald-800 text-xs font-bold border border-teal-700/20">
            <span class="w-2 h-2 rounded-full bg-teal-700"></span>
            <span>نخدم ${area.neighborhoods.length} حياً في ${area.name} وما حولها</span>
          </div>
          <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-emerald-800 leading-tight">${area.h1}</h1>
          <p class="text-base sm:text-lg text-muted-500 leading-relaxed text-justify">${area.intro}</p>
          <div class="flex flex-wrap items-center gap-4 pt-2">
            <a href="tel:${PHONE_INT}" class="btn-primary text-base px-7 py-4 shadow-md"><span>اتصل الآن: ${PHONE_DISPLAY}</span></a>
            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn-secondary text-base px-6 py-4 text-emerald-800 hover:text-teal-700"><span>عرض سعر عبر واتساب</span></a>
          </div>
          <div class="pt-2 flex flex-wrap items-center gap-6 text-xs text-muted-500">
            <span><span class="text-teal-700 font-bold">✓</span> تبدأ الأسعار من ${SITE_CONFIG.minPriceSAR} ريال</span>
            <span><span class="text-teal-700 font-bold">✓</span> نفس الأسعار في كل أحياء جدة</span>
            <span><span class="text-teal-700 font-bold">✓</span> ${WORKING_HOURS_DISPLAY}</span>
          </div>
        </div>
        <div class="lg:col-span-5">
          <div class="rounded-3xl overflow-hidden shadow-card border-4 border-white aspect-[4/3]">
            <img src="${area.heroImg}" alt="خدمات نضار للتنظيف في ${area.name}" width="700" height="525" class="w-full h-full object-cover">
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Neighborhoods -->
  <section id="area-neighborhoods" class="py-20 bg-white border-b border-charcoal/5">
    <div class="container-custom text-right">
      <div class="max-w-3xl mb-10 space-y-2">
        <span class="badge-tag">الأحياء المشمولة</span>
        <h2 class="text-2xl md:text-3xl font-extrabold text-emerald-800">أحياء ${area.name} التي نخدمها</h2>
        <p class="text-muted-500 text-sm">تصل فرقنا إلى هذه الأحياء وما يجاورها من مخططات. إن لم يكن حيك مذكوراً، تواصل معنا لتأكيد التغطية.</p>
      </div>
      <ul class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        ${area.neighborhoods.map(n => `
        <li class="p-4 rounded-2xl bg-ivory-100 border border-charcoal/5">
          <h3 class="font-bold text-emerald-800 text-base">حي ${n.name}</h3>
          <p class="text-xs text-muted-500 mt-1">${n.note}</p>
        </li>`).join('')}
      </ul>
    </div>
  </section>

  ${area.focus ? `
  <!-- Neighborhoods with real search demand -->
  <section id="area-focus" class="py-20 bg-mint/30 border-b border-charcoal/5">
    <div class="container-custom text-right">
      <div class="max-w-3xl mb-10 space-y-2">
        <h2 class="text-2xl md:text-3xl font-extrabold text-emerald-800">ماذا تحتاج البيوت في أحياء ${area.name}؟</h2>
        <p class="text-muted-500 text-sm">توصيات عامة حسب طبيعة كل حي، ويتحدد المطلوب فعلياً بعد معاينة المكان أو صوره.</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        ${area.focus.map(f => `
        <div class="bg-white p-6 rounded-2xl border border-charcoal/5 shadow-soft">
          <h3 class="font-bold text-emerald-800 text-lg mb-2">شركة تنظيف في حي ${f.name}</h3>
          <p class="text-sm text-muted-500 leading-relaxed">${f.text}</p>
        </div>`).join('')}
      </div>
    </div>
  </section>` : ''}

  <!-- Challenges -->
  <section id="area-challenges" class="py-20 bg-ivory-100 border-b border-charcoal/5">
    <div class="container-custom text-right">
      <div class="max-w-3xl mb-10 space-y-2">
        <span class="badge-tag">طبيعة المنطقة</span>
        <h2 class="text-2xl md:text-3xl font-extrabold text-emerald-800">${area.challenges.h2}</h2>
        <p class="text-muted-500 text-sm">${area.challenges.intro}</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        ${area.challenges.items.map(c => `
        <div class="bg-white p-6 rounded-2xl border border-charcoal/5 shadow-soft">
          <h3 class="font-bold text-emerald-800 text-lg mb-2">${c.title}</h3>
          <p class="text-sm text-muted-500 leading-relaxed">${c.desc}</p>
        </div>`).join('')}
      </div>
    </div>
  </section>

  <!-- Recommended Services -->
  <section id="area-services" class="py-20 bg-white border-b border-charcoal/5">
    <div class="container-custom text-right">
      <div class="max-w-3xl mb-10 space-y-2">
        <span class="badge-tag">الأكثر طلباً</span>
        <h2 class="text-2xl md:text-3xl font-extrabold text-emerald-800">أكثر خدمات التنظيف طلباً في ${area.name}</h2>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        ${area.services.map(sv => {
          const s = servicesList.find(x => x.slug === sv.slug);
          if (!s) return '';
          return `
        <a href="/${s.slug}/" class="card-premium p-6 group block hover:border-teal-700/30 transition flex flex-col justify-between">
          <div>
            <div class="w-11 h-11 rounded-xl bg-mint flex items-center justify-center mb-4 group-hover:bg-teal-700 group-hover:text-white transition">${getServiceIconSvg(s.icon)}</div>
            <h3 class="font-bold text-emerald-800 text-lg group-hover:text-teal-700 transition mb-2">${s.name} في ${area.name}</h3>
            <p class="text-sm text-muted-500 leading-relaxed">${sv.why}</p>
          </div>
          <div class="pt-4 mt-4 border-t border-charcoal/5 flex items-center justify-between text-xs font-bold text-teal-700">
            <span>تفاصيل الخدمة والأسعار</span><span aria-hidden="true">&larr;</span>
          </div>
        </a>`;
        }).join('')}
      </div>
      <p class="text-sm text-muted-500 mt-8 leading-loose">«نضار» ${link('/', 'شركة تنظيف بجدة')} تخدم كل مناطق المدينة، وجميع خدماتنا متاحة في ${area.name}: إن كنت تريد تنظيف بيتك بالكامل فابدأ من ${link('/house-cleaning/', 'شركة تنظيف منازل بجدة')}، ولملاك العقارات خدمة ${link('/building-cleaning/', 'شركة تنظيف عمائر بجدة')}، أو تصفح ${link('/services/', 'دليل خدمات التنظيف الكامل')} و${link('/pricing/', 'أسعار التنظيف بجدة')}.</p>
    </div>
  </section>

  <!-- Tip + Booking -->
  <section class="py-20 bg-ivory-100 border-b border-charcoal/5">
    <div class="container-custom max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-8 text-right">
      <div class="bg-gradient-to-r from-mint/60 to-white p-8 rounded-3xl border border-teal-700/10 space-y-3">
        <h2 class="text-xl font-bold text-emerald-800">${area.tip.h2}</h2>
        <p class="text-sm text-muted-500 leading-loose">${area.tip.text}</p>
      </div>
      <div class="bg-white p-8 rounded-3xl border border-charcoal/5 shadow-soft space-y-4">
        <h2 class="text-xl font-bold text-emerald-800">كيف تحجز في ${area.name}؟</h2>
        <ol class="space-y-2.5 text-sm text-muted-500 pr-5 list-decimal marker:text-teal-700 marker:font-bold leading-relaxed">
          <li>تواصل معنا هاتفياً أو عبر واتساب واذكر اسم الحي ونوع الخدمة.</li>
          <li>أرسل صوراً للمكان لنعطيك عرض سعر واضحاً قبل الحجز.</li>
          <li>نؤكد الموعد المناسب لك ضمن أوقات العمل: ${WORKING_HOURS_DISPLAY}.</li>
          <li>يصل الفريق بكامل المعدات، وينتهي العمل بتسليم مشترك مع المشرف.</li>
        </ol>
        <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn-teal text-sm px-5 py-3 inline-flex"><span>احجز في ${area.name} عبر واتساب</span></a>
      </div>
    </div>
  </section>

  ${faqHtml(area.faqs, `أسئلة شائعة عن خدمات التنظيف في ${area.name}`)}

  <!-- Other areas -->
  <section class="py-16 bg-white">
    <div class="container-custom text-right">
      <h2 class="text-2xl font-extrabold text-emerald-800 mb-6">نخدم أيضاً باقي مناطق جدة</h2>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        ${otherAreas.map(a => `
        <a href="/areas/${a.slug}/" class="card-premium p-5 block hover:border-teal-700/30 transition">
          <h3 class="font-bold text-emerald-800 text-base">${a.keyword}</h3>
          <p class="text-xs text-muted-500 mt-1">${a.neighborhoods.slice(0, 4).map(n => n.name).join('، ')} وغيرها</p>
        </a>`).join('')}
      </div>
    </div>
  </section>
  `;

  const html = wrapPage({
    title: area.titleTag,
    description: area.metaDesc,
    canonicalPath: pagePath,
    schemaJson,
    content,
    heroPreload: area.heroImg,
    ogImage: area.heroImg,
    customWhatsAppUrl: waUrl
  });
  writeHtml(`areas/${area.slug}/index.html`, html);
}

function buildAreasHub() {
  const pagePath = '/areas/';
  const title = 'مناطق خدمة نضار للتنظيف في جدة — شمال ووسط وشرق وجنوب جدة';
  const desc = 'تعرف على مناطق وأحياء جدة التي تخدمها شركة نضار للتنظيف: شمال جدة، وسط جدة، شرق جدة، وجنوب جدة. نفس الجودة والأسعار في كل الأحياء. اتصل 0533553620.';
  const crumbs = [{ name: 'الرئيسية', path: '/' }, { name: 'مناطق الخدمة', path: pagePath }];
  const hubFaqs = [
    { q: 'هل تغطون جميع أحياء جدة؟', a: 'نعم، نخدم أحياء شمال ووسط وشرق وجنوب جدة، وإن لم يكن حيك مذكوراً في القوائم تواصل معنا لتأكيد التغطية.' },
    { q: 'هل تختلف الأسعار من حي لآخر؟', a: `لا، الأسعار واحدة في كل أحياء جدة، وتبدأ من ${SITE_CONFIG.minPriceSAR} ريالاً وتتحدد حسب الخدمة والمساحة.` },
    { q: 'ما هي أوقات العمل؟', a: `${WORKING_HOURS_DISPLAY}.` }
  ];

  const schemaJson = buildPageGraph([
    {
      "@type": "CollectionPage",
      "@id": `${SITE_URL}${pagePath}#webpage`,
      "url": `${SITE_URL}${pagePath}`,
      "name": title,
      "description": desc,
      "inLanguage": "ar"
    },
    {
      "@type": "ItemList",
      "itemListElement": areas.map((a, i) => ({ "@type": "ListItem", "position": i + 1, "name": a.keyword, "url": `${SITE_URL}/areas/${a.slug}/` }))
    },
    getBreadcrumbsEntity(crumbs),
    getFAQEntity(hubFaqs)
  ]);

  const content = `
  ${breadcrumbsHtml(crumbs)}
  <section class="py-16 md:py-20 bg-gradient-to-b from-mint/40 to-ivory-100 border-b border-charcoal/5">
    <div class="container-custom text-center max-w-3xl space-y-4">
      <span class="badge-tag">تغطية كاملة لمدينة جدة</span>
      <h1 class="text-3xl md:text-5xl font-extrabold text-emerald-800 leading-tight">مناطق خدمة نضار للتنظيف في جدة</h1>
      <p class="text-base md:text-lg text-muted-500 leading-relaxed">من أبحر شمالاً حتى أحياء الجنوب، تصل فرق نضار إلى بيتك أو منشأتك بكامل المعدات وبنفس الجودة والأسعار. اختر منطقتك لتعرف الأحياء المشمولة والخدمات الأكثر طلباً فيها.</p>
    </div>
  </section>
  <section class="py-20 bg-white border-b border-charcoal/5">
    <div class="container-custom grid grid-cols-1 md:grid-cols-2 gap-6 text-right">
      ${areas.map(a => `
      <a href="/areas/${a.slug}/" class="card-premium p-0 overflow-hidden group block hover:border-teal-700/30 transition">
        <div class="aspect-[16/7] overflow-hidden bg-ivory-200">
          <img src="${a.heroImg}" alt="${a.keyword}" width="800" height="350" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
        </div>
        <div class="p-6 space-y-2">
          <h2 class="font-extrabold text-emerald-800 text-xl group-hover:text-teal-700 transition">${a.keyword}</h2>
          <p class="text-sm text-muted-500 leading-relaxed">${a.neighborhoods.map(n => n.name).join('، ')}</p>
          <span class="inline-flex items-center gap-1 text-xs font-bold text-teal-700 pt-2">الأحياء والخدمات <span aria-hidden="true">&larr;</span></span>
        </div>
      </a>`).join('')}
    </div>
  </section>
  ${faqHtml(hubFaqs, 'أسئلة شائعة عن مناطق الخدمة')}
  `;

  writeHtml('areas/index.html', wrapPage({ title, description: desc, canonicalPath: pagePath, schemaJson, content, ogImage: '/assets/images/services/villa-cleaning.webp' }));
}

areas.forEach(buildAreaPage);
buildAreasHub();

module.exports = { areas };
