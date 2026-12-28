# KohaCon27 İstanbul — Resmi Etkinlik PWA Uygulaması

23–27 Ağustos 2027 • **Rami Kütüphanesi, İstanbul** (T.C. Kültür ve Turizm Bakanlığı — KYGM ev sahipliğinde).

React + TypeScript + Vite + Tailwind CSS ile geliştirilmiş, **gerçek zamanlı veritabanı**, **Google ile kimlik doğrulama**, **kameralı QR check-in**, **moderatörlü canlı Soru-Cevap** ve **çevrimdışı PWA desteği** sunan konferans uygulaması.

## Özellikler / Features

- **Program (Schedule):** 5 günlük konferans ve Hackfest takvimi, salon filtreleme, canlı oturum göstergesi (`CANLI / LIVE`) ve kişisel **Programım** favori senkronizasyonu.
- **Konuşmacılar (Speakers):** İsim, kurum, ülke ve etiket araması; oturum bağlantılı detaylı profil penceresi.
- **QR Kart & Görevli Tarayıcı (Digital Badge & Camera Check-in):** Her katılımcıya özel `KC27-IST-XXXXXX` QR yaka kartı üretimi (`qrcode`), cihaz kamerasıyla canlı QR tarama (`jsqr`), mükerrer giriş engeli ve `Hackfest Kit / Lunch` teslim kaydı.
- **Rami Kütüphanesi Haritası (Interactive Venue Map):** Tarihi orta avlu çevresindeki salonlara dokunarak yön tarifi, Wi-Fi bilgisi, sıradaki oturum ve Google Haritalar bağlantısı.
- **Canlı Soru-Cevap (Moderated Live Q&A):** Gerçek zamanlı soru gönderimi, oylama (atomik oy tekilleştirme), onaylama, sabitleme, yanıtlandı işaretleme ve silme.
- **Duyurular & PWA:** Yönetici duyuru yayını, tarayıcı Web Notification testi, TR/EN çift dil desteği, `manifest.webmanifest`, PNG ikonlar ve Service Worker çevrimdışı önbelleği.

---

## 1. Canlı Mimari (Google Cloud Run + Firebase)

Bu depo doğrudan **Google Cloud Run** ve **Firestore Enterprise (`kohacon27-pwa-db`)** üzerinde çalışacak şekilde yapılandırılmıştır:

- `server.js`: `firebase-admin` üzerinden Firestore başlangıç verilerini (`sessions`, `speakers`, `venues`, `announcements`, `questions`) idempotent olarak yükler ve `/api/public/bootstrap` üzerinden oturum açmamış ziyaretçilere güvenli okuma sağlar.
- `firebase-blueprint.json` & `firestore.rules`: En az yetki ilkesiyle hazırlanmış Firestore güvenlik kuralları ve veri şeması.
- `src/firebase.ts`: `signInWithPopup` Google Giriş akışı ve yapılandırılmış hata yönetimi.

Yerel çalıştırma:

```bash
npm install
npm run build
npm start
```

---

## 2. Vercel + Supabase Kurulum Kiti

Depo içinde aynı projeyi **Vercel + Supabase** üzerinde de ayağa kaldırabilmeniz için hazır yapılandırma dosyaları yer almaktadır:

- [`vercel.json`](./vercel.json): Vite SPA yönlendirmeleri ve PWA `sw.js` / `manifest.webmanifest` başlık ayarları.
- [`supabase/schema.sql`](./supabase/schema.sql):
  - `speakers`, `sessions`, `venues`, `profiles`, `favorites`, `checkins`, `questions`, `question_votes`, `announcements` tabloları,
  - `has_role()` ve otomatik oy sayacı tetikleyicisi (`sync_question_votes`),
  - Tüm tablolar için sıkı **Row Level Security (RLS)** politikaları,
  - `supabase_realtime` yayın ayarları,
  - Tüm KohaCon27 İstanbul başlangıç verileri (`seed`).

### Vercel + Supabase Adımları
1. Supabase'de yeni bir proje oluşturun ve **SQL Editor** ekranında [`supabase/schema.sql`](./supabase/schema.sql) içeriğini çalıştırın.
2. İlk yönetici hesabınızla giriş yaptıktan sonra `profiles` tablosunda kendi `app_role` değerinizi `'admin'` olarak güncelleyin.
3. Vercel'de bu GitHub reposunu (`ismailkaraca/kohacon27-pwa`) içe aktarın ve `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` ortam değişkenlerini ekleyin (`vercel.json` derleme ve PWA başlıklarını otomatik ayarlar).
4. Supabase istemcisini doğrudan kullanmak isterseniz `src/firebase.ts` yerine `@supabase/supabase-js` adaptörünü ekleyebilirsiniz.

---

## Proje Dosya Yapısı

```text
├── public/
│   ├── icons/                # icon-192.png, icon-512.png, apple-touch-icon.png
│   ├── manifest.webmanifest  # PWA manifest
│   └── sw.js                 # Çevrimdışı önbellek Service Worker
├── scripts/
│   └── generate-icons.mjs    # Saf Node.js PNG ikon üretici
├── src/
│   ├── components/
│   │   └── QrCameraScanner.tsx
│   ├── data/seedData.ts
│   ├── App.tsx
│   ├── firebase.ts
│   ├── i18n.ts
│   ├── index.css
│   ├── main.tsx
│   └── types.ts
├── supabase/
│   └── schema.sql            # Supabase PostgreSQL + RLS + Realtime + Seed
├── firebase-blueprint.json
├── firestore.rules
├── server.js
└── vercel.json
```

## Lisans

Bu uygulama KohaCon27 İstanbul topluluğu için açık kaynaklı prototip olarak hazırlanmıştır. Üretime açmadan önce `firestore.rules` ve Supabase RLS kurallarını organizasyon politikalarınıza göre gözden geçiriniz.
