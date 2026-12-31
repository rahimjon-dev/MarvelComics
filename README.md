# Uchtil

Bepul inglizcha–ruscha–o‘zbekcha lug‘at: login, so‘z saqlash va yodlash kartochkalari bilan.

- Ro‘yxatdan o‘tishda o‘rganadigan til tanlanadi. Uni kirishda ham, ichkarida ham almashtirsa bo‘ladi.
- Bazada 83 ming inglizcha, 45 ming ruscha va 61 ming o‘zbekcha so‘z bor.
- Tarjima bo‘limi matnni AI (Cloudflare Workers AI) yoki MyMemory orqali tarjima qiladi. Lug‘atda yo‘q so‘z ham shunday tarjima qilinadi yoki qo‘lda qo‘shiladi.
- So‘zlar A1–C2 darajalarga bo‘lingan. Har daraja bo‘yicha ro‘yxat, yodlash va quiz (“Tarjimani top”, “Harfni top”) bor.
- Telefonga ilova qilib o‘rnatiladi (PWA) va internetsiz ham ochiladi.
- Ilova tili: o‘zbekcha, ruscha, inglizcha.

## Kompyuterda ishga tushirish

Node.js 20 yoki yangirog‘i kerak. Baza sozlash shart emas: `DATABASE_URL` bo‘lmasa, ma’lumot `.data` papkasida saqlanadi.

```bash
npm install
npm run dev
```

Keyin http://localhost:5173 ni oching.

## Internetga bepul qo‘yish (Vercel + Neon)

1. Kodni GitHub’ga yuklang.
2. vercel.com → **Add New → Project** → shu repozitoriyni tanlang → **Deploy**.
3. Loyihada **Storage → Create Database → Neon** (bepul reja) ni ulang. U `DATABASE_URL` ni o‘zi qo‘shadi.
4. **Deployments → Redeploy** ni bosing. Jadvallar birinchi so‘rovda o‘zi yaratiladi.

`/api/health` manzili `{"ok":true}` qaytarsa, baza ulangan. Vercel’ning bepul rejasi faqat notijorat loyihalar uchun.

AI tarjima uchun (bepul): dash.cloudflare.com’da **Workers AI → Use REST API** bo‘limidan token va Account ID oling, ularni Vercel’da **Settings → Environment Variables** ga `CLOUDFLARE_AI_TOKEN` va `CLOUDFLARE_ACCOUNT_ID` nomi bilan qo‘shib, **Redeploy** qiling. `/api/health` da `"ai":true` chiqadi. Kunlik bepul ulush tugasa yoki kalit bo‘lmasa, ilova MyMemory’ga o‘tadi.

MyMemory’ga matnni foydalanuvchining brauzeri o‘zi yuboradi. Bepul limit har bir IP manzilga kuniga taxminan 5000 belgi.

## Tuzilishi

| Joy | Vazifasi |
| --- | --- |
| `src/` | React ilova |
| `server/`, `api/` | Express API (Vercel’da `api/index.js`) |
| `public/dict/` | Tayyor lug‘at fayllari |
| `scripts/core-words.txt` | Qo‘lda yozilgan asosiy so‘zlar. Yodlash shulardan boshlanadi |
| `scripts/build-dict.py` | Lug‘atni manbalardan qayta yig‘adi |
| `scripts/sentences.txt` | Uch tilda yozilgan misol gaplar |
| `scripts/phrases.txt`, `scripts/build-phrases.py` | Tarjima bo‘limi internetsiz biladigan iboralar (`public/dict/phrases.json`) |
| `scripts/build-examples.py` | Har bir so‘zga misol gap topadi (`public/dict/ex/`) |

Testlar: `npm test`

## Lug‘at litsenziyasi

`public/dict/` quyidagi manbalardan avtomatik birlashtirilgan va o‘zgartirilgan. U **CC BY-SA 4.0** litsenziyasida tarqatiladi:

- [OpenRussian](https://github.com/Badestrand/russian-dictionary), CC BY-SA 4.0
- [German–Uzbek Dictionary (DeutschUz)](https://github.com/DavronJamoliddinov/german-uzbek-dictionary), CC BY-SA 4.0. Undagi o‘zbekcha tarjimalar AI yordamida tayyorlangan
- [CEFR-J Wordlist 1.5](https://github.com/openlanguageprofiles/olp-en-cefrj) (Yukio Tono, Tokyo University of Foreign Studies) va Octanove Vocabulary Profile (CC BY-SA 4.0): inglizcha so‘zlarning A1–C2 darajalari. Ruscha va o‘zbekcha so‘zlar darajasi shulardan taxminan olingan
- [Tatoeba](https://tatoeba.org), CC BY 2.0: inglizcha-ruscha misol gaplar (`public/dict/ex/`), saralangan. O‘zbekcha tarjimali gaplar loyiha uchun AI yordamida yozilgan
- [Wiktionary](https://github.com/Vuizur/Wiktionary-Dictionaries), CC BY-SA 3.0
