# تكامل Telegram ولوحة الإدارة المستقبلية (D06)

تم فحص ملفات الأتمتة الحالية دون تشغيلها ودون إرسال أي رسائل خارجية:
- `scripts/telegram-post.mjs`
- `scripts/telegram-stream.sh` / `scripts/telegram-stream.ps1`
- `.github/workflows/telegram-scheduler.yml`

## ملاحظات المراجعة الحالية

1. **سلامة الأسرار:** لا يوجد أي `TELEGRAM_BOT_TOKEN` أو رمز سري داخل `src/` أو `dist/` أو `VITE_*`. يستخدم السكربت متغيرات بيئة GitHub Secrets فقط (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`).
2. **تحديث عدد المحطات في النص الترويجي:** يحتوي `scripts/telegram-post.mjs` (السطر 98) على عبارة «أكثر من 41 إذاعة قرآنية»، بينما يضم التطبيق حاليًا `38` إذاعة أساسية و`59` دولية (`97` إجمالًا). يُحدَّث النص عند تفعيل النشر القادم بعد مراجعة المحطات.
3. **منع الازدواجية عند نقل الجدولة:** عند نقل نشر Telegram إلى خادم Node.js مستقبلي، يجب **تعطيل** `schedule` في `.github/workflows/telegram-scheduler.yml` فورًا وإبقاء `workflow_dispatch` فقط لتجنّب نشر المنشور مرتين.
4. **عزل واجهة العميل:** يقتصر `src/services/telegramConnector.ts` على الروابط العامة للقراءة فقط (`@Quran_Live24h` وMini App) مع احترام علم `VITE_ENABLE_TELEGRAM_LINKS`. لا توجد أي لوحة إدارة أو FFmpeg أو أوامر تحكم في `dist/`.

## تصميم لوحة الإدارة المستقبلية (على خادم منفصل)

- نطاق منفصل (مثل `admin.qurankareem.live`) خلف HTTPS + VPN أو Cloudflare Access.
- مصادقة قوية (`OIDC/Passkeys` أو جلسة `HttpOnly; Secure; SameSite=Strict` + 2FA) وصلاحيات RBAC (`viewer`, `editor`, `admin`).
- سجل تدقيق (`Audit Log`) غير قابل للتعديل لكل تعديل على المحطات أو جدولة المنشورات.
- فصل كامل عن GitHub Pages الثابت حتى لا تتسرب أي صلاحيات إدارية إلى حزمة المستخدمين.
