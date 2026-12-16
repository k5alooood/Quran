#!/usr/bin/env node

/**
 * Scheduled & on-demand Telegram channel publisher for @Quran_Live24h.
 * Uses native Node.js fetch (Node 20+) with zero external dependencies.
 */

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN?.trim();
const CHAT_ID = process.env.TELEGRAM_CHAT_ID?.trim() || '@Quran_Live24h';
const MINI_APP_URL = 'https://t.me/Quran_Live24h_bot/app';
const SLOT = (process.env.TELEGRAM_POST_SLOT || process.argv[2] || 'morning').trim();

if (!BOT_TOKEN) {
  console.error('Error: TELEGRAM_BOT_TOKEN environment variable is not set.');
  console.error('Add it in GitHub: Settings -> Secrets and variables -> Actions -> TELEGRAM_BOT_TOKEN');
  process.exit(1);
}

const POSTS = {
  morning: [
    [
      '☀️ <b>أصبحنا وأصبح الملك لله</b>',
      '',
      '«اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ»',
      '',
      'ابدأ يومك بأذكار الصباح والاستماع لإذاعات القرآن الكريم مباشرةً 👇',
    ].join('\n'),
    [
      '🌅 <b>صباحٌ عامرٌ بذكر الله</b>',
      '',
      '«أَصْبَحْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ ﷺ»',
      '',
      'افتح التطبيق لقراءة أذكار الصباح ومتابعة مواقيت الصلاة 👇',
    ].join('\n'),
    [
      '🌿 <b>بداية يومٍ مباركة</b>',
      '',
      '«اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا»',
      '',
      'استمع الآن لإذاعة القرآن الكريم أو اختر تلاوتك المفضلة 👇',
    ].join('\n'),
  ],

  evening: [
    [
      '🌇 <b>أمسينا وأمسى الملك لله</b>',
      '',
      '«اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ»',
      '',
      'حافظ على أذكار المساء واستمع للقرآن الكريم 👇',
    ].join('\n'),
    [
      '✨ <b>أذكار المساء حصنُ المسلم</b>',
      '',
      '«أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ» (ثلاث مرات)',
      '',
      'تصفح أذكار المساء والسبحة الإلكترونية داخل التطبيق 👇',
    ].join('\n'),
    [
      '🕌 <b>سكينة المساء</b>',
      '',
      '«حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ» (سبع مرات)',
      '',
      'افتح تطبيق القرآن الكريم مباشر الآن 👇',
    ].join('\n'),
  ],

  night: [
    [
      '🌙 <b>وردُ قبل النوم</b>',
      '',
      '«بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ»',
      '',
      'استمع لتلاوة هادئة قبل النوم من داخل التطبيق 👇',
    ].join('\n'),
    [
      '📖 <b>لا تنسَ وردك الليلي</b>',
      '',
      'آية الكرسي وخواتيم سورة البقرة والمعوذات نورٌ وحفظٌ للمؤمن قبل منامه.',
      '',
      'اختر القارئ والسورة أو استمع للبث المباشر 👇',
    ].join('\n'),
  ],

  friday: [
    [
      '🕌 <b>جمعةٌ مباركة — أكثروا من الصلاة على النبي ﷺ</b>',
      '',
      '«إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا»',
      '',
      'لا تنسَ قراءة أو سماع <b>سورة الكهف</b>، وتحرَّ ساعة الاستجابة 🤲',
    ].join('\n'),
    [
      '✨ <b>سنن يوم الجمعة</b>',
      '',
      '• الاغتسال والتطيّب والتبكير إلى الصلاة\n• قراءة أو الاستماع لسورة الكهف\n• الإكثار من الصلاة على النبي ﷺ والدعاء في آخر ساعة من العصر',
      '',
      'استمع لسورة الكهف أو افتح التطبيق الآن 👇',
    ].join('\n'),
  ],

  promo: [
    [
      '📻 <b>القرآن الكريم مباشر — رفيقك اليومي للعبادة</b>',
      '',
      '• أكثر من 41 إذاعة قرآنية مباشرة من مصر والعالم\n• تلاوات كاملة بأصوات كبار القراء مع إمكانية التحميل\n• مواقيت الصلاة الدقيقة واتجاه القبلة\n• أذكار الصباح والمساء والسبحة الإلكترونية',
      '',
      'افتح التطبيق مباشرةً داخل تيليجرام 👇',
    ].join('\n'),
  ],
};

function getDayOfYear(date) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 0));
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / 86_400_000);
}

const pool = POSTS[SLOT];
if (!pool || pool.length === 0) {
  console.error(`Unknown post slot "${SLOT}". Valid slots: ${Object.keys(POSTS).join(', ')}`);
  process.exit(1);
}

const index = getDayOfYear(new Date()) % pool.length;
const text = pool[index];

async function publish() {
  const endpoint = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      chat_id: CHAT_ID,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      reply_markup: {
        inline_keyboard: [[{ text: '📱 افتح التطبيق', url: MINI_APP_URL }]],
      },
    }),
  });

  const data = await response.json();
  if (!response.ok || !data.ok) {
    console.error('Telegram API error:', JSON.stringify(data));
    process.exit(1);
  }

  console.log(`Published "${SLOT}" post (#${index + 1}) to ${CHAT_ID}. message_id=${data.result.message_id}`);
}

publish().catch((err) => {
  console.error('Failed to publish Telegram post:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
