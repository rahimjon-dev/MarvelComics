# Uchtil Android ilovasi

https://uchtil.vercel.app saytini to‘liq ekranda ochadigan Google Play ilovasi (Trusted Web Activity). Sayt yangilansa, ilova ham yangilanadi: qayta yuklash faqat belgi, nom yoki Android talablari o‘zgarganda kerak.

Yig‘ish (Android SDK 36, JDK 21, Gradle 8.14):

```bash
UCHTIL_KEYSTORE=/yo‘l/uchtil-upload.jks UCHTIL_KEY_PASSWORD=... gradle :app:bundleRelease
```

- Kalit repozitoriyga qo‘shilmaydi. Har yangi yuklashdan oldin `versionCode` oshiriladi.
- `public/.well-known/assetlinks.json` da yuklash kaliti va Google Play imzolash kalitining SHA-256 izlari turadi. Ular bo‘lmasa, ilova tepasida brauzer qatori ko‘rinadi.
- `-Psinov` bilan yig‘ilgan APK ochilishda xato bo‘lsa, matnini ko‘rsatadi (faqat sinov uchun, Google Play’ga yuklanmaydi).
