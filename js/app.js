/* القرآن الكريم مباشر — app.js v25 (namespaced في IIFE لمنع تسريب المتغيرات العامة؛ المنطق والوظائف مطابقة لـ v24 تمامًا) */
'use strict';
(function(){

/* ═══════════════════════════════════════════
   STATIONS — v6 exact URLs
═══════════════════════════════════════════ */
var STATIONS=[
  {id:'eg', name:'إذاعة القرآن الكريم القاهرة', cat:'رسمية', country:'🇪🇬', url:'https://stream.radiojar.com/8s5u5tpdtwzuv', bk:'https://n8.radiojar.com/8s5u5tpdtwzuv'},
  {id:'shj', name:'إذاعة القرآن الكريم الشارقة', cat:'رسمية', country:'🇦🇪', url:'https://l3.itworkscdn.net/smcquranlive/quranradiolive/icecast.audio', bk:'https://live.kwikmotion.com/smcquranlive/quranradiolive/playlist.m3u8'},
  {id:'sau', name:'إذاعة القرآن الكريم السعودية', cat:'رسمية', country:'🇸🇦', url:'https://live.kwikmotion.com/sbrksaquranradiolive/ksaquranradio/playlist.m3u8', bk:'https://stream.radiojar.com/0tpy1h0kxtzuv', bk2:'https://n8.radiojar.com/0tpy1h0kxtzuv'},
  {id:'ksa', name:'بث الحرم المكي', cat:'رسمية', country:'🇸🇦', url:'https://win.holol.com/live/quran/playlist.m3u8', bk:'https://stream.radiojar.com/0tpy1h0kxtzuv', bk2:'https://live.kwikmotion.com/sbrksaquranradiolive/ksaquranradio/playlist.m3u8'},
  {id:'ksa2', name:'بث الحرم المدني', cat:'رسمية', country:'🇸🇦', url:'https://win.holol.com/live/sunnah/playlist.m3u8', bk:'https://stream.radiojar.com/0tpy1h0kxtzuv', bk2:'https://live.kwikmotion.com/sbrksaquranradiolive/ksaquranradio/playlist.m3u8'},
  {id:'qa1', name:'إذاعة القرآن الكريم الدوحة', cat:'رسمية', country:'🇶🇦', url:'https://live.kwikmotion.com/qmcquranradiolive/quranradio/playlist.m3u8', bk:'https://live.kwikmotion.com/qmcquranradio2live/quranradio2/playlist.m3u8'},
  {id:'qa2', name:'إذاعة القرآن الكريم الدوحة ٢', cat:'رسمية', country:'🇶🇦', url:'https://live.kwikmotion.com/qmcquranradio2live/quranradio2/playlist.m3u8', bk:'https://live.kwikmotion.com/qmcquranradiolive/quranradio/playlist.m3u8'},
  {id:'tafs', name:'إذاعة التفسير', cat:'رسمية', country:'📚', url:'https://backup.qurango.net/radio/tafseer', bk:'https://qurango.net/radio/tafseer'},
  {id:'ruq', name:'إذاعة الرقية', cat:'رسمية', country:'🛡️', url:'https://backup.qurango.net/radio/roqiah', bk:'https://qurango.net/radio/roqiah'},
  {id:'basit', name:'عبد الباسط — مجوّد', cat:'قراء', country:'🇪🇬', url:'https://backup.qurango.net/radio/abdulbasit_abdulsamad_mojawwad', bk:'https://qurango.net/radio/abdulbasit_abdulsamad_mojawwad'},
  {id:'basit2', name:'عبد الباسط — مرتل', cat:'قراء', country:'🇪🇬', url:'https://backup.qurango.net/radio/abdulbasit_abdulsamad', bk:'https://qurango.net/radio/abdulbasit_abdulsamad'},
  {id:'husr', name:'محمود خليل الحصري', cat:'قراء', country:'🇪🇬', url:'https://backup.qurango.net/radio/mahmoud_khalil_alhussary', bk:'https://qurango.net/radio/mahmoud_khalil_alhussary'},
  {id:'minsh', name:'محمد صديق المنشاوي', cat:'قراء', country:'🇪🇬', url:'https://backup.qurango.net/radio/mohammed_siddiq_alminshawi', bk:'https://qurango.net/radio/mohammed_siddiq_alminshawi'},
  {id:'mustafa', name:'مصطفى إسماعيل', cat:'قراء', country:'🇪🇬', url:'https://backup.qurango.net/radio/mustafa_ismail', bk:'https://qurango.net/radio/mustafa_ismail'},
  {id:'banna', name:'محمود علي البنا', cat:'قراء', country:'🇪🇬', url:'https://backup.qurango.net/radio/mahmoud_ali__albanna', bk:'https://qurango.net/radio/mahmoud_ali__albanna'},
  {id:'tablawi', name:'محمد الطبلاوي', cat:'قراء', country:'🇪🇬', url:'https://backup.qurango.net/radio/mohammad_altablaway', bk:'https://qurango.net/radio/mohammad_altablaway'},
  {id:'jibreel', name:'محمد جبريل', cat:'قراء', country:'🇪🇬', url:'https://backup.qurango.net/radio/mohammed_jibreel', bk:'https://qurango.net/radio/mohammed_jibreel'},
  {id:'naina', name:'أحمد نعينع', cat:'قراء', country:'🇪🇬', url:'https://backup.qurango.net/radio/ahmad_nauina', bk:'https://qurango.net/radio/ahmad_nauina'},
  {id:'afs', name:'مشاري العفاسي', cat:'قراء', country:'🇰🇼', url:'https://backup.qurango.net/radio/mishary_alafasi', bk:'https://qurango.net/radio/mishary_alafasi'},
  {id:'mazrouei', name:'ياسر المزروعي — يعقوب', cat:'قراء', country:'🇰🇼', url:'https://backup.qurango.net/radio/yasser_almazroyee', bk:'https://qurango.net/radio/yasser_almazroyee'},
  {id:'sds', name:'عبد الرحمن السديس', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/abdulrahman_alsudaes', bk:'https://qurango.net/radio/abdulrahman_alsudaes'},
  {id:'shur', name:'سعود الشريم', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/saud_alshuraim', bk:'https://qurango.net/radio/saud_alshuraim'},
  {id:'maher', name:'ماهر المعيقلي', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/maher', bk:'https://qurango.net/radio/maher'},
  {id:'saad', name:'سعد الغامدي', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/saad_alghamdi', bk:'https://qurango.net/radio/saad_alghamdi'},
  {id:'yasser', name:'ياسر الدوسري', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/yasser_aldosari', bk:'https://qurango.net/radio/yasser_aldosari'},
  {id:'qatami', name:'ناصر القطامي', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/nasser_alqatami', bk:'https://qurango.net/radio/nasser_alqatami'},
  {id:'ajm', name:'أحمد العجمي', cat:'قراء', country:'🇰🇼', url:'https://backup.qurango.net/radio/ahmad_alajmy', bk:'https://qurango.net/radio/ahmad_alajmy'},
  {id:'hudhaifi', name:'علي الحذيفي', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/ali_alhuthaifi', bk:'https://qurango.net/radio/ali_alhuthaifi'},
  {id:'juhani', name:'عبد الله الجهني', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/abdullah_aljohany', bk:'https://qurango.net/radio/abdullah_aljohany'},
  {id:'qasim', name:'عبد المحسن القاسم', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/abdulmohsen_alqasim', bk:'https://qurango.net/radio/abdulmohsen_alqasim'},
  {id:'luhaidan', name:'محمد اللحيدان', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/mohammed_allohaidan', bk:'https://qurango.net/radio/mohammed_allohaidan'},
  {id:'ayyub', name:'محمد أيوب', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/mohammed_ayyub', bk:'https://qurango.net/radio/mohammed_ayyub'},
  {id:'fares', name:'فارس عباد', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/fares_abbad', bk:'https://qurango.net/radio/fares_abbad'},
  {id:'shatri', name:'أبو بكر الشاطري', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/shaik_abu_bakr_al_shatri', bk:'https://qurango.net/radio/shaik_abu_bakr_al_shatri'},
  {id:'abkar', name:'إدريس أبكر', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/idrees_abkr', bk:'https://qurango.net/radio/idrees_abkr'},
  {id:'jaber', name:'علي جابر', cat:'قراء', country:'🇸🇦', url:'https://backup.qurango.net/radio/ali_jaber', bk:'https://qurango.net/radio/ali_jaber'},
  {id:'bukhatir', name:'صلاح بو خاطر', cat:'قراء', country:'🇦🇪', url:'https://backup.qurango.net/radio/slaah_bukhatir', bk:'https://qurango.net/radio/slaah_bukhatir'},
  {id:'tunaiji', name:'خليفة الطنيجي', cat:'قراء', country:'🇦🇪', url:'https://backup.qurango.net/radio/khalifa_altunaiji', bk:'https://qurango.net/radio/khalifa_altunaiji'},
  {id:'qazabri', name:'عمر القزابري — ورش', cat:'قراء', country:'🇲🇦', url:'https://backup.qurango.net/radio/omar_alqazabri', bk:'https://qurango.net/radio/omar_alqazabri'},
  {id:'kouchi', name:'العيون الكوشي — ورش', cat:'قراء', country:'🇲🇦', url:'https://backup.qurango.net/radio/aloyoon_alkoshi', bk:'https://qurango.net/radio/aloyoon_alkoshi'},
  {id:'zain', name:'الزين محمد أحمد', cat:'قراء', country:'🇸🇩', url:'https://backup.qurango.net/radio/alzain_mohammad_ahmad', bk:'https://qurango.net/radio/alzain_mohammad_ahmad'}
];

/* ═══════════════════════════════════════════
   AZKAR
═══════════════════════════════════════════ */
var AZKAR={
  morning:[
    {t:'﴿ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ﴾\n(آية الكرسي)',tr:'من قرأها حين يُصبح أُجير من الشيطان حتى يُمسي',n:1},
    {t:'﴿ قُلْ هُوَ اللَّهُ أَحَدٌ ﴾ وَالْمُعَوِّذَتَيْن',tr:'من قرأهن حين يُصبح وحين يُمسي كفتهُ من كل شيء — رواه أبو داود',n:3},
    {t:'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ،\nلَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ،\nلَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',tr:'رواه مسلم',n:1},
    {t:'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا،\nوَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ',tr:'رواه أبو داود والترمذي',n:1},
    {t:'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ،\nخَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ',tr:'سيد الاستغفار — رواه البخاري',n:1},
    {t:'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',tr:'من قالها مئة مرة حُطَّت عنه خطاياه — متفق عليه',n:100},
    {t:'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ،\nلَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',tr:'عشر مرات صباحاً — رواه النسائي',n:10},
    {t:'اللَّهُمَّ عَافِنِي فِي بَدَنِي،\nاللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي',tr:'رواه أبو داود وصححه الألباني',n:3},
    {t:'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ،\nعَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',tr:'من قالها سبعاً كفاه الله ما أهمه — رواه أبو داود',n:7},
    {t:'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ\nفِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',tr:'رواه أبو داود والترمذي',n:3},
    {t:'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',tr:'من صلى عليّ مرة صلى الله عليه بها عشراً — رواه مسلم',n:10}
  ],
  evening:[
    {t:'﴿ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ﴾\n(آية الكرسي)',tr:'من قرأها حين يُمسي أُجير من الشيطان حتى يُصبح',n:1},
    {t:'﴿ قُلْ هُوَ اللَّهُ أَحَدٌ ﴾ وَالْمُعَوِّذَتَيْن',tr:'من قرأهن حين يُمسي وحين يُصبح كفتهُ من كل شيء — رواه أبو داود',n:3},
    {t:'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ،\nلَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ،\nلَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',tr:'رواه مسلم',n:1},
    {t:'اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا،\nوَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ',tr:'رواه أبو داود والترمذي',n:1},
    {t:'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ،\nخَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ',tr:'سيد الاستغفار — رواه البخاري',n:1},
    {t:'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',tr:'من قالها مئة مرة حُطَّت عنه خطاياه — متفق عليه',n:100},
    {t:'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ\nمِنْ شَرِّ مَا خَلَقَ',tr:'من قالها ثلاثاً لم يضره حمة تلك الليلة — رواه مسلم',n:3},
    {t:'اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ وَأُشْهِدُ حَمَلَةَ عَرْشِكَ\nوَمَلَائِكَتَكَ وَجَمِيعَ خَلْقِكَ\nأَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ',tr:'رواه أبو داود وصححه الألباني',n:4},
    {t:'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ\nفِي الدُّنْيَا وَالآخِرَةِ',tr:'رواه ابن ماجه وأبو داود',n:1},
    {t:'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',tr:'من صلى عليّ مرة صلى الله عليه بها عشراً — رواه مسلم',n:10}
  ]
};

/* ═══════════════════════════════════════════
   CONSTANTS & STATE — v6 exact
═══════════════════════════════════════════ */
var MILESTONES={33:'سُبْحَانَ اللَّهِ ٣٣',66:'الْحَمْدُ لِلَّهِ ٦٦',99:'اللَّهُ أَكْبَرُ ٩٩ ✦',100:'تَمَّتْ المئة 🌟',1000:'ألف تسبيحة ✦✦'};
var TB_TARGETS=[33,66,99,100,1000];
var TB_CIRC=2*Math.PI*82;
var CATS=['الكل','المفضلة','رسمية','قراء'];
var AR='٠١٢٣٤٥٦٧٨٩';

/* — audio: المتغير المباشر كما في v6 — */
var audio=document.getElementById('audioEl');
var hlsInst=null;
var isPlaying=false,isLoading=false,muted=false,vol=80,theme='dark',themeMode='manual';
var currentSt=null,retryCount=0,usingBk=false,bkTier=0,wantPlaying=false,bgRetryTmr=null,bnavCtl=null;
var playSessionId=0,activeStreamUrl='',streamStartMs=0,activeCandidates=[],candidateIdx=0;
var retryTmr=null,stallTmr=null,silenceTmr=null,tbFlashTmr=null;
var fadeTimer=null,statusTimer=null;
var focusOn=false,ignSrc=false;
var activeCat='الكل',favIds=new Set();
var stSearchQuery='';
var ST_CAP=5,stShowAll=false,stTotal=0; /* v5.6: على الجوال تُعرض أول ٥ إذاعات ثم «عرض الكل» (الإخفاء بـCSS فقط؛ العناصر تبقى في الـDOM) */
var tbCount=0,tbTarget=99;
var azProg={morning:{},evening:{}};
var isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var MAX_RETRY=4,RETRY_DELAY=3000,STALL_TO=15000,SILENCE_TO=20000,BG_RETRY_DELAY=20000;
var calInterval=null;

/* ═══════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════ */
function toAr(n){return String(n).replace(/\d/g,function(d){return AR[+d]})}
function g(id){return document.getElementById(id)}
function ls(k,v){try{localStorage.setItem(k,String(v))}catch(e){}}
function lg(k){try{return localStorage.getItem(k)}catch(e){return null}}
function h(el,hide){if(el){if(hide)el.classList.add('hidden');else el.classList.remove('hidden')}}
/* v28: تأخير بسيط (debounce) — يمنع إعادة رسم القوائم مع كل ضغطة زر أثناء الكتابة
   السريعة في خانات البحث؛ يحسّن الاستجابة فعليًا على القوائم الطويلة والأجهزة الأبطأ */
function debounce(fn,wait){var t;return function(){var ctx=this,args=arguments;clearTimeout(t);t=setTimeout(function(){fn.apply(ctx,args);},wait);};}

/* ═══════════════════════════════════════════
   ELEMENT REFS
═══════════════════════════════════════════ */
var EL={
  html:document.documentElement,
  npCard:g('npCard'),npSlab:g('npSlab'),npStation:g('npStation'),npTitle:g('npTitle'),
  viz:g('viz'),spwrap:g('spwrap'),ewrap:g('ewrap'),emsg:g('emsg'),rbtn:g('rbtn'),
  strow:g('strow'),sttxt:g('sttxt'),
  pbtn:g('pbtn'),mbtn:g('mbtn'),fpbtn:g('fpbtn'),miniPrevBtn:g('miniPrevBtn'),miniNextBtn:g('miniNextBtn'),
  mini:g('mini'),miniTitle:g('miniTitle'),miniSt:g('miniSt'),
  fst:g('fst'),fdiv:g('fdiv'),fexit:g('fexit'),focusbtn:g('focusbtn'),
  sharebtn:g('sharebtn'),thbtn:g('thbtn'),thbtnLabel:g('thbtnLabel'),dThemeBtn:g('dThemeBtn'),
  menuBtn:g('menuBtn'),appMenu:g('appMenu'),
  vrow:g('vrow'),mutebtn:g('mutebtn'),vslider:g('vslider'),vpct:g('vpct'),
  catPills:g('catPills'),stList:g('stList'),stMore:g('stMore'),stSearch:g('stSearch'),favList:g('favList'),
  tbTap:g('tbTap'),tbRst:g('tbRst'),tbNum:g('tbNum'),tbArc:g('tbArc'),
  tbFill:g('tbFill'),tbMile:g('tbMile'),tbTargetBtn:g('tbTargetBtn'),tbTargetNum:g('tbTargetNum'),
  tbFlash:g('tbFlash'),tbFlashMsg:g('tbFlashMsg'),
  ml:g('ml'),el:g('el'),
  ftrStatus:g('ftrStatus'),ftrMsg:g('ftrMsg'),
  calHijri:g('calHijri'),calGreg:g('calGreg'),calDay:g('calDay'),
  themeColorMeta:g('themeColorMeta')
};

/* ═══════════════════════════════════════════
   INIT
═══════════════════════════════════════════ */
function init(){
  loadPrefs();
  updateCalendar();
  calInterval=setInterval(updateCalendar,3600000);
  renderCatSelect();
  renderStations();
  renderFavorites();
  bindAudio();
  bindUI();
  setupObserver();
  bnavCtl=setupBnav();
  buildAzkar('morning');
  buildAzkar('evening');
  drawTasbeeh(false);
  updateTargetBadge();
  setupMediaSession();
  checkOnline();
  handleDeepLinks();
  window.addEventListener('online',function(){
    setStatus('ok','تم استعادة الاتصال بالإنترنت');
    if(wantPlaying && !isPlaying && currentSt){retryCount=0;setStatus('warn','إعادة الاتصال بالبث...');startAudio();}
  });
  window.addEventListener('offline',function(){
    setStatus('err','لا يوجد اتصال بالإنترنت');
    var keepWanting=wantPlaying;
    stop();
    wantPlaying=keepWanting;
  });
  /* v5: تم دمج طلب تثبيت PWA بالكامل في pwa-install.js — نظام واحد فقط بدل نظامين متنافسين */
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){clearTimeout(silenceTmr);silenceTmr=null;}
    else{if(isPlaying&&!audio.paused)resetSilence();}
  });
  if(isIOS){if(EL.vrow)EL.vrow.style.display='none';}
  else{if(EL.vslider){EL.vslider.style.setProperty('--val',vol+'%');drawVol();}}
  audio.setAttribute('playsinline','');
  audio.setAttribute('playsinline','');
  audio.setAttribute('webkit-playsinline','');
}

/* ═══════════════════════════════════════════
   CALENDAR
═══════════════════════════════════════════ */
var DAYS=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function updateCalendar(){
  var now=new Date();
  if(EL.calGreg)EL.calGreg.textContent=toAr(now.getDate())+' '+MONTHS[now.getMonth()]+' '+toAr(now.getFullYear());
  if(EL.calDay)EL.calDay.textContent=DAYS[now.getDay()];
  if(EL.calHijri){
    try{EL.calHijri.textContent=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).format(now);}
    catch(e){var h2=gregorianToHijri(now.getFullYear(),now.getMonth()+1,now.getDate());EL.calHijri.textContent=h2.d+' '+['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'][h2.m-1]+' '+h2.y+' هـ';}
  }
}
function gregorianToHijri(y,m,d){
  var jd=Math.floor((1461*(y+4800+Math.floor((m-14)/12)))/4)+Math.floor((367*(m-2-12*Math.floor((m-14)/12)))/12)-Math.floor((3*Math.floor((y+4900+Math.floor((m-14)/12))/100))/4)+d-32075;
  var l=jd-1948440+10632,n=Math.floor((l-1)/10631),ll=l-10631*n+354;
  var j=(Math.floor((10985-ll)/5316))*(Math.floor((50*ll)/17719))+(Math.floor(ll/5670))*(Math.floor((43*ll)/15238));
  ll=ll-(Math.floor((30-j)/15))*(Math.floor((17719*j)/50))-(Math.floor(j/16))*(Math.floor((15238*j)/43))+29;
  return{y:30*n+j-29,m:Math.floor((24*ll)/709),d:ll-Math.floor((709*Math.floor((24*ll)/709))/24)};
}

/* ═══════════════════════════════════════════
   STATUS
═══════════════════════════════════════════ */
function setStatus(type,msg,autohide){
  if(autohide===undefined)autohide=true;
  if(EL.ftrStatus){EL.ftrStatus.className='ftr-status show '+type;}
  if(EL.ftrMsg)EL.ftrMsg.textContent=msg;
  clearTimeout(statusTimer);
  if(autohide)statusTimer=setTimeout(function(){if(EL.ftrStatus)EL.ftrStatus.classList.remove('show')},5000);
}

/* ═══════════════════════════════════════════
   PREFS
═══════════════════════════════════════════ */
function loadPrefs(){
  var sv=parseInt(lg('qr_vol'),10);if(!isNaN(sv))vol=Math.max(0,Math.min(100,sv));
  muted=lg('qr_muted')==='1';
  themeMode=lg('qr_theme_mode');
  if(themeMode!=='system'&&themeMode!=='manual')themeMode=lg('qr_theme')?'manual':'system';
  if(themeMode==='system'&&window.matchMedia){
    var mq=window.matchMedia('(prefers-color-scheme: dark)');
    theme=mq.matches?'dark':'light';
    if(mq.addEventListener)mq.addEventListener('change',function(e){if(themeMode==='system')applyTheme(e.matches?'dark':'light',false);});
  }else{
    var savedTheme=lg('qr_theme');
    theme=(savedTheme==='light'||savedTheme==='dark')?savedTheme:'dark';
  }
  tbCount=Math.max(0,parseInt(lg('qr_tb'),10)||0);
  tbTarget=parseInt(lg('qr_tgt'),10);if(!(tbTarget>0&&tbTarget<=100000))tbTarget=99;
  var fav=lg('qr_favs');if(fav){try{var fa=JSON.parse(fav);if(Array.isArray(fa))favIds=new Set(fa.filter(function(x){return typeof x==='string'}))}catch(e){}}
  var ap=lg('qr_azprog');if(ap){try{azProg=JSON.parse(ap)}catch(e){azProg=null}}
  if(!azProg||typeof azProg!=='object'||Array.isArray(azProg))azProg={morning:{},evening:{}};
  if(!azProg.morning||typeof azProg.morning!=='object')azProg.morning={};if(!azProg.evening||typeof azProg.evening!=='object')azProg.evening={};
  /* تصفير تلقائي يومي: إن تغيّر التاريخ منذ آخر زيارة، تُصفَّر أذكار الصباح/المساء */
  var today=new Date();
  var todayStr=today.getFullYear()+'-'+(today.getMonth()+1)+'-'+today.getDate();
  var lastDate=lg('qr_azdate');
  if(lastDate&&lastDate!==todayStr){azProg={morning:{},evening:{}};saveAzProg();}
  ls('qr_azdate',todayStr);
  var lastId=lg('qr_last');if(lastId){var s=STATIONS.find(function(x){return x.id===lastId});if(s)currentSt=s;}
  audio.volume=vol/100;audio.muted=muted;
  if(EL.vslider)EL.vslider.value=vol;
  applyTheme(theme,false);
  if(currentSt){
    if(EL.npStation)EL.npStation.textContent='آخر استماع';
    if(EL.npTitle)EL.npTitle.textContent=currentSt.name;
    if(EL.miniTitle)EL.miniTitle.textContent=currentSt.name;
  }
}
function saveFavs(){ls('qr_favs',JSON.stringify(Array.from(favIds)))}
function saveAzProg(){ls('qr_azprog',JSON.stringify(azProg))}
function applyTheme(t,save){
  if(t!=='dark'&&t!=='light')t='dark';
  theme=t;EL.html.setAttribute('data-theme',t);
  /* v5.8: القيمة من --meta-theme-color في CSS (مصدر واحد)، والاحتياط القيم القديمة؛ تُحدَّث كل وسوم theme-color
     (الوسوم ذات media تعطي لونًا أوليًا حسب النظام قبل تشغيل JS، ثم نوحّدها على الثيم الفعلي حتى لا يتعارض الاختيار اليدوي) */
  var tc=(getComputedStyle(EL.html).getPropertyValue('--meta-theme-color')||'').trim()||(t==='dark'?'#0e0d0a':'#f0f1ee');
  document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute('content',tc);});
  /* عنوان عنصر القائمة يصف الإجراء القادم: في الوضع الداكن يظهر "الوضع الفاتح" والعكس */
  if(EL.thbtnLabel)EL.thbtnLabel.textContent=t==='dark'?'الوضع الفاتح':'الوضع الداكن';
  if(EL.thbtn)EL.thbtn.setAttribute('aria-pressed',t==='light'?'true':'false');
  if(EL.dThemeBtn)EL.dThemeBtn.setAttribute('aria-pressed',t==='light'?'true':'false');
  if(save){themeMode='manual';ls('qr_theme_mode','manual');ls('qr_theme',t);}
  syncSettingsThemeUI();
}
function setThemeMode(mode){
  themeMode=mode;ls('qr_theme_mode',mode);
  if(mode==='system'){
    try{localStorage.removeItem('qr_theme');}catch(e){}
    var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');
    applyTheme((mq&&mq.matches)?'dark':'light',false);
  }else{
    syncSettingsThemeUI();
  }
}
function syncSettingsThemeUI(){
  if(!EL.stgThemeBtns)return;
  EL.stgThemeBtns.forEach(function(b){
    var m=b.dataset.mode;
    var active=(m==='system'&&themeMode==='system')||(m===theme&&themeMode==='manual');
    b.classList.toggle('active',active);
    b.setAttribute('aria-pressed',active?'true':'false');
  });
}

/* ═══════════════════════════════════════════
   STATIONS — custom pill filter
═══════════════════════════════════════════ */
var catBtns=[]; /* مراجع أزرار التصفية: تُبنى مرة واحدة ثم تُحدَّث حالتها فقط، فلا يضيع تركيز لوحة المفاتيح */
function renderCatSelect(){
  if(!EL.catPills)return;
  if(!catBtns.length){
    CATS.forEach(function(c){
      var btn=document.createElement('button');
      btn.type='button';btn.className='cat-pill';
      btn.textContent=c;btn.dataset.cat=c;
      EL.catPills.appendChild(btn);catBtns.push(btn);
    });
  }
  catBtns.forEach(function(btn){
    var active=btn.dataset.cat===activeCat;
    btn.classList.toggle('cat-pill--active',active);
    btn.setAttribute('aria-pressed',active?'true':'false'); /* أزرار تصفية وليست تبويبات (ARIA APG) */
  });
}
if(document.getElementById('catPills')){
  document.getElementById('catPills').addEventListener('click',function(e){
    var btn=e.target.closest('.cat-pill');if(!btn)return;
    activeCat=btn.dataset.cat;renderCatSelect();renderStations();
  });
}

function getStIcon(st){
  var svg=st.cat==='قراء'?
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3" fill="currentColor" fill-opacity=".14"/><path d="M19 10a7 7 0 0 1-14 0"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/></svg>':
    st.id==='tafs'||st.id==='ruq'?
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" fill="currentColor" fill-opacity=".1"/><circle cx="8" cy="14" r="3.5" fill="currentColor" fill-opacity=".15"/><line x1="14" y1="10" x2="19" y2="10"/><line x1="14" y1="13" x2="19" y2="13"/></svg>':
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M16.247 7.761a6 6 0 0 1 0 8.478m2.828-11.306a10 10 0 0 1 0 14.134m-14.15 0a10 10 0 0 1 0-14.134m2.828 11.306a6 6 0 0 1 0-8.478"/><circle cx="12" cy="12" r="2"/></svg>';
  return '<div class="st-icon st-icon--svg">'+svg+'</div>';
}

/* aria-current على بطاقة الإذاعة المختارة فقط */
function syncStCurrent(){
  document.querySelectorAll('.st-item .st-hit').forEach(function(h){
    if(h.parentNode.classList.contains('active'))h.setAttribute('aria-current','true');else h.removeAttribute('aria-current');
  });
}
function renderStationList(container,list,emptyMsg,cap){
  if(!container)return;
  if(!list.length){container.replaceChildren(SafeDOM.h('p',{class:'no-results',text:emptyMsg}));return;}
  container.replaceChildren();
  /* v5.9.2: لا نبني البطاقات المخفية (فوق الحدّ cap) حتى «عرض الكل» — كانت تُبنى كلها وتُخفى بـCSS، وبـ٤١ إذاعة صار ذلك أثقل ما في التحميل */
  (cap&&list.length>cap?list.slice(0,cap):list).forEach(function(st,idx){
    var isFav=favIds.has(st.id),isActive=currentSt&&currentSt.id===st.id,isPlay=isActive&&isPlaying;
    var div=document.createElement('div');
    div.className='st-item'+(isActive?' active':'')+(isPlay?' playing':'');
    div.setAttribute('role','listitem');div.setAttribute('data-id',st.id);div.setAttribute('data-cat',st.cat);
    div.style.animationDelay=(idx*30)+'ms';
    /* الأيقونات والمرئيات قوالب ثابتة؛ الاسم والتصنيف نصوص تُدرَج بـ textContent */
    div.appendChild(SafeDOM.tplc(getStIcon(st)));
    div.appendChild(SafeDOM.h('div',{class:'st-info'},[SafeDOM.h('div',{class:'st-name',text:st.name}),SafeDOM.h('span',{class:'st-badge',text:st.cat})]));
    div.appendChild(SafeDOM.tplc('<div class="st-eq"><span></span><span></span><span></span></div>'));
    var fav=SafeDOM.h('button',{class:'st-fav'+(isFav?' saved':''),attrs:{'data-id':st.id,'aria-label':isFav?'إزالة من المفضلة':'إضافة للمفضلة'}});
    fav.appendChild(SafeDOM.tplc('<svg viewBox="0 0 24 24" fill="'+(isFav?'currentColor':'none')+'" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'));
    div.appendChild(fav);
    var hit=document.createElement('button');hit.type='button';hit.className='st-hit';
    hit.setAttribute('aria-label','تشغيل '+st.name);if(isActive)hit.setAttribute('aria-current','true');
    div.insertBefore(hit,div.firstChild);
    div.addEventListener('click',function(e){if(e.target.closest('.st-fav'))return;playStation(st);});
    fav.addEventListener('click',function(e){e.stopPropagation();toggleFav(st.id,this);});
    container.appendChild(div);
  });
}
function renderFavorites(){
  if(!EL.favList)return;
  renderStationList(EL.favList,STATIONS.filter(function(s){return favIds.has(s.id);}),'لا توجد إذاعات في المفضلة بعد — اضغط أيقونة النجمة على أي إذاعة لإضافتها هنا');
}
function renderStations(){
  if(!EL.stList)return;
  var list=STATIONS;
  if(activeCat==='المفضلة')list=STATIONS.filter(function(s){return favIds.has(s.id)});
  else if(activeCat!=='الكل')list=STATIONS.filter(function(s){return s.cat===activeCat});
  if(stSearchQuery){
    var q=stSearchQuery.trim().toLowerCase();
    list=list.filter(function(s){return s.name.toLowerCase().indexOf(q)!==-1;});
  }
  renderStationList(EL.stList,list,(activeCat==='المفضلة'&&!stSearchQuery)?'لا توجد إذاعات في المفضلة بعد — اضغط أيقونة النجمة على أي إذاعة لإضافتها هنا':'لا توجد إذاعات مطابقة',(!stShowAll&&!stSearchQuery)?ST_CAP:0);
  stTotal=list.length;syncStMore();
}
function syncStMore(){
  if(!EL.stList)return;
  var needs=stTotal>ST_CAP&&!stSearchQuery;
  if(needs&&!stShowAll)EL.stList.setAttribute('data-capped','');else EL.stList.removeAttribute('data-capped');
  if(EL.stMore){
    EL.stMore.hidden=!needs;
    EL.stMore.textContent=stShowAll?'عرض أقل':'عرض الكل ('+toAr(stTotal)+' إذاعة) ▾';
    EL.stMore.setAttribute('aria-expanded',stShowAll?'true':'false');
  }
}
function toggleFav(id,btn){
  if(favIds.has(id)){favIds.delete(id);btn.classList.remove('saved');btn.setAttribute('aria-label','إضافة للمفضلة');btn.querySelector('svg').setAttribute('fill','none');}
  else{favIds.add(id);btn.classList.add('saved');btn.setAttribute('aria-label','إزالة من المفضلة');btn.querySelector('svg').setAttribute('fill','currentColor');}
  saveFavs();if(activeCat==='المفضلة')renderStations();
  renderFavorites();
}

/* ═══════════════════════════════════════════
   AUDIO ENGINE — v6 verbatim (audio variable)
═══════════════════════════════════════════ */
function fadeAudio(targetVol,duration,onDone){
  clearInterval(fadeTimer);
  var steps=30,interval=duration/steps,start=audio.volume,delta=(targetVol-start)/steps,step=0;
  fadeTimer=setInterval(function(){
    step++;audio.volume=Math.max(0,Math.min(1,start+delta*step));
    if(step>=steps){clearInterval(fadeTimer);audio.volume=targetVol;if(onDone)onDone();}
  },interval);
}

function playStation(st){
  if(!st)return;
  if(window.RecitationUI && window.RecitationUI.isPlaying && window.RecitationUI.isPlaying()){
    window.RecitationUI.pause();
  }
  document.querySelectorAll('.st-item').forEach(function(d){d.classList.remove('active','playing');});
  var targetEl=EL.stList?EL.stList.querySelector('[data-id="'+st.id+'"]'):null;
  if(targetEl){targetEl.classList.add('active');targetEl.scrollIntoView({behavior:'smooth',block:'nearest'});}
  syncStCurrent();
  currentSt=st;usingBk=false;bkTier=0;retryCount=0;wantPlaying=true;clearBgRetry();
  playSessionId++;var sid=playSessionId;
  activeCandidates=window.FailoverEngine?window.FailoverEngine.rankCandidates(st):[st.url,st.bk].filter(Boolean);
  candidateIdx=0;
  ls('qr_last',st.id);
  if(EL.npStation)EL.npStation.textContent=st.name;
  if(EL.npTitle)EL.npTitle.textContent=st.name;
  if(EL.miniTitle)EL.miniTitle.textContent=st.name;
  if(EL.npCard)EL.npCard.scrollIntoView({behavior:'smooth',block:'nearest'});
  updateMediaMeta(st);clearTmrs();ignSrc=true;
  var doSwitch=function(){
    if(sid!==playSessionId)return;
    if(hlsInst){hlsInst.destroy();hlsInst=null;}
    audio.pause();audio.removeAttribute('src');audio.load();audio.volume=0;
    loadUrl(activeCandidates[0]||st.url,sid);
  };
  if(isPlaying)fadeAudio(0,400,doSwitch);else doSwitch();
}

var HLS_MAX_INLINE_RECOVERY=3; /* v5: عدد محاولات التعافي الداخلية في hls.js قبل التصعيد لـ handleFail() (خادم احتياطي + توقف نهائي) */
var hlsNetworkRecoveries=0,hlsMediaRecoveries=0;
/* v26: تحميل مؤجَّل (lazy) لمكتبة hls.js — تُجلب من CDN أول مرة فعليًا تحتاجها إذاعة
   بصيغة HLS، مش لكل زائر بشكل غير مشروط زي الأول. حالة واحدة مشتركة تمنع أي تكرار
   لعملية التحميل لو اتنادت loadUrl أكتر من مرة قبل ما تخلص أول محاولة. */
var hlsScriptState='idle';var hlsWaiters=[];
function ensureHlsLib(cb){
  if(hlsScriptState==='ready'||hlsScriptState==='failed'){cb();return;}
  hlsWaiters.push(cb);
  if(hlsScriptState==='loading')return;
  hlsScriptState='loading';
  var s=document.createElement('script');
  s.src='vendor/hls.min.js';
  s.onload=function(){hlsScriptState='ready';hlsWaiters.forEach(function(fn){fn();});hlsWaiters=[];};
  s.onerror=function(){hlsScriptState='failed';window.__hlsLoadFailed=true;hlsWaiters.forEach(function(fn){fn();});hlsWaiters=[];};
  document.head.appendChild(s);
}
function loadUrl(url,sid){
  if(sid!=null&&sid!==playSessionId)return;
  if(window.FailoverEngine&&!window.FailoverEngine.isSafeStreamUrl(url)){handleFail();return;}
  activeStreamUrl=url;streamStartMs=Date.now();
  ignSrc=true;
  hlsNetworkRecoveries=0;hlsMediaRecoveries=0;
  if(url.indexOf('.m3u8')!==-1&&typeof Hls==='undefined'&&hlsScriptState!=='failed'){
    var capturedSid=sid!=null?sid:playSessionId;
    ensureHlsLib(function(){loadUrl(url,capturedSid);});
    return;
  }
  if(url.indexOf('.m3u8')!==-1&&typeof Hls!=='undefined'&&Hls.isSupported()){
    if(Hls.DefaultConfig){Hls.DefaultConfig.manifestLoadingTimeOut=6000;Hls.DefaultConfig.levelLoadingTimeOut=6000;}
    hlsInst=url.indexOf('kwikmotion.com')!==-1
      ?new Hls({enableWorker:false,lowLatencyMode:false,backBufferLength:90})
      :new Hls({enableWorker:true,lowLatencyMode:true,backBufferLength:90});
    hlsInst.loadSource(url);hlsInst.attachMedia(audio);
    hlsInst.on(Hls.Events.MANIFEST_PARSED,function(){ignSrc=false;startAudio();});
    hlsInst.on(Hls.Events.FRAG_LOADED,function(){hlsNetworkRecoveries=0;hlsMediaRecoveries=0;});
    hlsInst.on(Hls.Events.ERROR,function(ev,data){
      if(!data.fatal)return;
      /* v5: قبل كانت أخطاء الشبكة/الوسائط الحرجة تُعاد محاولتها إلى الأبد على نفس الرابط
         دون حد أقصى ودون تجربة الخادم الاحتياطي أبدًا. الآن: عدد محدود من محاولات التعافي
         الداخلية في hls.js نفسها، ثم تصعيد لنفس مسار handleFail() المستخدم لبقية الأخطاء
         (خادم احتياطي ثم إعادة محاولة تدريجية ثم توقف نهائي واضح للمستخدم). */
      if(data.type===Hls.ErrorTypes.NETWORK_ERROR){
        if(data.details==='manifestLoadError'||data.details==='manifestLoadTimeOut'){hlsNetworkRecoveries=HLS_MAX_INLINE_RECOVERY+1;}
        else{hlsNetworkRecoveries++;}
        if(hlsNetworkRecoveries<=HLS_MAX_INLINE_RECOVERY){hlsInst.startLoad();return;}
      } else if(data.type===Hls.ErrorTypes.MEDIA_ERROR){
        hlsMediaRecoveries++;
        if(hlsMediaRecoveries<=HLS_MAX_INLINE_RECOVERY){hlsInst.recoverMediaError();return;}
      }
      if(hlsInst){hlsInst.destroy();hlsInst=null;}
      handleFail();
    });
  } else if(url.indexOf('.m3u8')!==-1&&typeof Hls!=='undefined'&&Hls.isSupported()===false&&document.createElement('audio').canPlayType('application/vnd.apple.mpegurl')){
    audio.src=url;ignSrc=false;startAudio();
  } else {
    audio.src=url;ignSrc=false;startAudio();
  }
}

function bindAudio(){
  audio.addEventListener('play',function(){isLoading=true;render('loading');});
  audio.addEventListener('playing',function(){
    isPlaying=true;isLoading=false;retryCount=0;usingBk=false;bkTier=0;clearTmrs();clearBgRetry();
    if(window.FailoverEngine&&activeStreamUrl)window.FailoverEngine.recordSuccess(activeStreamUrl,Date.now()-streamStartMs);
    render('playing');setStatus('ok',currentSt?'يُبث الآن: '+currentSt.name:'جارٍ البث');
    if(!muted)fadeAudio(vol/100,500,null);
  });
  audio.addEventListener('pause',function(){if(ignSrc)return;isPlaying=false;isLoading=false;render('idle');});
  audio.addEventListener('waiting',function(){isLoading=true;render('loading');armStall();});
  audio.addEventListener('stalled',function(){if(isPlaying||isLoading){render('loading');armStall();}});
  audio.addEventListener('error',function(){if(ignSrc||hlsInst)return;handleFail();});
  audio.addEventListener('timeupdate',resetSilence);
}

function resetSilence(){
  if(document.hidden)return;
  clearTimeout(silenceTmr);
  if(!audio.paused&&isPlaying)silenceTmr=setTimeout(function(){if(!audio.paused&&isPlaying)handleFail();},SILENCE_TO);
}
function armStall(){clearTimeout(stallTmr);stallTmr=setTimeout(function(){if(!isPlaying&&isLoading)handleFail();},STALL_TO);}
function clearBgRetry(){if(bgRetryTmr){clearTimeout(bgRetryTmr);bgRetryTmr=null;}}
function scheduleBgRetry(){
  clearBgRetry();
  bgRetryTmr=setTimeout(function(){
    if(!wantPlaying||isPlaying)return;
    retryCount=0;
    startAudio();
  },BG_RETRY_DELAY);
}
function handleFail(){
  clearTmrs();
  if(window.FailoverEngine&&activeStreamUrl)window.FailoverEngine.recordFailure(activeStreamUrl);
  if(typeof navigator!=='undefined'&&navigator.onLine===false){
    isPlaying=false;isLoading=false;render('error');
    setStatus('err','لا يوجد اتصال بالإنترنت',false);
    return;
  }
  if(candidateIdx+1<activeCandidates.length){
    candidateIdx++;usingBk=true;bkTier=candidateIdx;
    setStatus('warn','جاري استعادة البث...');
    if(hlsInst){hlsInst.destroy();hlsInst=null;}
    audio.pause();audio.removeAttribute('src');audio.load();
    loadUrl(activeCandidates[candidateIdx],playSessionId);return;
  }
  if(!usingBk&&currentSt&&currentSt.bk&&currentSt.bk!==currentSt.url){
    usingBk=true;setStatus('warn','تبديل للخادم الاحتياطي...');
    if(hlsInst){hlsInst.destroy();hlsInst=null;}
    audio.pause();audio.removeAttribute('src');audio.load();
    loadUrl(currentSt.bk,playSessionId);return;
  }
  retryCount++;
  if(retryCount<=MAX_RETRY){
    var delay=window.FailoverEngine?window.FailoverEngine.nextRetryDelay(retryCount):RETRY_DELAY;
    setStatus('warn','جاري إعادة الاتصال... ('+retryCount+'/'+MAX_RETRY+')');
    var capturedSid=playSessionId;
    retryTmr=setTimeout(function(){
      if(!isPlaying&&wantPlaying&&capturedSid===playSessionId&&currentSt){
        var retryUrl=currentSt.url;
        if(retryUrl.indexOf('stream.radiojar.com')!==-1){
          retryUrl+=(retryUrl.indexOf('?')===-1?'?':'&')+'_='+Date.now();
        }
        loadUrl(retryUrl,capturedSid);
      }
    },delay);
  } else {
    isPlaying=false;isLoading=false;render('error');
    if(window.__hlsLoadFailed&&typeof Hls==='undefined'){
      setStatus('err','تعذّر تحميل مكتبة البث — تحقق من اتصالك أو جرّب لاحقاً',false);
    } else if(wantPlaying){
      setStatus('err','الإذاعة غير متاحة مؤقتاً — جاري المحاولة تلقائيًا',false);
      scheduleBgRetry();
    } else {
      setStatus('err','تعذّر الاتصال — تحقق من الإنترنت',false);
    }
  }
}
function manualRetry(){
  if(!currentSt)return;retryCount=0;usingBk=false;bkTier=0;
  playSessionId++;
  activeCandidates=window.FailoverEngine?window.FailoverEngine.rankCandidates(currentSt):[currentSt.url,currentSt.bk].filter(Boolean);
  candidateIdx=0;
  if(hlsInst){hlsInst.destroy();hlsInst=null;}
  ignSrc=true;audio.pause();audio.removeAttribute('src');audio.load();
  loadUrl(activeCandidates[0]||currentSt.url,playSessionId);
}
function clearTmrs(){clearTimeout(retryTmr);clearTimeout(stallTmr);clearTimeout(silenceTmr);retryTmr=stallTmr=silenceTmr=null;}
function startAudio(){
  if(window.RecitationUI && window.RecitationUI.pause) window.RecitationUI.pause();
  window.__activeAudioSource='radio';document.dispatchEvent(new Event('qr:source'));
  wantPlaying=true;
  isLoading=true;render('loading');
  var p=audio.play();
  if(p&&p.catch)p.catch(function(e){if(e.name==='NotAllowedError'){isLoading=false;render('idle');}else handleFail();});
}
function stop(){
  wantPlaying=false;playSessionId++;clearBgRetry();
  clearTmrs();isPlaying=false;isLoading=false;
  fadeAudio(0,400,function(){if(hlsInst){hlsInst.destroy();hlsInst=null;}audio.pause();if(!muted)audio.volume=vol/100;});
  render('idle');
}
function togglePlay(){
  if(!currentSt&&!isPlaying&&!isLoading){playStation(STATIONS[0]);return;}
  if(isPlaying||isLoading){stop();return;}
  /* v5.8: محطة مستعادة من آخر زيارة (qr_last) أو مختارة برابط عميق لا يكون لها مصدر صوت محمَّل بعد؛
     كان الضغط على زر التشغيل يستدعي audio.play() على عنصر بلا src فلا يحدث شيء. نحمّلها أولًا عبر playStation. */
  if(currentSt&&!audio.getAttribute('src')&&!hlsInst){playStation(currentSt);return;}
  startAudio();
}

/* ═══════════════════════════════════════════
   RENDER — v6 exact
═══════════════════════════════════════════ */
function render(state){
  var heroTxt=document.getElementById('heroLiveTxt');
  if(heroTxt)heroTxt.textContent=state==='playing'?'بث مباشر':'جاهز للاستماع';
  h(EL.viz,true);h(EL.spwrap,true);h(EL.ewrap,true);if(EL.viz)EL.viz.classList.remove('on');
  if(EL.npSlab)EL.npSlab.className='np-slab';
  if(EL.strow)EL.strow.className='strow';
  var isMiniRadio=window.__activeAudioSource!=='recite'; /* v27: المشغل العائم مشترك — لا نلمس أيقونته إلا لو الإذاعة هي المصدر النشط فعليًا */
  var play1=EL.pbtn&&EL.pbtn.querySelector('.i-play');
  var pause1=EL.pbtn&&EL.pbtn.querySelector('.i-pause');
  var play2=EL.mbtn&&EL.mbtn.querySelector('.i-play');
  var pause2=EL.mbtn&&EL.mbtn.querySelector('.i-pause');
  var play3=EL.fpbtn?EL.fpbtn.querySelector('.i-play'):null;
  var pause3=EL.fpbtn?EL.fpbtn.querySelector('.i-pause'):null;
  if(state==='playing'){
    document.dispatchEvent(new Event('qr:played'));
    h(EL.viz,false);if(EL.viz)EL.viz.classList.add('on');h(play1,true);h(pause1,false);if(isMiniRadio){h(play2,true);h(pause2,false);}
    if(play3)h(play3,true);if(pause3)h(pause3,false);
    if(EL.pbtn)EL.pbtn.classList.add('playing');
    if(EL.npSlab)EL.npSlab.classList.add('live');
    if(EL.strow)EL.strow.classList.add('live');
    if(EL.npCard)EL.npCard.classList.add('playing');
    if(EL.sttxt)EL.sttxt.textContent='جارٍ البث';
    if(EL.miniSt&&window.__activeAudioSource!=='recite')EL.miniSt.textContent='جارٍ البث';
    if(EL.fst)EL.fst.textContent='جارٍ البث';
    document.querySelectorAll('.st-item').forEach(function(d){d.classList.toggle('playing',d.getAttribute('data-id')===(currentSt?currentSt.id:''));});
    if('mediaSession' in navigator)navigator.mediaSession.playbackState='playing';
  } else if(state==='loading'){
    h(EL.spwrap,false);h(play1,false);h(pause1,true);if(isMiniRadio){h(play2,false);h(pause2,true);}
    if(play3)h(play3,false);if(pause3)h(pause3,true);
    if(EL.pbtn)EL.pbtn.classList.remove('playing');
    if(EL.npSlab)EL.npSlab.classList.add('buf');
    if(EL.strow)EL.strow.classList.add('loading');
    if(EL.npCard)EL.npCard.classList.remove('playing');
    if(EL.sttxt)EL.sttxt.textContent='جارٍ الاتصال';
    if(EL.miniSt&&window.__activeAudioSource!=='recite')EL.miniSt.textContent='جارٍ الاتصال';
    if(EL.fst)EL.fst.textContent='جارٍ الاتصال';
  } else if(state==='error'){
    h(EL.ewrap,false);h(play1,false);h(pause1,true);if(isMiniRadio){h(play2,false);h(pause2,true);}
    if(EL.pbtn)EL.pbtn.classList.remove('playing');
    if(EL.strow)EL.strow.classList.add('error');
    if(EL.npCard)EL.npCard.classList.remove('playing');
    if(EL.sttxt)EL.sttxt.textContent='خطأ في الاتصال';
    if(EL.miniSt&&window.__activeAudioSource!=='recite')EL.miniSt.textContent='خطأ في الاتصال';
    if(EL.fst)EL.fst.textContent='خطأ';
    document.querySelectorAll('.st-item').forEach(function(d){d.classList.remove('playing');});
    if('mediaSession' in navigator)navigator.mediaSession.playbackState='paused';
  } else {
    h(play1,false);h(pause1,true);if(isMiniRadio){h(play2,false);h(pause2,true);}
    if(play3)h(play3,false);if(pause3)h(pause3,true);
    if(EL.pbtn)EL.pbtn.classList.remove('playing');
    if(EL.npCard)EL.npCard.classList.remove('playing');
    if(EL.sttxt)EL.sttxt.textContent='متوقف';
    if(EL.miniSt&&window.__activeAudioSource!=='recite')EL.miniSt.textContent='متوقف';
    if(EL.fst)EL.fst.textContent='متوقف';
    document.querySelectorAll('.st-item').forEach(function(d){d.classList.remove('playing');});
    if('mediaSession' in navigator)navigator.mediaSession.playbackState='paused';
  }
}

/* ═══════════════════════════════════════════
   VOLUME
═══════════════════════════════════════════ */
function setVol(v){vol=v;audio.volume=v/100;if(EL.vslider)EL.vslider.style.setProperty('--val',v+'%');drawVol();ls('qr_vol',v);}
function drawVol(){
  var v=muted?0:vol;if(EL.vpct)EL.vpct.textContent=toAr(v)+'٪';if(EL.vslider)EL.vslider.setAttribute('aria-valuetext',toAr(v)+'٪');
  var ih=EL.mutebtn&&EL.mutebtn.querySelector('.i-vh');
  var il=EL.mutebtn&&EL.mutebtn.querySelector('.i-vl');
  var im=EL.mutebtn&&EL.mutebtn.querySelector('.i-vm');
  if(muted||v===0){h(ih,true);h(il,true);h(im,false);}
  else if(v<40){h(ih,true);h(il,false);h(im,true);}
  else{h(ih,false);h(il,true);h(im,true);}
}

/* ═══════════════════════════════════════════
   TASBIH — target fixed to 99
═══════════════════════════════════════════ */
function drawTasbeeh(animate){
  var pct=tbTarget>0?(tbCount%tbTarget)/tbTarget:0;
  if(tbTarget>0&&tbCount>0&&tbCount%tbTarget===0)pct=1;
  if(EL.tbArc){
    /* v30: تجنّب حركة stroke-dashoffset (غير قابلة للتركيب على GPU) وقت التحميل
       الأولي/الاستعادة من التخزين المحلي — بيبان في قياسات الأداء كأنها "حركة"
       شغالة وقت تحميل الصفحة رغم إنها مجرد استعادة قيمة محفوظة. التبديل السلس
       (transition) يفضل شغال بس لما المستخدم يدوس فعليًا على السبحة. */
    EL.tbArc.style.transition=animate?'':'none';
    EL.tbArc.style.strokeDasharray=TB_CIRC;
    EL.tbArc.style.strokeDashoffset=TB_CIRC*(1-pct);
  }
  if(EL.tbFill)EL.tbFill.style.width=(pct*100).toFixed(1)+'%';
  if(EL.tbNum){EL.tbNum.textContent=tbCount===0?'المس للبدء':toAr(tbCount);EL.tbNum.classList.toggle('is-zero',tbCount===0);} /* v5.6: ٠ العربية نقطة — نعرض إرشادًا بدل الصفر */
  var mile=MILESTONES[tbCount];
  if(EL.tbMile){if(mile){EL.tbMile.textContent=mile;EL.tbMile.classList.add('show');}else EL.tbMile.classList.remove('show');}
  if(animate&&EL.tbNum){EL.tbNum.classList.remove('bump');void EL.tbNum.offsetWidth;EL.tbNum.classList.add('bump');}
}
function incTasbeeh(){
  tbCount++;var mile=MILESTONES[tbCount];
  if(mile&&!(tbTarget>0&&tbCount===tbTarget)){showFlash(mile);if(navigator.vibrate)navigator.vibrate([80,40,80,40,120]);}
  else{if(navigator.vibrate)navigator.vibrate(18);}
  if(tbTarget>0&&tbCount===tbTarget){
    showFlash('تَمَّ الْهَدَفُ 🌟\n'+toAr(tbTarget)+' تسبيحة');
    if(navigator.vibrate)navigator.vibrate([100,50,100,50,200]);
    setTimeout(function(){tbCount=0;drawTasbeeh(false);ls('qr_tb',0);},1200);
  }
  drawTasbeeh(true);ls('qr_tb',tbCount);
}
function rstTasbeeh(){tbCount=0;drawTasbeeh(false);ls('qr_tb',0);}
function updateTargetBadge(){
  if(!EL.tbTargetBtn)return;
  if(EL.tbTargetNum) EL.tbTargetNum.textContent=toAr(tbTarget);
  else EL.tbTargetBtn.textContent=toAr(tbTarget); /* احتياطي إن لم يوجد العنصر الداخلي */
  EL.tbTargetBtn.setAttribute('aria-label','تغيير الهدف — الهدف الحالي '+toAr(tbTarget)+' تسبيحة');
}
function cycleTbTarget(){
  var idx=TB_TARGETS.indexOf(tbTarget);
  idx=(idx===-1?0:idx+1)%TB_TARGETS.length;
  var newTarget=TB_TARGETS[idx];
  /* v5: تأكيد بسيط قبل فقدان التقدّم الحالي عند تغيير الهدف — بدل التصفير الصامت */
  if(tbCount>0 && !window.confirm('تغيير الهدف سيصفّر عدّك الحالي ('+toAr(tbCount)+' تسبيحة). متابعة؟')){
    return;
  }
  tbTarget=newTarget;
  ls('qr_tgt',tbTarget);
  updateTargetBadge();
  tbCount=0;ls('qr_tb',0);
  drawTasbeeh(false);
  showFlash('الهدف الجديد: '+toAr(tbTarget)+' تسبيحة');
}
function showFlash(msg){
  if(!EL.tbFlash||!EL.tbFlashMsg)return;
  clearTimeout(tbFlashTmr);EL.tbFlashMsg.textContent=msg;
  EL.tbFlash.classList.remove('show');void EL.tbFlash.offsetWidth;
  EL.tbFlash.classList.add('show');
  tbFlashTmr=setTimeout(function(){EL.tbFlash.classList.remove('show');},1100);
}

/* ═══════════════════════════════════════════
   AZKAR — بناء بـ createElement/textContent، والنقر عبر تفويض أحداث على الحاوية (بلا onclick مضمّن)
═══════════════════════════════════════════ */
function buildAzkar(period){
  var container=period==='morning'?EL.ml:EL.el;if(!container)return;
  var data=AZKAR[period],prog=azProg[period]||{};
  var frag=document.createDocumentFragment();
  data.forEach(function(z,i){
    var cur=prog[i]||0,done=cur>=z.n;
    var card=SafeDOM.h('div',{class:'zi'+(done?' done':''),id:'z_'+period+'_'+i});
    var txt=SafeDOM.h('div',{class:'zi-text'});
    z.t.split('\n').forEach(function(line,k){if(k)txt.appendChild(document.createElement('br'));txt.appendChild(document.createTextNode(line));});
    var footer=SafeDOM.h('div',{class:'zi-footer'});
    footer.appendChild(SafeDOM.h('span',{class:'zi-badge',text:z.n===1?'مرة واحدة':toAr(z.n)+' مرات'}));
    var btn=SafeDOM.h('button',{class:'zi-btn',id:'zb_'+period+'_'+i,type:'button',text:done?'✓ تم':(z.n>1?'ذِكر':'تم'),dataset:{period:period,idx:String(i)}});
    if(done)btn.disabled=true;
    if(z.n>1){
      footer.appendChild(SafeDOM.h('div',{class:'zi-counter'},[SafeDOM.h('span',{class:'zi-val',id:'zv_'+period+'_'+i,text:toAr(cur)+'/'+toAr(z.n)}),btn]));
    } else {
      footer.appendChild(btn);
    }
    card.appendChild(txt);
    card.appendChild(SafeDOM.h('div',{class:'zi-trans',text:z.tr}));
    card.appendChild(footer);
    frag.appendChild(card);
  });
  container.replaceChildren(frag);
  if(!container.dataset.azBound){ /* مستمع واحد لكل حاوية مهما تكرّر البناء */
    container.dataset.azBound='1';
    container.addEventListener('click',function(e){
      var b=e.target.closest('.zi-btn');
      if(b&&b.dataset.period&&container.contains(b))azkarTap(b.dataset.period,parseInt(b.dataset.idx,10));
    });
  }
}
function azkarTap(period,idx){
  var z=AZKAR[period][idx];if(!z)return;
  if(!azProg[period])azProg[period]={};
  var cur=(azProg[period][idx]||0)+1;azProg[period][idx]=cur;saveAzProg();
  var card=g('z_'+period+'_'+idx),valEl=g('zv_'+period+'_'+idx),btnEl=g('zb_'+period+'_'+idx);
  if(valEl)valEl.textContent=toAr(cur)+'/'+toAr(z.n);
  if(cur>=z.n){
    if(card)card.classList.add('done');
    if(btnEl){btnEl.textContent='✓ تم';btnEl.disabled=true;}
    showFlash('أحسنت! اكتمل الذكر ✅');
    setTimeout(function(){var nc=g('z_'+period+'_'+(idx+1));if(nc)nc.scrollIntoView({behavior:'smooth',block:'nearest'});},600);
  }
}

/* ═══════════════════════════════════════════
   MISC
═══════════════════════════════════════════ */
function setupObserver(){
  if(!('IntersectionObserver' in window)||!EL.npCard||!EL.mini)return;
  /* v5.6: المشغّل المصغّر لا يظهر قبل أن يبدأ أي مصدر صوت (بدل شريط «متوقف» فارغ)؛ يظهر بعد التشغيل الأول
     حتى لو أُوقف مؤقتًا (استئناف سريع). التحديث عند تغيّر ظهور البطاقة أو عند بدء مصدر جديد. */
  var npInView=true;
  function syncMini(){EL.mini.classList.toggle('visible',!npInView&&!!window.__activeAudioSource);}
  new IntersectionObserver(function(e){npInView=e[0].isIntersecting;syncMini();},{threshold:.15}).observe(EL.npCard);
  document.addEventListener('qr:played',syncMini);
  document.addEventListener('qr:source',syncMini);
}
/* v5.1: إصلاح جذري لخطأ "الضغط على أيقونة يفتح قسمًا آخر أحيانًا".
   السبب الفعلي: بعض الأقسام (خصوصًا #reciteCard) تُحمَّل بمحتوى ديناميكي عبر شبكة
   (قائمة الروايات/القرّاء) وتكون قصيرة جدًا في اللحظة الأولى (سكيلتون فقط)؛ وحتى ذلك
   الحين، IntersectionObserver القديم كان "يتسابق" مع النقرة أثناء حركة التمرير السلسة
   ويُنشِّط تبويبًا مختلفًا يقع فعليًا داخل نطاق الرصد اللحظي، فيظهر للمستخدم وكأن
   ضغطه على "التلاوات" مثلاً أنشط تبويب "الأذكار" أو غيره. الإصلاح:
   1) عند النقر: تفعيل التبويب الصحيح فورًا (لا ينتظر نتيجة الـ Observer إطلاقًا).
   2) تعليق الـ Observer مؤقتًا طوال مدة حركة التمرير السلسة، فلا يتنافس مع النقرة.
   3) اعتماد أكبر intersectionRatio بدل "أول عنصر متقاطع" لتفادي نتائج غامضة أثناء
      التمرير الحر (بدون نقرة) أيضًا. */
function setupBnav(){
  var items=document.querySelectorAll('.bnav-item');
  if(!items.length)return;
  var targets=[];
  items.forEach(function(a){
    var el=document.getElementById(a.dataset.target);
    if(el)targets.push({el:el,link:a});
  });
  if(!targets.length)return;

  function setActive(link){
    /* v5.8 (desktop shell): قد يوجد أكتر من عنصر تنقّل بنفس data-target الآن (شريط
       الجوال السفلي + الشريط الجانبي لسطح المكتب، كلاهما بكلاس .bnav-item نفسه
       عمدًا حتى يشتغلوا بنفس هذا الكود بلا أي تكرار منطقي). التفعيل لازم يتزامن
       على *كل* العناصر اللي ليها نفس data-target مش بس اللي اتنادى عليه مباشرة،
       وإلا هيفضل شريط واحد بس (أيًّا كان اللي جه أول مرة في ترتيب DOM) هو اللي
       بيتحدّث فعليًا، والتاني هيتجمّد على أول حالة أبدًا مايتحرك. */
    var targetId=link.dataset.target;
    items.forEach(function(a){
      if(a.dataset.target===targetId){a.classList.add('active');a.setAttribute('aria-current','page');}
      else{a.classList.remove('active');a.removeAttribute('aria-current');}
    });
  }

  var observerSuspended=false,resumeTimer=null;
  var io=null;
  /* v5.8: نطاق الرصد يتكيّف مع ارتفاع الشاشة بدل نسب ثابتة (الصيغة المطلوبة؛ على الهواتف المعتادة تعطي القيمة القديمة نفسها
     -35%/-45% وتضيّق النطاق فقط على الشاشات الطويلة جدًا) */
  var vh=window.innerHeight||800;
  var navMargin='-'+Math.min(35,40-(vh/2000)*10).toFixed(1)+'% 0px -'+Math.min(45,50-(vh/2000)*10).toFixed(1)+'% 0px';
  if('IntersectionObserver' in window){
    io=new IntersectionObserver(function(entries){
      if(observerSuspended)return;
      var best=null;
      entries.forEach(function(en){
        if(en.isIntersecting&&(!best||en.intersectionRatio>best.intersectionRatio))best=en;
      });
      if(best){
        var match=targets.find(function(t){return t.el===best.target});
        if(match)setActive(match.link);
      }
    },{rootMargin:navMargin,threshold:[0,0.25,0.5,0.75,1]});
    targets.forEach(function(t){io.observe(t.el);});
  }

  items.forEach(function(a){
    a.addEventListener('click',function(ev){
      ev.preventDefault();
      var el=document.getElementById(a.dataset.target);
      if(!el)return;
      setActive(a);/* فوري — لا ينتظر التمرير ولا الـ Observer */
      observerSuspended=true;
      if(resumeTimer)clearTimeout(resumeTimer);
      el.scrollIntoView({behavior:'smooth',block:'start'});
      /* v6: نبضة وصول ذهبية خفيفة على البطاقة الهدف — تعزيز بصري لإحساس
         "الانتقال السلس" عند التنقل عبر الشريط السفلي، بدون أي تغيير في آلية
         التمرير نفسها. تُزال تلقائيًا بعد انتهاء الحركة فلا تتراكم. */
      el.classList.remove('section-arrive');
      void el.offsetWidth;/* إعادة تشغيل الأنيميشن حتى لو نُقر لنفس القسم مرتين متتاليتين */
      el.classList.add('section-arrive');
      setTimeout(function(){el.classList.remove('section-arrive');},900);
      /* يُستأنف رصد التمرير الحر بعد انتهاء حركة scrollIntoView السلسة تقريبًا */
      resumeTimer=setTimeout(function(){observerSuspended=false;},900);
    });
  });

  return {activateByTargetId:function(id){
    var match=targets.find(function(t){return t.el.id===id});
    if(match)setActive(match.link);
  }};
}
function enterFocus(){var op=document.activeElement;focusOn=true;if(EL.fdiv){EL.fdiv.classList.remove('hidden');if(window.DialogA11y)DialogA11y.open(EL.fdiv,{opener:op,fallback:document.getElementById('menuBtn')});}try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();}catch(e){}}
function exitFocus(){var was=focusOn;focusOn=false;if(EL.fdiv){EL.fdiv.classList.add('hidden');if(window.DialogA11y&&was)DialogA11y.close(EL.fdiv);}try{document.exitFullscreen&&document.exitFullscreen();}catch(e){}}
/* v5.1: ربط اختصارات PWA (manifest.json shortcuts) وأي رابط عميق آخر بوجهته الصحيحة فعليًا.
   كانت هذه الروابط (?s=ksa، #azkar، #prayer) لا تُفعّل شيئًا لأن أي كود لم يكن يقرأها،
   وبعضها يشير أصلاً إلى IDs غير موجودة في الصفحة (#azkar/#prayer بدل azCard/prayerSection) —
   فلا يعمل حتى تمرير المتصفح التلقائي للـ hash. */
/* v5.8: اختيار محطة دون تشغيلها (للروابط العميقة): تحديث الحالة والعناوين وتمييز البطاقة، بلا audio.play().
   الضغط التالي على زر التشغيل أو «استمع الآن» يستخدم currentSt (انظر togglePlay). */
function selectStation(st){
  if(!st)return;
  currentSt=st;
  document.querySelectorAll('.st-item').forEach(function(d){d.classList.remove('active','playing');});
  var targetEl=EL.stList?EL.stList.querySelector('[data-id="'+st.id+'"]'):null;
  if(targetEl)targetEl.classList.add('active');
  syncStCurrent();
  if(EL.npStation)EL.npStation.textContent='إذاعة مختارة — اضغط للتشغيل';
  if(EL.npTitle)EL.npTitle.textContent=st.name;
  if(EL.miniTitle)EL.miniTitle.textContent=st.name;
  updateMediaMeta(st);
}
function handleDeepLinks(){
  try{
    var params=new URLSearchParams(location.search);
    var sId=params.get('s');
    if(sId){
      var st=STATIONS.find(function(x){return x.id===sId;});
      if(st)selectStation(st); /* v5.8: اختيار فقط، التشغيل عند أول ضغطة (انظر togglePlay) */
    }
    var HASH_ALIASES={azkar:'worshipSection',prayer:'prayerSection',recite:'reciteCard',stations:'stationsCard',tasbih:'worshipSection',tbcard:'tbCard',azcard:'azCard'};
    var rawHash=(location.hash||'').replace('#','');
    if(rawHash){
      var targetId=document.getElementById(rawHash)?rawHash:HASH_ALIASES[rawHash];
      var targetEl=targetId?document.getElementById(targetId):null;
      if(targetEl){
        setTimeout(function(){
          targetEl.scrollIntoView({behavior:'smooth',block:'start'});
          if(bnavCtl&&bnavCtl.activateByTargetId)bnavCtl.activateByTargetId(targetId);
        },60);
      }
    }
  }catch(e){}
}
function shareApp(){
  var d={title:'القرآن الكريم مباشر',text:'استمع لإذاعات القرآن الكريم',url:location.href};
  if(navigator.share)navigator.share(d).catch(function(){});
  else if(navigator.clipboard)navigator.clipboard.writeText(d.url).then(function(){setStatus('ok','تم نسخ الرابط ✓');}).catch(function(){});
}
function setupMediaSession(){
  if(!('mediaSession' in navigator))return;
  navigator.mediaSession.setActionHandler('play',function(){if(!isPlaying)togglePlay();});
  navigator.mediaSession.setActionHandler('pause',function(){if(isPlaying)stop();});
  navigator.mediaSession.setActionHandler('stop',stop);
}
function updateMediaMeta(st){
  if(!('mediaSession' in navigator)||!st)return;
  navigator.mediaSession.metadata=new MediaMetadata({title:st.name,artist:st.cat==='رسمية'?'بث رسمي':'قارئ قرآن',album:'القرآن الكريم مباشر',artwork:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'}] /* v5.8: PNG — الـSVG غير مدعوم في إشعارات أغلب الأنظمة فلا يظهر الشعار على شاشة القفل */});
}
function checkOnline(){if(!navigator.onLine)setStatus('err','لا يوجد اتصال بالإنترنت',false);}

/* v5: دالة كتم موحّدة يستخدمها زر الكتم واختصار لوحة المفاتيح M معًا،
   بدل تكرار منطق جزئي في كل مكان (كان اختصار M لا يحفظ الحالة ولا يحدّث الشريط المرئي) */
function toggleMute(){
  muted=!muted;audio.muted=muted;
  if(EL.vslider)EL.vslider.style.setProperty('--val',muted?'0%':vol+'%');
  drawVol();ls('qr_muted',muted?'1':'0');
}

/* ═══════════════════════════════════════════
   BIND UI
═══════════════════════════════════════════ */
function bindUI(){
  if(EL.pbtn)EL.pbtn.addEventListener('click',togglePlay);
  /* v27: زر تشغيل/إيقاف المشغل العائم (mini) مشترك بصريًا بين الإذاعة والتلاوات —
     لازم يوجّه الأمر لمصدر الصوت النشط فعليًا، مش الإذاعة دايمًا؛ وإلا كان بيوقف
     التلاوة الجارية ويحاول شغّل آخر محطة إذاعة بدل التحكم في التلاوة نفسها. */
  if(EL.mbtn)EL.mbtn.addEventListener('click',function(){
    if(window.__activeAudioSource==='recite'&&window.RecitationUI&&window.RecitationUI.toggle){
      window.RecitationUI.toggle();
    } else {
      togglePlay();
    }
  });
  /* v5.11 (desktop player bar): السابق/التالي مفهوم خاص بالتلاوات فقط (للإذاعة
     مفيش "قائمة تشغيل" أصلًا). playAdjacent() الداخلية جوه RecitationUI بترجع
     فورًا (no-op) لو مفيش قارئ محدَّد، فالاستدعاء آمن دايمًا حتى لو الإذاعة هي
     المصدر النشط — نفس نمط زر mbtn بالظبط، من غير أي تكرار منطق. */
  if(EL.miniPrevBtn)EL.miniPrevBtn.addEventListener('click',function(){
    if(window.RecitationUI&&window.RecitationUI.prev)window.RecitationUI.prev();
  });
  if(EL.miniNextBtn)EL.miniNextBtn.addEventListener('click',function(){
    if(window.RecitationUI&&window.RecitationUI.next)window.RecitationUI.next();
  });
  if(EL.fpbtn)EL.fpbtn.addEventListener('click',togglePlay);
  if(EL.rbtn)EL.rbtn.addEventListener('click',manualRetry);
  var debouncedRenderStations=debounce(renderStations,150);
  if(EL.stMore)EL.stMore.addEventListener('click',function(){
    stShowAll=!stShowAll;renderStations(); /* يُعاد البناء: عند الطيّ نبني ٥ فقط، وعند «عرض الكل» نبني الكل */
    if(EL.stMore&&!EL.stMore.hidden)EL.stMore.focus({preventScroll:true}); /* يبقى التركيز على الزر (سفاري لا يركّز الأزرار بالنقر) ليتمكن مستخدم لوحة المفاتيح من الطيّ فورًا */
    if(!stShowAll){var sc=g('stationsCard');if(sc)sc.scrollIntoView({block:'nearest',behavior:'smooth'});}
  });
  if(EL.stSearch)EL.stSearch.addEventListener('input',function(e){stSearchQuery=e.target.value;debouncedRenderStations();});
  if(!isIOS){
    if(EL.vslider)EL.vslider.addEventListener('input',function(e){setVol(parseInt(e.target.value,10));});
    if(EL.mutebtn)EL.mutebtn.addEventListener('click',toggleMute);
  }
  if(EL.thbtn)EL.thbtn.addEventListener('click',function(){applyTheme(theme==='dark'?'light':'dark',true);});
  if(EL.dThemeBtn)EL.dThemeBtn.addEventListener('click',function(){applyTheme(theme==='dark'?'light':'dark',true);});
  /* ⚙️ شاشة الإعدادات — مظهر (نظام/فاتح/داكن) */
  EL.stgThemeBtns=Array.prototype.slice.call(document.querySelectorAll('.stg-theme-btn'));
  EL.stgThemeBtns.forEach(function(b){
    b.addEventListener('click',function(){
      var m=b.dataset.mode;
      if(m==='system')setThemeMode('system');
      else applyTheme(m,true);
    });
  });
  syncSettingsThemeUI();
  /* ⚙️ تثبيت التطبيق من شاشة الإعدادات — تستدعي نفس منطق التثبيت الحقيقي */
  var stgInstallBtn=g('stgInstallBtn');
  if(stgInstallBtn){
    if(window.QuranPWAInstall&&window.QuranPWAInstall.isInstalled()){
      stgInstallBtn.textContent='التطبيق مثبّت بالفعل';
      stgInstallBtn.disabled=true;
    }else{
      stgInstallBtn.addEventListener('click',function(){
        if(window.QuranPWAInstall)window.QuranPWAInstall.showManual();
      });
    }
  }
  /* ⚙️ إعادة تعيين بيانات التطبيق (المفضلة، السبحة، الأذكار، التفضيلات) */
  var stgResetBtn=g('stgResetBtn');
  if(stgResetBtn)stgResetBtn.addEventListener('click',function(){
    if(!window.confirm('سيتم مسح المفضلة، عداد السبحة، تقدّم الأذكار، والتفضيلات المحفوظة على هذا الجهاز. متابعة؟'))return;
    ['qr_favs','qr_tb','qr_tgt','qr_azprog','qr_azdate','qr_vol','qr_muted','qr_theme','qr_theme_mode','qr_last','qr_visits'].forEach(function(k){try{localStorage.removeItem(k);}catch(e){}});
    window.location.reload();
  });
  var heroBtn=document.querySelector('.hero-primary');
  if(heroBtn)heroBtn.addEventListener('click',function(e){
    e.preventDefault();
    if(isPlaying||isLoading){if(EL.npCard)EL.npCard.scrollIntoView({behavior:'smooth',block:'nearest'});return;}
    var lastId=lg('qr_last');
    var st=STATIONS.filter(function(s){return s.id===lastId;})[0]||STATIONS[0];
    playStation(st);
  });
  if(EL.focusbtn)EL.focusbtn.addEventListener('click',enterFocus);
  if(EL.fexit)EL.fexit.addEventListener('click',exitFocus);
  if(EL.sharebtn)EL.sharebtn.addEventListener('click',shareApp);
  document.addEventListener('fullscreenchange',function(){if(!document.fullscreenElement&&focusOn)exitFocus();});

  /* Tasbih */
  if(EL.tbTap)EL.tbTap.addEventListener('click',incTasbeeh);
  var tbRingEl=g('tbRing');
  if(tbRingEl){
    tbRingEl.addEventListener('click',function(e){if(e.target.closest('#tbTap'))return;incTasbeeh();});
    tbRingEl.addEventListener('touchend',function(e){e.preventDefault();if(e.target.closest('#tbTap'))return;incTasbeeh();},{passive:false});
    if(EL.tbTap)EL.tbTap.addEventListener('touchend',function(e){e.preventDefault();incTasbeeh();},{passive:false});
  }
  if(EL.tbRst)EL.tbRst.addEventListener('click',rstTasbeeh);
  if(EL.tbTargetBtn)EL.tbTargetBtn.addEventListener('click',cycleTbTarget);

  /* قائمة الإعدادات (تركيز/مظهر/مشاركة) — زر واحد يفتح قائمة منسدلة بدل ثلاثة أزرار منفصلة */
  function closeMenu(){
    if(EL.appMenu)EL.appMenu.classList.remove('open');
    if(EL.menuBtn)EL.menuBtn.setAttribute('aria-expanded','false');
    if(EL.appMenu)EL.appMenu.setAttribute('aria-hidden','true');
    var bd=g('menuBackdrop');if(bd){bd.classList.remove('open');bd.hidden=true;}
  }
  function openMenu(){
    var bd=g('menuBackdrop');if(bd){bd.hidden=false;void bd.offsetWidth;bd.classList.add('open');}
    if(EL.appMenu)EL.appMenu.classList.add('open');
    if(EL.menuBtn)EL.menuBtn.setAttribute('aria-expanded','true');
    if(EL.appMenu)EL.appMenu.setAttribute('aria-hidden','false');
  }
  if(EL.menuBtn){
    EL.menuBtn.addEventListener('click',function(e){
      e.stopPropagation();
      var isOpen=EL.appMenu&&EL.appMenu.classList.contains('open');
      if(isOpen)closeMenu();else openMenu();
    });
  }
  document.addEventListener('click',function(e){
    if(EL.appMenu&&EL.appMenu.classList.contains('open')&&!e.target.closest('.menu-wrap'))closeMenu();
  });
  /* v5.7: على الجوال تُعرض القائمة كورقة سفلية بخلفية تعتيم؛ لمس الخلفية يغلقها */
  var menuBd=g('menuBackdrop');if(menuBd)menuBd.addEventListener('click',closeMenu);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenu();});
  /* إغلاق القائمة تلقائيًا بعد اختيار أي عنصر منها */
  if(EL.appMenu){
    EL.appMenu.querySelectorAll('.app-menu-item').forEach(function(btn){
      btn.addEventListener('click',function(){closeMenu();});
    });
  }


  /* Keyboard */
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&focusOn)exitFocus();
    /* اختصارات الحرف الواحد (Space/M/[ ]) لا تعمل أثناء التركيز على عنصر تفاعلي أو حقل إدخال:
       كانت Space تُمنع (preventDefault) على كل زر فتشغّل/توقف الصوت بدل تفعيل الزر نفسه،
       أي أن مستخدم لوحة المفاتيح لا يستطيع تفعيل أي زر بـSpace. */
    var kt=e.target,ktag=kt&&kt.tagName,krole=(kt&&kt.getAttribute&&kt.getAttribute('role'))||'';
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(ktag==='INPUT'||ktag==='SELECT'||ktag==='TEXTAREA'||ktag==='BUTTON'||ktag==='A'||ktag==='SUMMARY'||(kt&&kt.isContentEditable)||/^(button|link|tab|switch|checkbox|slider|menuitem|option)$/.test(krole))return;
    if(e.code==='Space'){
      e.preventDefault();
      /* v5.11: نفس إصلاح v27 لزر mbtn — لازم نوجّه لمصدر الصوت النشط فعليًا، مش
         الإذاعة دايمًا، وإلا كان اختصار المسافة بيوقف/يشغّل الإذاعة حتى لو
         التلاوة هي اللي شغّالة فعلًا. */
      if(window.__activeAudioSource==='recite'&&window.RecitationUI&&window.RecitationUI.toggle){
        window.RecitationUI.toggle();
      } else {
        togglePlay();
      }
    }
    if(e.code==='KeyM'&&!isIOS){toggleMute();}
    /* اختصارات لوحة المفاتيح الإضافية لسطح المكتب فقط — لا تؤثر على تجربة اللمس */
    if(window.matchMedia('(min-width:1024px)').matches){
      if(e.key===']'&&window.RecitationUI&&window.RecitationUI.next)window.RecitationUI.next();
      if(e.key==='['&&window.RecitationUI&&window.RecitationUI.prev)window.RecitationUI.prev();
    }
  });
}

/* bell state from ui.js */
document.addEventListener('DOMContentLoaded',function(){
  if(typeof PrayerUI!=='undefined'&&typeof LocationService!=='undefined'&&typeof PrayerService!=='undefined')PrayerUI.init();
});

/* v29: تحميل مؤجَّل لبوصلة القبلة — أول ضغطة فعلية على زرها تجيب qiblaService.js
   ثم qiblaUI.js بالترتيب (تبعية حقيقية)، تشغّل init() ثم open()، وبعدها تسيب
   المجال لمُستمِع النقر الداخلي في qiblaUI.js نفسه للضغطات التالية. */
var qiblaBootstrapped=false;
var qiblaLoading=false;
function ensureQiblaLoaded(cb){
  if(qiblaBootstrapped){cb();return;}
  if(qiblaLoading)return;
  qiblaLoading=true;
  var s1=document.createElement('script');
  s1.src='js/qiblaService.js';
  s1.onload=function(){
    var s2=document.createElement('script');
    s2.src='js/qiblaUI.js';
    s2.onload=function(){qiblaLoading=false;qiblaBootstrapped=true;cb();};
    s2.onerror=function(){qiblaLoading=false;qiblaBootstrapped=false;s2.remove();};
    document.head.appendChild(s2);
  };
  s1.onerror=function(){qiblaLoading=false;qiblaBootstrapped=false;s1.remove();};
  document.head.appendChild(s1);
}
document.addEventListener('click',function(e){
  if(!e.target.closest('[data-qibla-open]'))return;
  if(typeof QiblaUI!=='undefined')return; /* بقية النقرات بعد أول تحميل يتكفّل بيها مستمع qiblaUI.js نفسه */
  ensureQiblaLoaded(function(){
    if(typeof QiblaUI!=='undefined'&&typeof LocationService!=='undefined'){QiblaUI.init();QiblaUI.open();}
  });
});

window.addEventListener('offline',function(){
  clearTmrs();clearBgRetry();
  if(isPlaying||isLoading){
    isPlaying=false;isLoading=false;render('error');
    setStatus('err','لا يوجد اتصال بالإنترنت',false);
  }
});
window.addEventListener('online',function(){
  if(wantPlaying&&!isPlaying&&currentSt){
    setStatus('warn','جاري استعادة البث...');
    manualRetry();
  }
});

/* واجهة صغيرة مُعرَّضة للتحكم المتبادل مع قسم التلاوات (منع تشغيل مصدرين معًا) */
window.QuranRadioAPI={
  stop:stop,
  isPlaying:function(){return isPlaying;},
  getStations:function(){return STATIONS.slice();},
  playById:function(id){var s=STATIONS.find(function(x){return x.id===id;});if(s)playStation(s);},
  playExternal:function(st){if(st&&st.url)playStation(st);},
  getHealthSnapshot:function(){return window.FailoverEngine?window.FailoverEngine.getHealthSnapshot():{};}
};

init();
})();
