/**
 * نشر الموقع على Hostinger عبر SSH
 *   npm run deploy:check   يعرض ما سيتغير على السيرفر دون رفع أي شيء
 *   npm run deploy         يفحص الموقع، يأخذ نسخة احتياطية على السيرفر، ثم يرفع الملفات المتغيرة فقط
 *
 * - الاتصال باسم "nadarclean" المعرّف في ~/.ssh/config (لا توجد أي بيانات دخول في هذا الملف)
 * - لا يحذف أي ملف من السيرفر
 * - ملفات التطوير (scripts, drafts, package.json, README...) لا تُرفع
 * - النسخ الاحتياطية: ~/backups/nadarclean على السيرفر (آخر 10)
 */
const { spawnSync, execFileSync } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DRY = process.argv.includes('--check');
const HOST = 'nadarclean';

const EXCLUDE = [
  /^node_modules\//, /^scripts\//, /^drafts\//, /^\.git/, /^\.claude\//, /^\.vscode\//,
  /^README\.md$/, /^package(-lock)?\.json$/, /^tailwind\.config\.js$/, /^vercel\.json$/, /^_redirects$/,
  /^assets\/css\/input\.css$/
];

function fail(msg) { console.error('توقف النشر: ' + msg); process.exit(1); }

// 1) لا ننشر موقعاً فيه أخطاء
for (const check of ['test-site.js', 'audit-links.js', 'validate-schema.js']) {
  const r = spawnSync(process.execPath, [path.join(__dirname, check)], { cwd: ROOT, encoding: 'utf8' });
  if (r.status !== 0 || !/✅/.test(r.stdout)) fail(`فشل فحص ${check}\n${(r.stdout || '').split('\n').slice(-15).join('\n')}`);
}

// 2) قائمة ملفات الموقع
const files = execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').filter(f => f && !EXCLUDE.some(re => re.test(f)) && require('fs').existsSync(path.join(ROOT, f)));
for (const must of ['index.html', '.htaccess', 'sitemap.xml', 'robots.txt', 'assets/css/style.css', 'google855365efd604aa02.html']) {
  if (!files.includes(must)) fail(`ملف أساسي ناقص: ${must}`);
}

// 3) رفع إلى مجلد مؤقت، ثم نسخة احتياطية، ثم نقل المتغير فقط
const tar = spawnSync('tar', ['-cf', '-', '-T', '-'], { cwd: ROOT, input: files.join('\n'), maxBuffer: 1 << 28 });
if (tar.status !== 0) fail('تعذر تجهيز الملفات: ' + tar.stderr);

const remote = [
  'set -e',
  'S=$HOME/domains/nadarclean.com/public_html',
  'W=$HOME/deploy-tmp-nadarclean',
  'B=$HOME/backups/nadarclean',
  'test -f $S/index.html',
  'rm -rf $W',
  'mkdir -p $W $B',
  'tar -xf - -C $W',
  'test -s $W/index.html',
  ...(DRY ? [] : [
    'N=$B/$(date +%Y%m%d-%H%M%S).tar.gz',
    'tar -czf $N -C $S .',
    'echo BACKUP $N $(du -h $N | cut -f1)'
  ]),
  `rsync -rc ${DRY ? '-n ' : ''}--chmod=D755,F644 --out-format=%n $W/ $S/`,
  'rm -rf $W',
  ...(DRY ? [] : ['ls -1t $B/*.tar.gz | tail -n +11 | xargs -r rm -f'])
].join('; ');

const ssh = spawnSync('ssh', [HOST, remote], { input: tar.stdout, encoding: 'utf8', maxBuffer: 1 << 26 });
if (ssh.status !== 0) fail('خطأ في الاتصال أو الرفع:\n' + ssh.stderr);
const out = ssh.stdout.split('\n').filter(Boolean);
const changed = out.filter(l => !l.startsWith('BACKUP') && !l.endsWith('/'));
out.filter(l => l.startsWith('BACKUP')).forEach(l => console.log(l));
console.log(`${DRY ? 'سيتغير' : 'تم رفع'} ${changed.length} ملف من ${files.length}`);
changed.forEach(f => console.log('  ' + f));

// 4) إبلاغ Bing وغيره بالصفحات المتغيرة (لا يؤثر فشله على النشر)
if (!DRY) {
  const { submit, HOST: DOMAIN } = require('./indexnow');
  const pages = changed.filter(f => /(^|\/)index\.html$/.test(f)).map(f => `https://${DOMAIN}/${f.replace(/index\.html$/, '')}`);
  submit(pages).then(console.log).catch(e => console.warn('IndexNow: ' + e.message));
}
