import { Link } from 'react-router-dom';
import { useApp } from '../app-context.jsx';
import { UiLanguage } from '../ui.jsx';

// Keep in step with what server/app.js stores and src/translate.js sends.
const TEXT = {
  uz: [
    ['Qisqasi', 'Uchtil bepul lug‘at. Reklama yo‘q, kuzatuv yo‘q, ma’lumotlaringiz sotilmaydi. Ism, telefon raqam va email so‘ralmaydi.'],
    ['Nimalar saqlanadi', 'Foydalanuvchi nomi; parolning shifrlangan izi (parolning o‘zi emas); tanlangan tillar; saqlagan va o‘zingiz qo‘shgan so‘zlaringiz, ularni yodlash holati; quizdagi eng yaxshi natijalar va topa olmagan so‘zlaringiz. Bular hisobingiz har bir qurilmada ishlashi uchun kerak.'],
    ['IP manzil', 'Parolni tanlab topishga urinish va soxta hisoblardan himoya uchun kirish urinishlari IP manzil bilan yozib boriladi. Bir kundan eski yozuvlar keyingi kirish urinishida o‘chiriladi. Hosting xizmatlari ham odatdagi texnik jurnallarni yuritadi.'],
    ['Telefoningizda', 'Kirish holatini saqlaydigan bitta cookie (180 kun), til va daraja tanlovi hamda internetsiz ishlash uchun so‘zlar nusxasi turadi. Hisobdan chiqsangiz, hisob ma’lumoti telefondan o‘chadi.'],
    ['Boshqa xizmatlar', 'Sayt Vercel’da, baza Neon’da joylashgan. Tarjima bo‘limida yoki lug‘atda topilmagan so‘zda onlayn tarjimani bossangiz, o‘sha matn Cloudflare’dagi AI’ga yoki MyMemory xizmatiga yuboriladi, bizning bazaga yozilmaydi: u yerga shaxsiy ma’lumot yozmang. So‘zni qurilmangizdagi ovoz xizmati o‘qiydi.'],
    ['O‘chirish', 'Hisobni xohlagan payt o‘chirasiz. Foydalanuvchi nomi, parol izi, so‘zlar va natijalar bazadan darhol o‘chiriladi. Bazaning zaxira nusxalarida ular qisqa muddat qolishi mumkin.'],
    ['Xavfsizlik', 'Ma’lumotlar HTTPS orqali shifrlangan holda uzatiladi.'],
    ['Aloqa', 'Savol bo‘lsa, ilovaning Google Play sahifasidagi email manzilga yozing.'],
  ],
  ru: [
    ['Коротко', 'Uchtil — бесплатный словарь. Без рекламы и слежки, ваши данные не продаются. Имя, телефон и email не спрашиваются.'],
    ['Что хранится', 'Имя пользователя; зашифрованный отпечаток пароля (не сам пароль); выбранные языки; сохранённые и добавленные вами слова и ход их изучения; лучшие результаты квиза и слова, на которых вы ошиблись. Это нужно, чтобы аккаунт работал на любом устройстве.'],
    ['IP-адрес', 'Для защиты от подбора пароля и поддельных аккаунтов попытки входа записываются вместе с IP-адресом. Записи старше суток удаляются при следующей попытке входа. Хостинг также ведёт обычные технические журналы.'],
    ['На вашем телефоне', 'Один cookie для входа (180 дней), выбор языка и уровня и копия слов для работы без интернета. При выходе данные аккаунта удаляются с телефона.'],
    ['Другие сервисы', 'Сайт размещён на Vercel, база данных — на Neon. Если вы нажимаете онлайн-перевод (в переводчике или для слова, которого нет в словаре), этот текст отправляется ИИ на Cloudflare или в сервис MyMemory и не записывается в нашу базу: не вводите туда личные данные. Слова озвучивает голосовой сервис вашего устройства.'],
    ['Удаление', 'Аккаунт можно удалить в любой момент. Имя, отпечаток пароля, слова и результаты сразу удаляются из базы. В резервных копиях базы они могут остаться на короткий срок.'],
    ['Безопасность', 'Данные передаются в зашифрованном виде по HTTPS.'],
    ['Связь', 'С вопросами пишите на email, указанный на странице приложения в Google Play.'],
  ],
  en: [
    ['In short', 'Uchtil is a free dictionary. No ads, no tracking, and your data is not sold. It does not ask for your name, phone number or email.'],
    ['What is stored', 'Your username; a one-way hash of your password (never the password itself); your chosen languages; the words you save or add and how well you know them; your best quiz scores and the words you missed. This lets your account work on any device.'],
    ['IP address', 'To stop password guessing and fake accounts, sign-in attempts are recorded with the IP address. Records older than a day are deleted at the next sign-in attempt. The hosting services also keep ordinary technical logs.'],
    ['On your phone', 'One sign-in cookie (180 days), your language and level choice, and a copy of your words for offline use. Logging out removes the account data from the phone.'],
    ['Other services', 'The site is hosted on Vercel and the database on Neon. If you use online translation (in the translator, or for a word the dictionary lacks), that text is sent to an AI on Cloudflare or to the MyMemory service and is not stored in our database, so do not type personal data there. Words are read aloud by your device’s own speech service.'],
    ['Deletion', 'You can delete your account at any time. The username, password hash, words and scores are removed from the database at once. They may remain in database backups for a short time.'],
    ['Security', 'Data is sent encrypted over HTTPS.'],
    ['Contact', 'For questions, write to the email address on the app’s Google Play page.'],
  ],
};

export function PrivacyPage() {
  const { t, ui } = useApp();
  return (
    <main className="page narrow">
      <Link to="/" className="logo">Uchtil</Link>
      <UiLanguage />
      <h1>{t('privacy')}</h1>
      <section className="panel prose">
        {TEXT[ui].map(([title, text]) => (
          <div key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
        ))}
        <p className="hint">30.12.2026</p>
      </section>
      <Link to="/delete-account" className="link">{t('deleteAccount')}</Link>
    </main>
  );
}
