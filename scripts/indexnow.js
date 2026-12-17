/**
 * إبلاغ محركات البحث التي تدعم IndexNow (مثل Bing) بالصفحات المحدّثة.
 * Google لا يستخدم IndexNow؛ الفهرسة فيه عبر sitemap و Search Console.
 *   node scripts/indexnow.js --all                 كل روابط sitemap.xml
 *   node scripts/indexnow.js /page/ /other-page/   صفحات محددة
 * المفتاح ليس سرياً: يجب أن يكون منشوراً في جذر الموقع.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const HOST = 'nadarclean.com';
const KEY = '7d1e4b9c52f84a0e93c6ab80f2d5714e';

async function submit(urls) {
  if (!urls.length) return 'لا توجد صفحات للإرسال';
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls })
  });
  // 200 = مقبول، 202 = مقبول والتحقق من المفتاح جارٍ
  return `IndexNow: ${r.status} (${urls.length} رابط)`;
}

module.exports = { submit, HOST };

if (require.main === module) {
  const args = process.argv.slice(2);
  const urls = args[0] === '--all'
    ? [...fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
    : args.map(p => `https://${HOST}${p}`);
  submit(urls).then(console.log).catch(e => { console.error('IndexNow:', e.message); process.exitCode = 1; });
}
