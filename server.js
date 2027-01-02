import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import webpush from 'web-push';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configPath = path.join(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));

const adminApp = getApps().length
  ? getApps()[0]
  : initializeApp({ projectId: firebaseConfig.projectId });

const adminAuth = getAuth(adminApp);
const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

const SEED_SPEAKERS = [
  {
    id: 'spk-1',
    name: 'Dr. Ahmet Demir',
    roleTr: 'Kütüphane Sistemleri Daire Başkanı',
    roleEn: 'Head of Library Systems',
    org: 'T.C. Kültür ve Turizm Bakanlığı (KYGM)',
    country: 'TR',
    flag: '🇹🇷',
    initials: 'AD',
    color: 'bg-koha-600',
    tags: ['National Scale', 'Koha Architecture', 'Public Libraries'],
    bioTr:
      "Türkiye genelindeki 1.300'den fazla halk kütüphanesinin tek bir Koha otomasyon mimarisinde birleştirilmesi ve ölçeklenebilir açık kaynak dönüşümü süreçlerini yönetmektedir.",
    bioEn:
      'Leads the nationwide Koha ILS architecture unifying over 1,300 public libraries across Türkiye under the Directorate General for Libraries and Publications (KYGM).',
  },
  {
    id: 'spk-2',
    name: 'Aroha Williams',
    roleTr: 'Koha Çekirdek Geliştirici',
    roleEn: 'Koha Core Developer & Release Maintainer',
    org: 'Catalyst Open Source',
    country: 'NZ',
    flag: '🇳🇿',
    initials: 'AW',
    color: 'bg-bosphorus-600',
    tags: ['Core Dev', 'Elasticsearch', 'Performance'],
    bioTr:
      'Koha açık kaynak topluluğunda 10 yılı aşkın süredir sürüm yönetimi, Elasticsearch indeksleme performansı ve erişilebilirlik iyileştirmeleri üzerine çalışmaktadır.',
    bioEn:
      'Over a decade contributing to Koha release maintenance, high-throughput Elasticsearch indexing, and OPAC accessibility.',
  },
  {
    id: 'spk-3',
    name: 'Lukas Lindner',
    roleTr: 'API & Entegrasyon Mimarı',
    roleEn: 'REST API & Integrations Architect',
    org: 'LMSCloud Europe',
    country: 'DE',
    flag: '🇩🇪',
    initials: 'LL',
    color: 'bg-slate-700',
    tags: ['REST API', 'OpenAPI', 'Microservices'],
    bioTr:
      'Koha REST API standartları, OpenAPI dokümantasyonu ve üçüncü parti keşif sistemleri ile gerçek zamanlı entegrasyonlar geliştirmektedir.',
    bioEn:
      'Specializes in Koha REST API standards, OpenAPI specifications, and modern discovery layer integrations.',
  },
  {
    id: 'spk-4',
    name: 'Zeynep Kaya',
    roleTr: 'Kıdemli Kataloglama & MARC21 Uzmanı',
    roleEn: 'Senior Cataloging & Metadata Specialist',
    org: 'Rami Kütüphanesi',
    country: 'TR',
    flag: '🇹🇷',
    initials: 'ZK',
    color: 'bg-emerald-700',
    tags: ['MARC21', 'RDA', 'Linked Data'],
    bioTr:
      'Rami Kütüphanesi bünyesinde RDA standartları, otorite kayıtları ve Koha kataloglama iş akışlarının modernizasyonu üzerine çalışmalar yürütmektedir.',
    bioEn:
      'Focuses on RDA cataloging workflows, authority control, and Linked Open Data adoption at Rami Library.',
  },
  {
    id: 'spk-5',
    name: 'Tomasz Kowalski',
    roleTr: 'QA Ekibi & Hackfest Koordinatörü',
    roleEn: 'QA Team Lead & Hackfest Coordinator',
    org: 'OpenLib Polska',
    country: 'PL',
    flag: '🇵🇱',
    initials: 'TK',
    color: 'bg-amber-600',
    tags: ['QA', 'Bugzilla', 'Hackfest'],
    bioTr:
      'Koha Bugzilla kalite güvence (QA) süreçleri, yeni geliştiricilerin topluluğa kazandırılması ve uluslararası Hackfest organizasyonlarında aktif rol almaktadır.',
    bioEn:
      'Coordinates Koha QA workflows, mentors new contributors on Bugzilla patch testing, and facilitates international Hackfest sprints.',
  },
];

const SEED_SESSIONS = [
  {
    id: 'ses-1',
    day: 1,
    time: '09:30 – 10:45',
    hall: 'F1 Main Auditorium',
    isLive: true,
    speakerIds: ['spk-1'],
    titleTr: "Açılış Töreni & Türkiye'nin 1.300+ Halk Kütüphanesi Koha Mimarisi",
    titleEn: "Opening Ceremony & Türkiye's 1,300+ Public Libraries Koha Architecture",
    descTr:
      'KYGM ev sahipliğinde KohaCon27 açılışı ve dünyanın en büyük ulusal Koha kurulumlarından birinin teknik hikayesi.',
    descEn:
      "Official KohaCon27 welcome by KYGM and architectural deep-dive into one of the world's largest national Koha deployments.",
  },
  {
    id: 'ses-2',
    day: 1,
    time: '11:15 – 12:15',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-2'],
    titleTr: 'Yüksek Ölçekte Elasticsearch ve Koha Performans Optimizasyonu',
    titleEn: 'Elasticsearch & Koha Performance at Scale',
    descTr: 'Milyonlarca bibliyografik kayıtta arama gecikmesini düşürme ve indeksleme stratejileri.',
    descEn: 'Indexing strategies and query tuning for multi-million bibliographic record catalogs.',
  },
  {
    id: 'ses-3',
    day: 1,
    time: '14:00 – 15:30',
    hall: 'Rami Courtyard',
    isLive: false,
    speakerIds: ['spk-4'],
    titleTr: 'Hoş Geldiniz Kahvesi & Rami Kütüphanesi Tarihi Avlu Turu',
    titleEn: 'Welcome Coffee & Guided Rami Library Courtyard Tour',
    descTr: "Rami Kışlası'ndan modern kültür kampüsüne dönüşüm ve katılımcılar arası tanışma.",
    descEn: 'Networking over Turkish coffee and a guided tour of the historic Rami Library courtyard.',
  },
  {
    id: 'ses-4',
    day: 2,
    time: '10:00 – 11:00',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-3'],
    titleTr: 'Koha REST API & Modern Kurumsal Entegrasyonlar',
    titleEn: 'Koha REST API & Modern Integrations',
    descTr: 'OpenAPI ile mobil uygulamalar, e-devlet kimlik doğrulama ve harici servis bağlantıları.',
    descEn: "Building mobile apps, SSO gateways, and external service connectors using Koha's REST API.",
  },
  {
    id: 'ses-5',
    day: 2,
    time: '11:30 – 12:30',
    hall: 'F2 Seminar Hall',
    isLive: false,
    speakerIds: ['spk-4'],
    titleTr: "Koha'da RDA, Otorite Kayıtları ve Bağlı Açık Veri (Linked Data)",
    titleEn: 'RDA, Authority Control & Linked Open Data in Koha',
    descTr: 'Kataloglama kalitesini artıran pratik iş akışları ve çok dilli otorite yönetimi.',
    descEn: 'Practical workflows for multilingual authority management and Linked Data readiness.',
  },
  {
    id: 'ses-6',
    day: 3,
    time: '10:30 – 12:00',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-2', 'spk-3', 'spk-5'],
    titleTr: 'Topluluk Kısa Sunumları (Community Lightning Talks)',
    titleEn: 'Community Lightning Talks (5-Min Demos)',
    descTr: 'Dünyanın dört bir yanından kütüphaneci ve geliştiricilerin 5 dakikalık hızlı proje sunumları.',
    descEn: 'Fast-paced 5-minute showcases of plugins, OPAC themes, and library stories from global attendees.',
  },
  {
    id: 'ses-7',
    day: 4,
    time: '09:30 – 17:00',
    hall: 'Hackfest Lab',
    isLive: false,
    speakerIds: ['spk-5', 'spk-2'],
    titleTr: 'Hackfest 1. Gün: Hata Avı (Bug Squashing) & Yama Testi',
    titleEn: 'Hackfest Day 1: Bug Squashing & Patch Testing Sprint',
    descTr: 'Koha Testing Docker kurulumu, Bugzilla sign-off eğitimi ve canlı kod geliştirme masaları.',
    descEn: 'Hands-on Koha Testing Docker setup, Bugzilla sign-off mentoring, and collaborative coding tables.',
  },
  {
    id: 'ses-8',
    day: 5,
    time: '14:30 – 16:00',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-1', 'spk-5'],
    titleTr: 'Hackfest Çıktıları, KohaCon28 Duyurusu ve Kapanış',
    titleEn: 'Hackfest Demos, KohaCon28 Handover & Closing Ceremony',
    descTr: 'İki günde tamamlanan yamaların sunumu ve İstanbul kapanış konuşması.',
    descEn: 'Showcase of merged patches, community awards, and official closing of KohaCon27 İstanbul.',
  },
  // --- DAY 1 (4 additional = 7 total) ---
  {
    id: 'ses-9',
    day: 1,
    time: '08:30 – 09:30',
    hall: 'Rami Courtyard',
    isLive: false,
    speakerIds: ['spk-1'],
    titleTr: 'Kayıt, Yaka Kartı Teslimi ve Hoş Geldiniz Kahvaltısı',
    titleEn: 'Registration, Badge Pickup & Welcome Breakfast',
    descTr: 'QR yaka kartı taraması, konferans çantası teslimi ve açılış öncesi çay-kahve ikramı.',
    descEn: 'QR badge check-in, welcome kit collection, and morning refreshments before the opening keynote.',
  },
  {
    id: 'ses-10',
    day: 1,
    time: '12:30 – 14:00',
    hall: 'Rami Courtyard',
    isLive: false,
    speakerIds: [],
    titleTr: 'Öğle Yemeği & Topluluk Tanışma Masaları',
    titleEn: 'Lunch Break & Community Networking Tables',
    descTr: 'Doğu Avlu alanında öğle yemeği ve bölgesel Koha kullanıcı grupları buluşması.',
    descEn: 'Lunch served in the East Courtyard with regional Koha user group meet-up tables.',
  },
  {
    id: 'ses-11',
    day: 1,
    time: '15:45 – 16:45',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-1', 'spk-3'],
    titleTr: 'Küresel Koha Yol Haritası: 2027 ve Sonrası Sürüm Planı',
    titleEn: 'Global Koha Roadmap: 2027 & Beyond Release Vision',
    descTr: 'Gelecek Koha sürümlerinde öncelikli modüller, topluluk yönetişimi ve güvenlik hedefleri.',
    descEn: 'Upcoming release milestones, core module priorities, governance, and security initiatives.',
  },
  {
    id: 'ses-12',
    day: 1,
    time: '17:00 – 18:00',
    hall: 'F2 Seminar Hall',
    isLive: false,
    speakerIds: ['spk-4', 'spk-5'],
    titleTr: 'Kütüphanelerde Açık Kaynak Kültür ve Türkiye Deneyimi',
    titleEn: 'Open Source Culture in Libraries: Lessons from Türkiye',
    descTr: 'Kamu ve üniversite kütüphanelerinin ticari sistemlerden Koha’ya geçiş hikayeleri.',
    descEn: 'Case studies of public and academic libraries migrating from proprietary ILS platforms to Koha.',
  },
  // --- DAY 2 (5 additional = 7 total) ---
  {
    id: 'ses-13',
    day: 2,
    time: '09:00 – 09:45',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-2'],
    titleTr: 'Koha OPAC Arayüzünde Erişilebilirlik (WCAG 2.2) ve Mobil Tasarım',
    titleEn: 'OPAC Accessibility (WCAG 2.2) & Mobile-First UX',
    descTr: 'Görme engelli kullanıcılar, ekran okuyucular ve mobil cihazlar için modern OPAC temaları.',
    descEn: 'Designing inclusive, screen-reader friendly, responsive OPAC interfaces for all patrons.',
  },
  {
    id: 'ses-14',
    day: 2,
    time: '12:30 – 13:45',
    hall: 'Rami Courtyard',
    isLive: false,
    speakerIds: [],
    titleTr: 'Öğle Yemeği & Eklenti (Plugin) Sergisi',
    titleEn: 'Lunch Break & Community Plugin Showcase',
    descTr: 'Yerli ve uluslararası ekiplerin geliştirdiği Koha eklentilerinin masa başı tanıtımları.',
    descEn: 'Informal demos of open-source Koha plugins built by libraries and vendors worldwide.',
  },
  {
    id: 'ses-15',
    day: 2,
    time: '14:00 – 15:00',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-5'],
    titleTr: 'Koha Güvenliği: OWASP Standartları, Kimlik Doğrulama ve Denetim',
    titleEn: 'Securing Koha: OWASP Hardening, SSO & Audit Logging',
    descTr: 'OAuth2/OIDC entegrasyonu, WAF yapılandırması ve çok şubeli sistemlerde rol bazlı yetkiler.',
    descEn: 'Production hardening with OIDC/SAML SSO, rate limiting, and granular staff permissions.',
  },
  {
    id: 'ses-16',
    day: 2,
    time: '15:15 – 16:15',
    hall: 'F2 Seminar Hall',
    isLive: false,
    speakerIds: ['spk-3'],
    titleTr: 'Veri Göçü Atölyesi: MARC21 Temizleme ve Toplu Aktarım',
    titleEn: 'Migration Workshop: Cleaning MARC21 & Bulk Imports',
    descTr: 'Eski kütüphane otomasyonlarından Koha’ya kayıpsız veri dönüşümü için pratik reçeteler.',
    descEn: 'Hands-on strategies for normalizing legacy bibliographic, patron, and circulation data.',
  },
  {
    id: 'ses-17',
    day: 2,
    time: '16:30 – 17:30',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-1', 'spk-2', 'spk-4'],
    titleTr: 'Panel: Konsorsiyum Kütüphanelerinde Koha Yönetimi',
    titleEn: 'Panel: Managing Koha Across Large Library Consortia',
    descTr: 'Ortak kataloglama, şubeler arası ödünç verme (ILL) ve merkezi bakım deneyimleri.',
    descEn: 'Shared cataloging, interlibrary loan workflows, and centralized DevOps for consortia.',
  },
  // --- DAY 3 (6 additional = 7 total) ---
  {
    id: 'ses-18',
    day: 3,
    time: '09:15 – 10:15',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-2'],
    titleTr: 'Yapay Zeka ve Kütüphane Katalogları: Semantik Arama Denemeleri',
    titleEn: 'AI & Library Catalogs: Practical Semantic Search Pilots',
    descTr: 'Koha kayıtlarında vektör arama, akıllı öneri sistemleri ve veri gizliliği dengesi.',
    descEn: 'Exploring vector search, discovery assistants, and privacy-preserving AI in Koha.',
  },
  {
    id: 'ses-19',
    day: 3,
    time: '12:15 – 13:30',
    hall: 'Rami Courtyard',
    isLive: false,
    speakerIds: [],
    titleTr: 'Öğle Yemeği & Rami Kütüphanesi Çocuk/Gençlik Bölümü Gezisi',
    titleEn: 'Lunch Break & Youth Library Wing Tour',
    descTr: 'Avluda öğle molası ve kütüphanenin özel eğitim/atölye alanlarının incelenmesi.',
    descEn: 'Midday break with an optional tour of Rami Library’s dedicated youth and reading spaces.',
  },
  {
    id: 'ses-20',
    day: 3,
    time: '13:45 – 14:45',
    hall: 'F2 Seminar Hall',
    isLive: false,
    speakerIds: ['spk-4'],
    titleTr: 'Çok Dilli Çeviri Sprinti: Koha Arayüzünü Türkçeleştirme',
    titleEn: 'Translation Sprint: Localizing Koha & Community Best Practices',
    descTr: 'Weblate üzerinden aktif çeviri akışı, terim birliği ve sağdan sola (RTL) dil desteği.',
    descEn: 'Collaborative Weblate workflow, glossary consistency, and RTL language improvements.',
  },
  {
    id: 'ses-21',
    day: 3,
    time: '15:00 – 16:00',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-3'],
    titleTr: 'Otomatik Raporlama, SQL İpuçları ve Görsel Panolar',
    titleEn: 'Advanced Reporting, SQL Recipes & Analytics Dashboards',
    descTr: 'Dolaşım ve dermeyi analiz etmek için hazır SQL raporları ve dış BI araçlarıyla bağlantı.',
    descEn: 'Reusable SQL queries and API exports for circulation analytics and executive dashboards.',
  },
  {
    id: 'ses-22',
    day: 3,
    time: '16:15 – 17:15',
    hall: 'F2 Seminar Hall',
    isLive: false,
    speakerIds: ['spk-5'],
    titleTr: 'Koha Testing Docker (KTD) Kurulumu ve Hackfest Hazırlığı',
    titleEn: 'Koha Testing Docker (KTD) Setup & Hackfest Prep',
    descTr: 'Yarınki Hackfest’e başlamadan önce geliştirme ortamınızı 30 dakikada hazır hale getirin.',
    descEn: 'Get your laptop ready for tomorrow’s Hackfest sprint with a guided KTD walkthrough.',
  },
  {
    id: 'ses-23',
    day: 3,
    time: '18:00 – 20:00',
    hall: 'Rami Courtyard',
    isLive: false,
    speakerIds: ['spk-1', 'spk-4'],
    titleTr: 'Kültür Programı & İstanbul Akşam Buluşması',
    titleEn: 'Social Evening & İstanbul Cultural Gathering',
    descTr: 'Canlı müzik, geleneksel ikramlar ve uluslararası katılımcılarla akşam sohbeti.',
    descEn: 'Evening reception in the courtyard with local music and international community networking.',
  },
  // --- DAY 4: HACKFEST 1 (6 additional = 7 total, WITH PARALLEL TRACKS!) ---
  {
    id: 'ses-24',
    day: 4,
    time: '09:30 – 10:30',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-5'],
    titleTr: 'Hackfest Açılış Brifingi & Masa Dağılımı',
    titleEn: 'Hackfest Kickoff Briefing & Table Matching',
    descTr: 'Günlük hedefler, yeni başlayanlar için mentorluk masaları ve görev listelerinin paylaşımı.',
    descEn: 'Daily sprint goals, newcomer mentoring tables, and Bugzilla priority queue overview.',
  },
  {
    id: 'ses-25',
    day: 4,
    time: '10:30 – 12:30',
    hall: 'F2 Seminar Hall',
    isLive: false,
    speakerIds: ['spk-3'],
    titleTr: '[Paralel] REST API & Eklenti Geliştirme Masası',
    titleEn: '[Parallel Track] REST API & Plugin Development Table',
    descTr: 'Yeni uç noktalar tasarlama, test yazma ve gerçek kütüphane eklentilerini paketleme.',
    descEn: 'Designing OpenAPI specs, writing Perl/JS plugin hooks, and packaging community plugins.',
  },
  {
    id: 'ses-26',
    day: 4,
    time: '10:30 – 12:30',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-4'],
    titleTr: '[Paralel] Kataloglama, RDA ve Şablon Test Masası',
    titleEn: '[Parallel Track] Cataloging, RDA & Template Testing',
    descTr: 'Kod yazmayan katılımcılar için iş akışı testi, dokümantasyon ve çeviri katkısı.',
    descEn: 'Non-coding sprint focused on cataloging workflows, documentation, and translations.',
  },
  {
    id: 'ses-27',
    day: 4,
    time: '13:30 – 15:30',
    hall: 'Hackfest Lab',
    isLive: false,
    speakerIds: ['spk-2'],
    titleTr: '[Paralel] Elasticsearch & Arama Hata Avı',
    titleEn: '[Parallel Track] Elasticsearch & Search Bug Squashing',
    descTr: 'Türkçe/çok dilli sıralama, kök bulma ve indeksleme sorunlarına canlı yama üretimi.',
    descEn: 'Collaborative sprint tackling multilingual collation, stemming, and indexing bugs.',
  },
  {
    id: 'ses-28',
    day: 4,
    time: '13:30 – 15:30',
    hall: 'F2 Seminar Hall',
    isLive: false,
    speakerIds: ['spk-1'],
    titleTr: '[Paralel] Dokümantasyon ve Eğitim Kılavuzu Atölyesi',
    titleEn: '[Parallel Track] Manual Documentation & Training Guides',
    descTr: 'Koha resmi kullanım kılavuzunun güncellenmesi ve ekran görüntülerinin yenilenmesi.',
    descEn: 'Updating the official Koha manual, screenshots, and newcomer onboarding guides.',
  },
  {
    id: 'ses-29',
    day: 4,
    time: '16:00 – 17:30',
    hall: 'Rami Courtyard',
    isLive: false,
    speakerIds: ['spk-5', 'spk-2'],
    titleTr: 'Hackfest 1. Gün Ara Sunumları & Kahve Molası',
    titleEn: 'Hackfest Day 1 Lightning Progress & Coffee Wrap-up',
    descTr: 'Her masadan 2 dakikalık ilerleme özeti ve ertesi günün hedef planlaması.',
    descEn: 'Rapid 2-minute updates from every sprint table and planning for Day 2.',
  },
  // --- DAY 5: HACKFEST 2 & CLOSING (6 additional = 7 total, WITH PARALLEL TRACKS!) ---
  {
    id: 'ses-30',
    day: 5,
    time: '09:30 – 11:30',
    hall: 'Hackfest Lab',
    isLive: false,
    speakerIds: ['spk-5'],
    titleTr: '[Paralel] Hızlı Yama İnceleme & QA (Quality Assurance) Maratonu',
    titleEn: '[Parallel Track] Fast-Track Sign-off & QA Marathon',
    descTr: 'İlk gün üretilen yamaların test edilip Passed QA durumuna taşınması.',
    descEn: 'Testing Day 1 patches thoroughly to help push them through sign-off and QA.',
  },
  {
    id: 'ses-31',
    day: 5,
    time: '09:30 – 11:30',
    hall: 'F2 Seminar Hall',
    isLive: false,
    speakerIds: ['spk-2'],
    titleTr: '[Paralel] Mobil OPAC, CSS ve Tema İyileştirme Atölyesi',
    titleEn: '[Parallel Track] Mobile OPAC, CSS & Theme Polishing',
    descTr: 'OPAC görünümü, karanlık mod kontrastı ve erişilebilirlik yamalarının tamamlanması.',
    descEn: 'Polishing OPAC responsiveness, contrast ratios, and accessible UI components.',
  },
  {
    id: 'ses-32',
    day: 5,
    time: '09:30 – 11:30',
    hall: 'Rami Courtyard',
    isLive: false,
    speakerIds: ['spk-4'],
    titleTr: '[Paralel] Yeni Kullanıcılar İçin Koha Soru-Cevap Kliniği',
    titleEn: '[Parallel Track] Newcomer Koha Help Clinic',
    descTr: 'Kütüphanesinde Koha kullanan veya geçmeyi planlayan ekipler için birebir danışmanlık.',
    descEn: 'Drop-in Q&A clinic for libraries running or planning their Koha deployment.',
  },
  {
    id: 'ses-33',
    day: 5,
    time: '11:45 – 13:00',
    hall: 'Hackfest Lab',
    isLive: false,
    speakerIds: ['spk-3'],
    titleTr: 'Test Otomasyonu & Cypress/Playwright Demo',
    titleEn: 'Test Automation & Cypress/Playwright Live Demo',
    descTr: 'Koha için uçtan uca tarayıcı testleri yazmanın hızlı ve güvenilir yolları.',
    descEn: 'Writing reliable end-to-end automated regression tests for Koha workflows.',
  },
  {
    id: 'ses-34',
    day: 5,
    time: '13:00 – 14:15',
    hall: 'Rami Courtyard',
    isLive: false,
    speakerIds: [],
    titleTr: 'Veda Öğle Yemeği & Toplu Hatıra Fotoğrafı',
    titleEn: 'Farewell Lunch & Official Group Photo',
    descTr: 'Rami Kütüphanesi Orta Avlu’da tüm katılımcılarla toplu fotoğraf çekimi.',
    descEn: 'Farewell lunch and the official KohaCon27 group photo in the Central Courtyard.',
  },
  {
    id: 'ses-35',
    day: 5,
    time: '16:00 – 16:45',
    hall: 'F1 Main Auditorium',
    isLive: false,
    speakerIds: ['spk-1', 'spk-4'],
    titleTr: 'Sertifika Bilgilendirmesi & Vedalaşma',
    titleEn: 'Certificate Info & Community Farewell',
    descTr: 'Dijital katılım sertifikalarının indirilmesi ve bir sonraki buluşma için iyi dilekler.',
    descEn: 'How to download your digital certificate of attendance and farewell remarks.',
  },
];

const SEED_VENUES = [
  {
    id: 'f1-main-auditorium',
    zoneKey: 'F1 Main Auditorium',
    titleTr: 'F1 Büyük Salon (Ana Oditoryum)',
    titleEn: 'F1 Main Auditorium',
    badge: '500 Kişi • Doğu Kanadı',
    descTr:
      'Açılış töreni, ana konuşmalar, paneller ve kapanış oturumlarının gerçekleştiği ana konferans salonu. Simultane çeviri (TR/EN) desteklidir.',
    descEn:
      'Main conference hall for keynotes, panels, and ceremonies. Simultaneous interpretation (TR/EN) headsets available at the entrance.',
    dirTr: "Ana kapıdan girip Orta Avlu'yu sağınızdan takip ederek 80 metre ilerleyin (Doğu Kanadı Girişi).",
    dirEn: 'Enter the main gate and walk 80m along the right side of the Central Courtyard (East Wing).',
    wifi: 'KohaCon27_Guest • Engelsiz Erişim / Wheelchair Accessible',
    nextSessionId: 'ses-1',
  },
  {
    id: 'f2-seminar-hall',
    zoneKey: 'F2 Seminar Hall',
    titleTr: 'F2 Seminer Salonu',
    titleEn: 'F2 Seminar Hall',
    badge: '120 Kişi • Kuzey Kanadı',
    descTr: 'Kataloglama, MARC21, RDA ve kütüphane yönetimi odaklı paralel oturumlar için tasarlanmış salon.',
    descEn: 'Dedicated hall for parallel tracks covering cataloging, MARC21, RDA, and library administration.',
    dirTr: "Orta Avlu'nun kuzey yürüyüş yolundan düz ilerleyin, F2 tabelasını takip edin.",
    dirEn: 'Follow the northern courtyard walkway straight ahead to the F2 entrance.',
    wifi: 'KohaCon27_Guest • Asansör & Rampa Mevcut',
    nextSessionId: 'ses-5',
  },
  {
    id: 'hackfest-lab',
    zoneKey: 'Hackfest Lab',
    titleTr: 'Hackfest Laboratuvarı',
    titleEn: 'Hackfest Lab',
    badge: '150 Kişi • Batı Kanadı',
    descTr:
      '26–27 Ağustos Hackfest günleri boyunca yüksek hızlı fiber internet, masa prizleri ve grup çalışma masaları ile donatılmış alan.',
    descEn:
      'Equipped with high-speed fiber Wi-Fi, power strips at every table, and collaborative sprint pods for Hackfest days.',
    dirTr: 'Ana kapıdan girdikten sonra sol kanat koridorunu 60 metre takip edin.',
    dirEn: 'From the main gate, follow the West Wing corridor for 60 meters.',
    wifi: 'KohaCon27_Hackfest (5GHz) • Power Strips Ready',
    nextSessionId: 'ses-7',
  },
  {
    id: 'rami-courtyard',
    zoneKey: 'Rami Courtyard',
    titleTr: 'Rami Orta Avlu (Millet Bahçesi)',
    titleEn: 'Rami Central Courtyard',
    badge: 'Açık Hava • Merkez',
    descTr:
      "Tarihi Rami Kışlası'nın kalbindeki geniş yeşil avlu. Açık hava networking, toplu fotoğraf çekimi ve dinlenme alanı.",
    descEn:
      'Iconic historic green courtyard at the heart of Rami Library. Used for outdoor networking, group photos, and breaks.',
    dirTr: 'Kayıt masasının hemen arkasındaki kemerli geçitten doğrudan ulaşabilirsiniz.',
    dirEn: 'Directly accessible through the arched passage behind the Registration Desk.',
    wifi: 'KohaCon27_Guest • Açık Alan / Open Air',
    nextSessionId: 'ses-3',
  },
  {
    id: 'registration-desk',
    zoneKey: 'Registration Desk',
    titleTr: 'Kayıt & QR Check-in Masası',
    titleEn: 'Registration & QR Check-in Desk',
    badge: 'Güney Ana Giriş',
    descTr: 'QR yaka kartı doğrulama, konferans çantası teslimi ve uluslararası katılımcı karşılama noktası.',
    descEn: 'QR badge scanning, conference swag kit pickup, and attendee welcome desk.',
    dirTr: "Rami Kütüphanesi Ana Giriş Kapısı'nın hemen iç kısmında yer alır.",
    dirEn: 'Located immediately inside the Rami Library Main Entrance Gate.',
    wifi: '08:30 – 17:30 Açık / Open Daily',
    nextSessionId: '',
  },
  {
    id: 'coffee-tea-lounge',
    zoneKey: 'Coffee & Tea Lounge',
    titleTr: 'Kahve & Çay İkram Alanı',
    titleEn: 'Coffee & Tea Lounge',
    badge: 'Doğu Avlu Kenarı',
    descTr: 'Oturum aralarında Türk kahvesi, çay, soğuk içecekler ve geleneksel ikramların sunulduğu buluşma alanı.',
    descEn: 'Turkish coffee, tea, refreshments, and snacks served during all conference breaks.',
    dirTr: 'F1 Büyük Salon çıkışının hemen karşısında, avlu kenarındadır.',
    dirEn: 'Directly across from the F1 Main Auditorium exit facing the courtyard.',
    wifi: 'Gün boyu ikram / All-day refreshments',
    nextSessionId: '',
  },
  {
    id: 'prayer-room',
    zoneKey: 'Prayer Room',
    titleTr: 'Mescit & Dinlenme',
    titleEn: 'Prayer Room (Mescit)',
    badge: 'Batı Kanadı',
    descTr: 'Kadın ve erkek katılımcılar için ayrı abdesthane ve sessiz ibadet alanı.',
    descEn: 'Quiet prayer rooms with ablution facilities for male and female attendees.',
    dirTr: 'Hackfest Lab yanındaki iç koridordan 20 metre ileride.',
    dirEn: '20 meters past the Hackfest Lab along the inner corridor.',
    wifi: 'Sessiz Alan / Quiet Zone',
    nextSessionId: '',
  },
  {
    id: 'info-desk',
    zoneKey: 'Info Desk',
    titleTr: 'Danışma & Ulaşım Masası',
    titleEn: 'Info & Shuttle Desk',
    badge: 'Güney Kanadı',
    descTr: 'İstanbul ulaşım kartı, servis (shuttle) saatleri, şehir turu ve acil destek bilgileri.',
    descEn: 'Shuttle bus schedules, Istanbulkart transit help, city tips, and accessibility support.',
    dirTr: "Kayıt Masası'nın hemen sağında yer alır.",
    dirEn: 'Located immediately to the right of the Registration Desk.',
    wifi: 'TR / EN Destek / Bilingual Staff',
    nextSessionId: '',
  },
];

const SEED_ANNOUNCEMENTS = [
  {
    id: 'ann-1',
    authorId: 'system_seed',
    titleTr: "Rami Kütüphanesi'ne Hoş Geldiniz!",
    titleEn: 'Welcome to Rami Library, İstanbul!',
    bodyTr:
      'KohaCon27 başladı! Resmi program ve güncellemeler için kohacon27.ktb.gov.tr adresini de takip edebilirsiniz.',
    bodyEn: 'Welcome to KohaCon27! Check this feed or kohacon27.ktb.gov.tr for live updates.',
    timeLabel: '08:45',
  },
  {
    id: 'ann-2',
    authorId: 'system_seed',
    titleTr: 'Konferans Wi-Fi & Servis Bilgileri',
    titleEn: 'Conference Wi-Fi & Shuttle Bus Times',
    bodyTr:
      "Wi-Fi Ağı: KohaCon27_Guest • Şifre: Rami2027. Taksim ve Eminönü servisleri 17:45'te ana kapıdan kalkacaktır.",
    bodyEn:
      'Wi-Fi: KohaCon27_Guest • Pass: Rami2027. Evening shuttles to Taksim & Eminönü depart at 17:45 from the Main Gate.',
    timeLabel: '09:10',
  },
  {
    id: 'ann-3',
    authorId: 'system_seed',
    titleTr: 'Hackfest Kayıt ve Masa Seçimi',
    titleEn: 'Hackfest Registration & Table Sign-up',
    bodyTr:
      '26–27 Ağustos Hackfest günleri için çalışma masası tercihlerinizi Danışma Masasına iletebilirsiniz.',
    bodyEn: 'Please confirm your Hackfest sprint table at the Info Desk before Wednesday 16:00.',
    timeLabel: '10:00',
  },
];

const SEED_QUESTIONS = [
  {
    id: 'q-seed-1',
    sessionId: 'ses-1',
    authorId: 'system_seed',
    authorName: 'Lukas L.',
    text: 'How are regional backups and failover handled across 1,300+ public libraries in Türkiye?',
    votes: 0,
    voterIds: [],
    approved: true,
    answered: false,
    pinned: true,
  },
  {
    id: 'q-seed-2',
    sessionId: 'ses-1',
    authorId: 'system_seed',
    authorName: 'Merve K.',
    text: 'Ulusal Koha kurulumunda Elasticsearch sürüm yükseltmeleri kesintisiz nasıl yapılıyor?',
    votes: 0,
    voterIds: [],
    approved: true,
    answered: true,
    pinned: false,
  },
  {
    id: 'q-seed-3',
    sessionId: 'ses-1',
    authorId: 'system_seed',
    authorName: 'Anonim',
    text: 'Hackfest günleri için önceden Docker imajını indirmemiz gerekiyor mu?',
    votes: 0,
    voterIds: [],
    approved: false,
    answered: false,
    pinned: false,
  },
];

let seedPromise = null;
async function ensureSeedData() {
  if (!seedPromise) {
    seedPromise = (async () => {
      const marker = await db.collection('sessions').doc('ses-1').get();
      if (marker.exists) return;

      const batch = db.batch();
      for (const sp of SEED_SPEAKERS) {
        batch.set(db.collection('speakers').doc(sp.id), sp);
      }
      for (const s of SEED_SESSIONS) {
        batch.set(db.collection('sessions').doc(s.id), s);
      }
      for (const v of SEED_VENUES) {
        batch.set(db.collection('venues').doc(v.id), v);
      }
      SEED_ANNOUNCEMENTS.forEach(({ id, ...data }) => {
        batch.set(db.collection('announcements').doc(id), {
          ...data,
          createdAt: FieldValue.serverTimestamp(),
        });
      });
      SEED_QUESTIONS.forEach(({ id, ...data }) => {
        batch.set(db.collection('questions').doc(id), {
          ...data,
          createdAt: FieldValue.serverTimestamp(),
        });
      });
      await batch.commit();
      invalidateCatalogCache();
      console.log('Seeded initial KohaCon27 conference collections.');
    })().catch((err) => {
      seedPromise = null;
      console.error('Seed failed:', err);
    });
  }
  return seedPromise;
}

let backfillPromise = null;
async function ensureExpandedSchedule() {
  if (!backfillPromise) {
    backfillPromise = (async () => {
      const checkDoc = await db.collection('sessions').doc('ses-35').get();
      if (checkDoc.exists) return;
      const existingSnap = await db.collection('sessions').get();
      const existingIds = new Set(existingSnap.docs.map((d) => d.id));
      const missing = SEED_SESSIONS.filter((s) => !existingIds.has(s.id));
      if (missing.length === 0) return;
      const batch = db.batch();
      for (const s of missing) {
        batch.set(db.collection('sessions').doc(s.id), s);
      }
      await batch.commit();
      invalidateCatalogCache();
      console.log(`Added ${missing.length} expanded draft sessions.`);
    })().catch((err) => {
      backfillPromise = null;
      console.error('Expanded schedule backfill failed:', err);
    });
  }
  return backfillPromise;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

const ADMIN_EMAILS = new Set(['ismail.krc@gmail.com', 'm.eneskale@gmail.com']);

function isVerifiedAdminUser(decoded) {
  return Boolean(
    decoded &&
      decoded.email_verified === true &&
      ADMIN_EMAILS.has(String(decoded.email || '').toLowerCase())
  );
}

function sanitizeHttpUrl(raw, maxLen = 400) {
  const s = String(raw || '')
    .replace(/[\x00-\x1f\x7f]+/g, '')
    .trim()
    .slice(0, maxLen);
  if (!s || s.startsWith('//')) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^https?:\/\//i.test(s)) return '';
  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withProto);
    if ((u.protocol === 'http:' || u.protocol === 'https:') && u.hostname) {
      return u.toString().slice(0, maxLen);
    }
  } catch {
    // invalid URL
  }
  return '';
}

let bootstrapCache = null;
let bootstrapCachedAt = 0;
let bootstrapInflight = null;
let catalogVersion = Date.now();
const CACHE_TTL_MS = 600_000;

let overviewCache = null;
let overviewCachedAt = 0;
const OVERVIEW_TTL_MS = 30_000;

function invalidateCatalogCache() {
  bootstrapCache = null;
  bootstrapCachedAt = 0;
  catalogVersion = Date.now();
}

function invalidateOverviewCache() {
  overviewCache = null;
  overviewCachedAt = 0;
}

function serializeDoc(docSnap) {
  const data = docSnap.data();
  const out = { id: docSnap.id, ...data };
  if (out.createdAt && typeof out.createdAt.toMillis === 'function') {
    out.createdAt = out.createdAt.toMillis();
  }
  if (out.updatedAt && typeof out.updatedAt.toMillis === 'function') {
    out.updatedAt = out.updatedAt.toMillis();
  }
  return out;
}

async function generateUniqueRegId() {
  for (let i = 0; i < 5; i++) {
    const candidate = `KC27-IST-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    const snap = await db.collection('badges').where('regId', '==', candidate).limit(1).get();
    if (snap.empty) return candidate;
  }
  throw new Error('reg_id_generation_exhausted');
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'kohacon27-pwa' });
});

app.post('/api/badge/ensure', async (req, res) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Authorization token.' });
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return res.status(401).json({ error: 'Empty Authorization token.' });
  }

  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(idToken);
  } catch (err) {
    console.error('Auth verification error:', err);
    return res.status(401).json({ error: 'Invalid or expired ID token.' });
  }

  try {
    const uid = decoded.uid;
    const isVerifiedAdmin = isVerifiedAdminUser(decoded);
    const badgeRef = db.collection('badges').doc(uid);

    const existing = await badgeRef.get();
    if (existing.exists) {
      return res.json(serializeDoc(existing));
    }

    const fallbackName =
      decoded.name || (decoded.email ? decoded.email.split('@')[0] : 'KohaCon27 Katılımcısı');
    const displayName =
      String(req.body?.name || fallbackName).trim().slice(0, 120) || 'KohaCon27 Katılımcısı';
    const org = String(req.body?.org || 'Koha Community').trim().slice(0, 160) || 'Koha Community';
    const country = String(req.body?.country || 'Türkiye').trim().slice(0, 80) || 'Türkiye';
    const regId = await generateUniqueRegId();
    const docData = {
      uid,
      name: displayName,
      org,
      badgeCategory: isVerifiedAdmin ? 'Organizer' : 'Attendee',
      country,
      regId,
      updatedAt: FieldValue.serverTimestamp(),
    };
    await badgeRef.create(docData);
    const created = await badgeRef.get();
    return res.status(201).json(serializeDoc(created));
  } catch (err) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 6) {
      try {
        const existing = await db.collection('badges').doc(decoded.uid).get();
        if (existing.exists) return res.json(serializeDoc(existing));
      } catch {
        // fall through to 503
      }
    }
    console.error('Badge init storage error:', err);
    return res.status(503).json({ error: 'Unable to initialize badge right now.' });
  }
});

let cachedVapidKeys = null;
async function ensureVapidKeys() {
  if (cachedVapidKeys) return cachedVapidKeys;
  const ref = db.collection('_server_config').doc('vapid');
  const snap = await ref.get();
  let keys;
  if (snap.exists && snap.data()?.publicKey && snap.data()?.privateKey) {
    keys = {
      publicKey: String(snap.data().publicKey),
      privateKey: String(snap.data().privateKey),
    };
  } else {
    keys = webpush.generateVAPIDKeys();
    await ref.set({
      publicKey: keys.publicKey,
      privateKey: keys.privateKey,
      createdAt: FieldValue.serverTimestamp(),
    });
  }
  webpush.setVapidDetails('mailto:ismail.krc@gmail.com', keys.publicKey, keys.privateKey);
  cachedVapidKeys = keys;
  return keys;
}

async function verifyUserRequest(req, res) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization token.' });
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Empty Authorization token.' });
    return null;
  }
  try {
    return await adminAuth.verifyIdToken(idToken);
  } catch (err) {
    console.error('User auth verification error:', err);
    res.status(401).json({ error: 'Invalid or expired ID token.' });
    return null;
  }
}

async function verifyAdminRequest(req, res) {
  const decoded = await verifyUserRequest(req, res);
  if (!decoded) return null;
  if (!isVerifiedAdminUser(decoded)) {
    res.status(403).json({ error: 'Admin privileges required.' });
    return null;
  }
  return decoded;
}

function hashEndpoint(endpoint) {
  return crypto.createHash('sha256').update(endpoint).digest('hex');
}

app.get('/api/push/vapid-public-key', async (_req, res) => {
  try {
    const keys = await ensureVapidKeys();
    res.set('Cache-Control', 'no-store');
    return res.json({ publicKey: keys.publicKey });
  } catch (err) {
    console.error('VAPID public key error:', err);
    return res.status(503).json({ error: 'Unable to initialize push keys.' });
  }
});

app.post('/api/push/subscribe', async (req, res) => {
  const user = await verifyUserRequest(req, res);
  if (!user) return;

  const lang = req.body?.lang === 'tr' ? 'tr' : 'en';
  if (req.body?.mode === 'inapp') {
    try {
      await db.collection('_push_subscriptions').doc(`inapp_${user.uid}`).set({
        uid: user.uid,
        mode: 'inapp',
        lang,
        updatedAt: FieldValue.serverTimestamp(),
      });
      invalidateOverviewCache();
      return res.json({ ok: true, mode: 'inapp' });
    } catch (err) {
      console.error('In-app push subscribe error:', err);
      return res.status(503).json({ error: 'Unable to save subscription right now.' });
    }
  }

  const sub = req.body?.subscription;
  const endpoint = typeof sub?.endpoint === 'string' ? sub.endpoint.trim() : '';
  const p256dh = typeof sub?.keys?.p256dh === 'string' ? sub.keys.p256dh.trim() : '';
  const authKey = typeof sub?.keys?.auth === 'string' ? sub.keys.auth.trim() : '';

  if (!endpoint.startsWith('https://') || endpoint.length > 2048 || !p256dh || !authKey) {
    return res.status(400).json({ error: 'Invalid push subscription payload.' });
  }

  try {
    const subId = hashEndpoint(endpoint);
    await db.collection('_push_subscriptions').doc(subId).set({
      uid: user.uid,
      mode: 'webpush',
      lang,
      subscription: {
        endpoint,
        expirationTime: sub.expirationTime ?? null,
        keys: { p256dh, auth: authKey },
      },
      updatedAt: FieldValue.serverTimestamp(),
    });
    await db.collection('_push_subscriptions').doc(`inapp_${user.uid}`).delete().catch(() => {});
    invalidateOverviewCache();
    return res.json({ ok: true, mode: 'webpush' });
  } catch (err) {
    console.error('Push subscribe error:', err);
    return res.status(503).json({ error: 'Unable to save subscription right now.' });
  }
});

app.post('/api/push/unsubscribe', async (req, res) => {
  const user = await verifyUserRequest(req, res);
  if (!user) return;

  const isAdminUser = isVerifiedAdminUser(user);
  const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint.trim() : '';
  const allForUser = req.body?.allForUser === true;

  try {
    await db.collection('_push_subscriptions').doc(`inapp_${user.uid}`).delete().catch(() => {});

    if (endpoint.startsWith('https://')) {
      const subId = hashEndpoint(endpoint);
      const ref = db.collection('_push_subscriptions').doc(subId);
      const snap = await ref.get();
      if (snap.exists && (snap.data()?.uid === user.uid || isAdminUser)) {
        await ref.delete();
      }
    }

    if (allForUser) {
      const userSubs = await db
        .collection('_push_subscriptions')
        .where('uid', '==', user.uid)
        .get();
      await Promise.all(userSubs.docs.map((d) => d.ref.delete().catch(() => {})));
    }

    invalidateOverviewCache();
    return res.json({ ok: true });
  } catch (err) {
    console.error('Push unsubscribe error:', err);
    return res.status(503).json({ error: 'Unable to remove subscription right now.' });
  }
});

async function broadcastPushToSubscribers({
  titleTr,
  titleEn,
  bodyTr,
  bodyEn,
  tag,
  targetTab = '',
  targetSessionId = '',
}) {
  let sentCount = 0;
  let activeSubscribers = 0;
  let pushDevices = 0;
  try {
    const subSnap = await db.collection('_push_subscriptions').get();
    const uniqueUids = new Set(
      subSnap.docs.map((docSnap) => docSnap.data()?.uid).filter(Boolean)
    );
    activeSubscribers = uniqueUids.size;
    const pushDocs = subSnap.docs.filter((docSnap) =>
      Boolean(docSnap.data()?.subscription?.endpoint)
    );
    pushDevices = pushDocs.length;

    const deepUrl = targetTab
      ? `/?tab=${encodeURIComponent(targetTab)}${
          targetSessionId ? `&session=${encodeURIComponent(targetSessionId)}` : ''
        }`
      : '/';

    if (pushDocs.length > 0) {
      await ensureVapidKeys();
      const BATCH_SIZE = 50;
      for (let i = 0; i < pushDocs.length; i += BATCH_SIZE) {
        const chunk = pushDocs.slice(i, i + BATCH_SIZE);
        const results = await Promise.allSettled(
          chunk.map(async (docSnap) => {
            const data = docSnap.data();
            const isTr = data.lang === 'tr';
            const payload = JSON.stringify({
              title: isTr ? titleTr : titleEn,
              body: isTr ? bodyTr : bodyEn,
              tag,
              url: deepUrl,
              targetTab,
              targetSessionId,
            });
            try {
              await webpush.sendNotification(data.subscription, payload);
              return true;
            } catch (pushErr) {
              const statusCode =
                pushErr && typeof pushErr === 'object' && 'statusCode' in pushErr
                  ? Number(pushErr.statusCode)
                  : 0;
              if (statusCode === 404 || statusCode === 410) {
                await docSnap.ref.delete().catch(() => {});
              } else {
                console.warn('Web push send failed:', statusCode || pushErr);
              }
              return false;
            }
          })
        );
        sentCount += results.filter((r) => r.status === 'fulfilled' && r.value === true).length;
      }
    }
  } catch (pushSetupErr) {
    console.error('Web push broadcast warning:', pushSetupErr);
  }
  return {
    sentCount,
    totalSubscribers: Math.max(activeSubscribers, pushDevices),
    pushDevices,
    activeSubscribers,
  };
}

app.post('/api/admin/send-notification', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;

  const titleTr = String(req.body?.titleTr || '').trim().slice(0, 200);
  const bodyTr = String(req.body?.bodyTr || '').trim().slice(0, 2000);
  if (!titleTr || !bodyTr) {
    return res.status(400).json({ error: 'Title and message are required.' });
  }
  const titleEn = (String(req.body?.titleEn || '').trim() || titleTr).slice(0, 200);
  const bodyEn = (String(req.body?.bodyEn || '').trim() || bodyTr).slice(0, 2000);
  const timeLabel = String(req.body?.timeLabel || new Date().toTimeString().slice(0, 5))
    .trim()
    .slice(0, 30);

  const ALLOWED_TABS = new Set(['schedule', 'speakers', 'qr', 'map', 'qa', 'certificate']);
  const rawTab = String(req.body?.targetTab || '').trim();
  const targetTab = ALLOWED_TABS.has(rawTab) ? rawTab : '';
  const targetSessionId = String(req.body?.targetSessionId || '').trim().slice(0, 60);

  try {
    const annRef = await db.collection('announcements').add({
      authorId: admin.uid,
      titleTr,
      titleEn,
      bodyTr,
      bodyEn,
      timeLabel,
      createdAt: FieldValue.serverTimestamp(),
    });
    if (targetTab || targetSessionId) {
      await db.collection('_announcement_meta').doc(annRef.id).set({
        targetTab,
        targetSessionId,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    invalidateCatalogCache();
    invalidateOverviewCache();

    const stats = await broadcastPushToSubscribers({
      titleTr,
      titleEn,
      bodyTr,
      bodyEn,
      tag: `${annRef.id}-${Date.now()}`,
      targetTab,
      targetSessionId,
    });

    return res.status(201).json({ ok: true, id: annRef.id, ...stats });
  } catch (err) {
    console.error('Send notification error:', err);
    return res.status(503).json({ error: 'Unable to publish notification right now.' });
  }
});

app.post('/api/admin/resend-notification', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;

  const announcementId = String(req.body?.announcementId || '').trim();
  if (!announcementId || announcementId.length > 128 || announcementId.includes('/')) {
    return res.status(400).json({ error: 'A valid announcement id is required.' });
  }
  const timeLabel = String(req.body?.timeLabel || new Date().toTimeString().slice(0, 5))
    .trim()
    .slice(0, 30);

  try {
    const ref = db.collection('announcements').doc(announcementId);
    const [snap, metaSnap] = await Promise.all([
      ref.get(),
      db.collection('_announcement_meta').doc(announcementId).get(),
    ]);
    if (!snap.exists) {
      return res.status(404).json({ error: 'Announcement not found.' });
    }
    const data = snap.data() || {};
    const meta = metaSnap.exists ? metaSnap.data() || {} : {};
    const titleTr = String(data.titleTr || '').slice(0, 200);
    const bodyTr = String(data.bodyTr || '').slice(0, 2000);
    const titleEn = (String(data.titleEn || '') || titleTr).slice(0, 200);
    const bodyEn = (String(data.bodyEn || '') || bodyTr).slice(0, 2000);
    const targetTab = String(meta.targetTab || '').trim();
    const targetSessionId = String(meta.targetSessionId || '').trim();

    // Refresh the existing announcement (no duplicate doc) so open clients
    // detect a new version and show the live banner + unread indicator.
    await ref.update({ timeLabel, createdAt: FieldValue.serverTimestamp() });
    invalidateCatalogCache();
    invalidateOverviewCache();

    const stats = await broadcastPushToSubscribers({
      titleTr,
      titleEn,
      bodyTr,
      bodyEn,
      tag: `${announcementId}-${Date.now()}`,
      targetTab,
      targetSessionId,
    });

    return res.json({ ok: true, id: announcementId, ...stats });
  } catch (err) {
    console.error('Resend notification error:', err);
    return res.status(503).json({ error: 'Unable to resend notification right now.' });
  }
});

// Admin Speaker Save / Delete (bypasses any client rule/network silent failures & clears cache)
app.post('/api/admin/speakers/save', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;

  const id = String(req.body?.id || '').trim();
  const name = String(req.body?.name || '').trim().slice(0, 120);
  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(id) || !name) {
    return res.status(400).json({ error: 'Valid speaker ID and name are required.' });
  }
  const rawInitials = String(req.body?.initials || '').trim();
  const computedInitials = (
    rawInitials ||
    name
      .split(/\s+/)
      .map((w) => w[0] || '')
      .join('')
  )
    .toUpperCase()
    .slice(0, 4) || 'SP';
  const tagsRaw = Array.isArray(req.body?.tags) ? req.body.tags : [];
  const tags = Array.from(new Set(tagsRaw.map((t) => String(t || '').trim()).filter(Boolean))).slice(
    0,
    12
  );

  const payload = {
    id,
    name,
    roleTr: String(req.body?.roleTr || '').trim().slice(0, 160),
    roleEn: String(req.body?.roleEn || '').trim().slice(0, 160),
    org: String(req.body?.org || '').trim().slice(0, 160),
    country: String(req.body?.country || '').trim().slice(0, 60),
    flag: String(req.body?.flag || '').trim().slice(0, 16) || '🌍',
    initials: computedInitials,
    color: String(req.body?.color || '').trim().slice(0, 40) || 'bg-koha-600',
    tags,
    bioTr: String(req.body?.bioTr || '').trim().slice(0, 2500),
    bioEn: String(req.body?.bioEn || '').trim().slice(0, 2500),
  };

  try {
    await db.collection('speakers').doc(id).set(payload);
    invalidateCatalogCache();
    invalidateOverviewCache();
    return res.json({ ok: true, speaker: payload });
  } catch (err) {
    console.error('Save speaker error:', err);
    return res.status(503).json({ error: 'Unable to save speaker right now.' });
  }
});

app.post('/api/admin/speakers/delete', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;

  const speakerId = String(req.body?.speakerId || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(speakerId)) {
    return res.status(400).json({ error: 'Valid speaker ID is required.' });
  }

  try {
    const affectedSnap = await db
      .collection('sessions')
      .where('speakerIds', 'array-contains', speakerId)
      .get();
    const batch = db.batch();
    for (const sDoc of affectedSnap.docs) {
      const current = Array.isArray(sDoc.data()?.speakerIds) ? sDoc.data().speakerIds : [];
      batch.update(sDoc.ref, {
        speakerIds: current.filter((sid) => sid !== speakerId),
      });
    }
    batch.delete(db.collection('speakers').doc(speakerId));
    await batch.commit();
    invalidateCatalogCache();
    invalidateOverviewCache();
    return res.json({ ok: true, id: speakerId, updatedSessions: affectedSnap.size });
  } catch (err) {
    console.error('Delete speaker error:', err);
    return res.status(503).json({ error: 'Unable to delete speaker right now.' });
  }
});

// Admin Session Resources (slidesUrl & recordingUrl stored in _session_resources)
app.post('/api/admin/sessions/resources', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;

  const sessionId = String(req.body?.sessionId || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(sessionId)) {
    return res.status(400).json({ error: 'Valid session ID is required.' });
  }
  const sanitizeUrl = (u) => {
    const s = String(u || '').trim().slice(0, 500);
    if (!s) return '';
    return /^https?:\/\//i.test(s) ? s : '';
  };
  const slidesUrl = sanitizeUrl(req.body?.slidesUrl);
  const recordingUrl = sanitizeUrl(req.body?.recordingUrl);

  try {
    const ref = db.collection('_session_resources').doc(sessionId);
    if (!slidesUrl && !recordingUrl) {
      await ref.delete().catch(() => {});
    } else {
      await ref.set({ slidesUrl, recordingUrl, updatedAt: FieldValue.serverTimestamp() });
    }
    invalidateCatalogCache();
    return res.json({ ok: true, sessionId, slidesUrl, recordingUrl });
  } catch (err) {
    console.error('Save session resources error:', err);
    return res.status(503).json({ error: 'Unable to save session resources right now.' });
  }
});

// Session Ratings (1-5 stars + optional short comment)
let ratingsCache = null;
let ratingsCachedAt = 0;

async function computeRatingsMap() {
  const now = Date.now();
  if (ratingsCache && now - ratingsCachedAt < 30_000) {
    return ratingsCache;
  }
  const snap = await db.collection('_session_ratings').get();
  const agg = {};
  for (const d of snap.docs) {
    const data = d.data() || {};
    const sid = String(data.sessionId || '');
    const score = Number(data.score || 0);
    if (!sid || score < 1 || score > 5) continue;
    if (!agg[sid]) agg[sid] = { sum: 0, count: 0 };
    agg[sid].sum += score;
    agg[sid].count += 1;
  }
  const out = {};
  for (const [sid, v] of Object.entries(agg)) {
    out[sid] = {
      avg: Math.round((v.sum / v.count) * 10) / 10,
      count: v.count,
    };
  }
  ratingsCache = out;
  ratingsCachedAt = now;
  return out;
}

app.get('/api/sessions/ratings', async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const ratings = await computeRatingsMap();
    return res.json({ ratings });
  } catch (err) {
    console.error('Ratings fetch error:', err);
    return res.status(503).json({ error: 'Unable to fetch ratings right now.' });
  }
});

app.post('/api/sessions/rate', async (req, res) => {
  const user = await verifyUserRequest(req, res);
  if (!user) return;

  const sessionId = String(req.body?.sessionId || '').trim();
  const score = Math.round(Number(req.body?.score || 0));
  const comment = String(req.body?.comment || '').trim().slice(0, 300);
  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(sessionId) || score < 1 || score > 5) {
    return res.status(400).json({ error: 'Valid sessionId and score (1-5) required.' });
  }

  try {
    const docId = `${sessionId}_${user.uid}`;
    await db.collection('_session_ratings').doc(docId).set({
      sessionId,
      uid: user.uid,
      score,
      comment,
      updatedAt: FieldValue.serverTimestamp(),
    });
    ratingsCache = null;
    ratingsCachedAt = 0;
    const ratings = await computeRatingsMap();
    return res.json({
      ok: true,
      summary: ratings[sessionId] || { avg: score, count: 1 },
      myScore: score,
      myComment: comment,
    });
  } catch (err) {
    console.error('Session rate error:', err);
    return res.status(503).json({ error: 'Unable to save rating right now.' });
  }
});

// Editable Attendee Profile & Badge
app.post('/api/badge/update', async (req, res) => {
  const user = await verifyUserRequest(req, res);
  if (!user) return;

  const name = String(req.body?.name || '').trim().slice(0, 120);
  const org = String(req.body?.org || '').trim().slice(0, 160);
  const country = String(req.body?.country || '').trim().slice(0, 80);
  if (!name || !org || !country) {
    return res.status(400).json({ error: 'Name, organization, and country are required.' });
  }

  const isAdminUser = isVerifiedAdminUser(user);
  const ALLOWED_CATS = new Set(['Attendee', 'Speaker', 'Developer', 'Organizer']);
  const reqCat = String(req.body?.badgeCategory || '').trim();

  try {
    const badgeRef = db.collection('badges').doc(user.uid);
    const snap = await badgeRef.get();
    if (!snap.exists) {
      return res.status(404).json({ error: 'Badge not found.' });
    }
    const existing = snap.data() || {};
    let nextCategory = existing.badgeCategory || 'Attendee';
    if (ALLOWED_CATS.has(reqCat)) {
      if (reqCat === 'Organizer' && !isAdminUser && existing.badgeCategory !== 'Organizer') {
        nextCategory = existing.badgeCategory || 'Attendee';
      } else {
        nextCategory = reqCat;
      }
    }
    await badgeRef.update({
      name,
      org,
      country,
      badgeCategory: nextCategory,
      updatedAt: FieldValue.serverTimestamp(),
    });
    invalidateOverviewCache();
    return res.json({ ok: true, name, org, country, badgeCategory: nextCategory });
  } catch (err) {
    console.error('Badge update error:', err);
    return res.status(503).json({ error: 'Unable to update badge right now.' });
  }
});

app.get('/api/admin/overview', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  res.set('Cache-Control', 'no-store');

  const now = Date.now();
  if (req.query.force !== '1' && overviewCache && now - overviewCachedAt < OVERVIEW_TTL_MS) {
    return res.json(overviewCache);
  }

  try {
    const [favSnap, pushSnap] = await Promise.all([
      db.collection('favorites').get(),
      db.collection('_push_subscriptions').get(),
    ]);
    const favoritesBySession = {};
    favSnap.docs.forEach((docSnap) => {
      const sid = String(docSnap.data().sessionId || '');
      if (!sid) return;
      favoritesBySession[sid] = (favoritesBySession[sid] || 0) + 1;
    });
    const uniqueSubscriberUids = new Set(
      pushSnap.docs.map((docSnap) => docSnap.data()?.uid).filter(Boolean)
    );
    overviewCache = {
      totalFavorites: favSnap.size,
      favoritesBySession,
      pushSubscribersCount: uniqueSubscriberUids.size || pushSnap.size,
    };
    overviewCachedAt = now;
    return res.json(overviewCache);
  } catch (err) {
    console.error('Admin overview error:', err);
    return res.status(503).json({ error: 'Unable to load admin overview right now.' });
  }
});

let attendeeActivityCache = null;
let attendeeActivityCachedAt = 0;

app.get('/api/admin/attendee-activity', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  res.set('Cache-Control', 'no-store');

  const now = Date.now();
  if (
    req.query.force !== '1' &&
    attendeeActivityCache &&
    now - attendeeActivityCachedAt < 30_000
  ) {
    return res.json(attendeeActivityCache);
  }

  try {
    const activity = {};
    let nextPageToken;
    do {
      const result = await adminAuth.listUsers(1000, nextPageToken);
      for (const u of result.users) {
        const provider =
          u.providerData && u.providerData.length > 0
            ? u.providerData[0].providerId
            : u.email
            ? 'password'
            : 'anonymous';
        activity[u.uid] = {
          createdAt: u.metadata?.creationTime || null,
          lastSignInAt: u.metadata?.lastSignInTime || null,
          provider,
        };
      }
      nextPageToken = result.pageToken;
    } while (nextPageToken);

    attendeeActivityCache = { activity };
    attendeeActivityCachedAt = now;
    return res.json(attendeeActivityCache);
  } catch (err) {
    console.error('Admin attendee activity error:', err);
    return res.status(503).json({ error: 'Unable to load attendee activity right now.' });
  }
});

// Optional vCard Business Card Profile (per user, opt-in privacy)
app.get('/api/badge/vcard', async (req, res) => {
  const user = await verifyUserRequest(req, res);
  if (!user) return;
  try {
    const snap = await db.collection('_vcard_profiles').doc(user.uid).get();
    res.set('Cache-Control', 'no-store');
    return res.json({ vcard: snap.exists ? snap.data() : null });
  } catch (err) {
    console.error('vCard load error:', err);
    return res.status(503).json({ error: 'Unable to load vCard right now.' });
  }
});

app.post('/api/badge/vcard', async (req, res) => {
  const user = await verifyUserRequest(req, res);
  if (!user) return;
  const clean = (v, max = 160) => String(v || '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
  const payload = {
    org: clean(req.body?.org, 160),
    department: clean(req.body?.department, 160),
    title: clean(req.body?.title, 120),
    phone: clean(req.body?.phone, 40),
    email: String(req.body?.email || '').replace(/[\r\n]+/g, '').trim().slice(0, 160),
    website: sanitizeHttpUrl(req.body?.website, 240),
    shareDepartment: req.body?.shareDepartment !== false,
    sharePhone: req.body?.sharePhone !== false,
    shareEmail: req.body?.shareEmail !== false,
    shareWebsite: req.body?.shareWebsite !== false,
    updatedAt: FieldValue.serverTimestamp(),
  };
  try {
    await db.collection('_vcard_profiles').doc(user.uid).set(payload);
    return res.json({ ok: true, vcard: { ...payload, updatedAt: Date.now() } });
  } catch (err) {
    console.error('vCard save error:', err);
    return res.status(503).json({ error: 'Unable to save vCard right now.' });
  }
});

// Admin Ratings & Comments Summary
app.get('/api/admin/ratings', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  try {
    const snap = await db.collection('_session_ratings').get();
    const bySession = {};
    const items = [];
    for (const d of snap.docs) {
      const data = d.data() || {};
      const sessionId = String(data.sessionId || '');
      const score = Number(data.score || 0);
      const comment = String(data.comment || '').trim();
      const updatedAt =
        data.updatedAt && typeof data.updatedAt.toMillis === 'function'
          ? data.updatedAt.toMillis()
          : null;
      if (!sessionId || score < 1 || score > 5) continue;
      if (!bySession[sessionId]) bySession[sessionId] = { sum: 0, count: 0, comments: 0 };
      bySession[sessionId].sum += score;
      bySession[sessionId].count += 1;
      if (comment) bySession[sessionId].comments += 1;
      items.push({ id: d.id, sessionId, score, comment, updatedAt });
    }
    const summary = {};
    for (const [sid, v] of Object.entries(bySession)) {
      summary[sid] = {
        avg: Math.round((v.sum / v.count) * 10) / 10,
        count: v.count,
        comments: v.comments,
      };
    }
    items.sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
    res.set('Cache-Control', 'no-store');
    return res.json({ summary, items });
  } catch (err) {
    console.error('Admin ratings error:', err);
    return res.status(503).json({ error: 'Unable to load ratings right now.' });
  }
});

// Admin Bulk Session Import (from parsed CSV rows)
app.post('/api/admin/sessions/import', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  const rows = Array.isArray(req.body?.rows) ? req.body.rows.slice(0, 100) : [];
  if (rows.length === 0) {
    return res.status(400).json({ error: 'No rows provided.' });
  }
  try {
    const batch = db.batch();
    let count = 0;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i] || {};
      const titleTr = String(r.titleTr || r.title || '').trim().slice(0, 240);
      if (!titleTr) continue;
      const titleEn = (String(r.titleEn || '').trim() || titleTr).slice(0, 240);
      const rawId = String(r.id || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-');
      const id = rawId && rawId.length <= 60 ? rawId : `ses-imp-${Date.now()}-${i}`;
      const dayNum = Math.min(5, Math.max(1, Number(r.day) || 1));
      const payload = {
        id,
        day: dayNum,
        time: String(r.time || '10:00 – 11:00').trim().slice(0, 40),
        hall: String(r.hall || 'F1 Main Auditorium').trim().slice(0, 80),
        isLive: false,
        speakerIds: Array.isArray(r.speakerIds)
          ? r.speakerIds.map((s) => String(s).trim()).filter(Boolean).slice(0, 10)
          : String(r.speakerIds || '')
              .split(/[;|]/)
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 10),
        titleTr,
        titleEn,
        descTr: String(r.descTr || r.desc || '').trim().slice(0, 2000),
        descEn: (String(r.descEn || '').trim() || String(r.descTr || r.desc || '').trim()).slice(
          0,
          2000
        ),
      };
      batch.set(db.collection('sessions').doc(id), payload);
      count += 1;
    }
    if (count === 0) {
      return res.status(400).json({ error: 'No valid session rows found.' });
    }
    await batch.commit();
    invalidateCatalogCache();
    invalidateOverviewCache();
    return res.json({ ok: true, count });
  } catch (err) {
    console.error('Bulk session import error:', err);
    return res.status(503).json({ error: 'Unable to import sessions right now.' });
  }
});

// Admin Bulk Guest Badge Import (from parsed CSV rows)
app.post('/api/admin/badges/import', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  const rows = Array.isArray(req.body?.rows) ? req.body.rows.slice(0, 250) : [];
  if (rows.length === 0) {
    return res.status(400).json({ error: 'No rows provided.' });
  }
  const ALLOWED_CATS = new Set(['Attendee', 'Speaker', 'Developer', 'Organizer']);
  try {
    const batch = db.batch();
    let count = 0;
    for (const r of rows) {
      const name = String(r?.name || '').trim().slice(0, 120);
      if (!name) continue;
      const org = (String(r?.org || '').trim() || 'KohaCon27 Guest').slice(0, 160);
      const country = (String(r?.country || '').trim() || 'Türkiye').slice(0, 80);
      const rawCat = String(r?.badgeCategory || r?.category || 'Attendee').trim();
      const badgeCategory = ALLOWED_CATS.has(rawCat) ? rawCat : 'Attendee';
      const hex = crypto.randomBytes(4).toString('hex').toUpperCase();
      const regId = `KC27-IST-${hex}`;
      const uid = `guest_${crypto.randomBytes(6).toString('hex')}`;
      batch.set(db.collection('badges').doc(uid), {
        uid,
        name,
        org,
        badgeCategory,
        country,
        regId,
        updatedAt: FieldValue.serverTimestamp(),
      });
      count += 1;
    }
    if (count === 0) {
      return res.status(400).json({ error: 'No valid attendee rows found.' });
    }
    await batch.commit();
    invalidateOverviewCache();
    return res.json({ ok: true, count });
  } catch (err) {
    console.error('Bulk badge import error:', err);
    return res.status(503).json({ error: 'Unable to import attendees right now.' });
  }
});

// ---------------------------
// Sponsors & Supporters
// ---------------------------
const SEED_SPONSORS = [
  {
    id: 'sp-kygm',
    name: 'Kültür ve Turizm Bakanlığı — KYGM',
    tier: 'host',
    website: 'https://kohacon27.ktb.gov.tr/',
    logoUrl: '',
    descTr: 'KohaCon27 İstanbul resmi ev sahibi kurumu.',
    descEn: 'Official host institution of KohaCon27 İstanbul.',
  },
  {
    id: 'sp-rami',
    name: 'Rami Kütüphanesi',
    tier: 'host',
    website: 'https://ramikutuphanesi.gov.tr/',
    logoUrl: '',
    descTr: 'Konferans ve Hackfest ev sahibi mekanı.',
    descEn: 'Official venue hosting the conference and Hackfest.',
  },
  {
    id: 'sp-koha',
    name: 'Koha Community',
    tier: 'community',
    website: 'https://koha-community.org/',
    logoUrl: '',
    descTr: 'Dünyanın ilk açık kaynak kütüphane otomasyon topluluğu.',
    descEn: 'The global open-source integrated library system community.',
  },
  {
    id: 'sp-open',
    name: 'Açık Kaynak Destekçileri',
    tier: 'gold',
    website: 'https://kohacon27.ktb.gov.tr/',
    logoUrl: '',
    descTr: 'Bu alanda Altın / Gümüş sponsor olarak yer almak için organizasyonla iletişime geçebilirsiniz.',
    descEn: 'Contact the organizing committee to become a Gold or Silver sponsor.',
  },
];

let sponsorsCache = null;
let sponsorsCachedAt = 0;

function invalidateSponsorsCache() {
  sponsorsCache = null;
  sponsorsCachedAt = 0;
}

app.get('/api/public/sponsors', async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  const now = Date.now();
  if (sponsorsCache && now - sponsorsCachedAt < 60_000) {
    return res.json({ sponsors: sponsorsCache });
  }
  try {
    let snap = await db.collection('_sponsors').get();
    if (snap.empty) {
      const batch = db.batch();
      for (const sp of SEED_SPONSORS) {
        batch.set(db.collection('_sponsors').doc(sp.id), sp);
      }
      await batch.commit();
      snap = await db.collection('_sponsors').get();
    }
    const order = { host: 0, gold: 1, silver: 2, community: 3 };
    const list = snap.docs
      .map(serializeDoc)
      .sort((a, b) => (order[a.tier] ?? 9) - (order[b.tier] ?? 9) || String(a.name).localeCompare(String(b.name)));
    sponsorsCache = list;
    sponsorsCachedAt = now;
    return res.json({ sponsors: list });
  } catch (err) {
    console.error('Sponsors fetch error:', err);
    return res.status(503).json({ error: 'Unable to load sponsors right now.' });
  }
});

app.post('/api/admin/sponsors/save', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  const name = String(req.body?.name || '').trim().slice(0, 140);
  if (!name) return res.status(400).json({ error: 'Sponsor name is required.' });
  const ALLOWED_TIERS = new Set(['host', 'gold', 'silver', 'community']);
  const tier = ALLOWED_TIERS.has(String(req.body?.tier || '')) ? String(req.body.tier) : 'community';
  const rawId = String(req.body?.id || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = rawId && rawId.length <= 60 ? rawId : `sp-${crypto.randomBytes(4).toString('hex')}`;
  const payload = {
    id,
    name,
    tier,
    website: sanitizeHttpUrl(req.body?.website, 400),
    logoUrl: sanitizeHttpUrl(req.body?.logoUrl, 400),
    descTr: String(req.body?.descTr || '').trim().slice(0, 300),
    descEn: (String(req.body?.descEn || '').trim() || String(req.body?.descTr || '').trim()).slice(0, 300),
  };
  try {
    await db.collection('_sponsors').doc(id).set(payload);
    invalidateSponsorsCache();
    return res.json({ ok: true, sponsor: payload });
  } catch (err) {
    console.error('Sponsor save error:', err);
    return res.status(503).json({ error: 'Unable to save sponsor right now.' });
  }
});

app.post('/api/admin/sponsors/delete', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  const id = String(req.body?.id || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(id)) {
    return res.status(400).json({ error: 'Valid sponsor ID required.' });
  }
  try {
    await db.collection('_sponsors').doc(id).delete();
    invalidateSponsorsCache();
    return res.json({ ok: true, id });
  } catch (err) {
    console.error('Sponsor delete error:', err);
    return res.status(503).json({ error: 'Unable to delete sponsor right now.' });
  }
});

// ---------------------------
// Conference Photo / Memory Wall
// ---------------------------
let photosCache = null;
let photosCachedAt = 0;

function invalidatePhotosCache() {
  photosCache = null;
  photosCachedAt = 0;
}

let photoSettingsCache = null;
let photoSettingsCachedAt = 0;

async function getPhotoWallSettings() {
  const now = Date.now();
  if (photoSettingsCache && now - photoSettingsCachedAt < 30_000) return photoSettingsCache;
  try {
    const snap = await db.collection('_server_config').doc('photo_wall').get();
    const d = snap.exists ? snap.data() || {} : {};
    const maxRaw = Number(d.maxVotesPerUser);
    const maxVotesPerUser = Number.isFinite(maxRaw)
      ? Math.max(1, Math.min(50, Math.round(maxRaw)))
      : 6;
    const driveFolderUrl = String(d.driveFolderUrl || '').trim();
    photoSettingsCache = {
      maxVotesPerUser,
      driveFolderUrl: /^https:\/\/.+/i.test(driveFolderUrl) ? driveFolderUrl.slice(0, 400) : '',
    };
    photoSettingsCachedAt = now;
    return photoSettingsCache;
  } catch {
    return { maxVotesPerUser: 6, driveFolderUrl: '' };
  }
}

async function getOptionalUid(req) {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    return decoded?.uid || null;
  } catch {
    return null;
  }
}

app.get('/api/public/photos', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const now = Date.now();
  try {
    const [settings, uid] = await Promise.all([getPhotoWallSettings(), getOptionalUid(req)]);
    let list = photosCache && now - photosCachedAt < 20_000 ? photosCache : null;
    if (!list) {
      const [photoSnap, voteSnap] = await Promise.all([
        db.collection('_photo_wall').where('approved', '==', true).get(),
        db.collection('_photo_votes').get(),
      ]);
      const voteCounts = {};
      voteSnap.docs.forEach((doc) => {
        const pid = String(doc.data()?.photoId || '');
        if (pid) voteCounts[pid] = (voteCounts[pid] || 0) + 1;
      });
      list = photoSnap.docs
        .map(serializeDoc)
        .map(({ uid: _omit, ...rest }) => ({
          ...rest,
          voteCount: voteCounts[rest.id] || 0,
        }))
        .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
        .slice(0, 80);
      photosCache = list;
      photosCachedAt = now;
    }

    let myVotedIds = [];
    if (uid) {
      const mySnap = await db.collection('_photo_votes').where('uid', '==', uid).get();
      myVotedIds = mySnap.docs
        .map((d) => String(d.data()?.photoId || ''))
        .filter(Boolean);
    }

    return res.json({
      photos: list,
      maxVotesPerUser: settings.maxVotesPerUser,
      driveFolderUrl: settings.driveFolderUrl,
      myVotedIds,
    });
  } catch (err) {
    console.error('Photos fetch error:', err);
    return res.status(503).json({ error: 'Unable to load photos right now.' });
  }
});

app.post('/api/photos/vote', async (req, res) => {
  const user = await verifyUserRequest(req, res);
  if (!user) return;
  const photoId = String(req.body?.photoId || '').trim();
  if (!photoId || photoId.includes('/')) {
    return res.status(400).json({ error: 'Valid photoId required.' });
  }
  try {
    const settings = await getPhotoWallSettings();
    const photoRef = db.collection('_photo_wall').doc(photoId);
    const photoSnap = await photoRef.get();
    if (!photoSnap.exists || photoSnap.data()?.approved !== true) {
      return res.status(404).json({ error: 'Approved photo not found.' });
    }
    const voteDocId = `${user.uid}_${photoId}`;
    const voteRef = db.collection('_photo_votes').doc(voteDocId);
    const [existingVote, myVotesSnap] = await Promise.all([
      voteRef.get(),
      db.collection('_photo_votes').where('uid', '==', user.uid).get(),
    ]);
    let myVotedIds = myVotesSnap.docs
      .map((d) => String(d.data()?.photoId || ''))
      .filter(Boolean);

    let voted = false;
    if (existingVote.exists) {
      await voteRef.delete();
      myVotedIds = myVotedIds.filter((id) => id !== photoId);
      voted = false;
    } else {
      if (myVotedIds.length >= settings.maxVotesPerUser) {
        return res.status(409).json({
          error: `Vote limit reached (${settings.maxVotesPerUser}).`,
          maxVotesPerUser: settings.maxVotesPerUser,
          myVotedIds,
        });
      }
      await voteRef.set({
        uid: user.uid,
        photoId,
        createdAt: FieldValue.serverTimestamp(),
      });
      myVotedIds.push(photoId);
      voted = true;
    }
    invalidatePhotosCache();
    const countSnap = await db.collection('_photo_votes').where('photoId', '==', photoId).get();
    return res.json({
      ok: true,
      photoId,
      voted,
      voteCount: countSnap.size,
      myVotedIds,
      maxVotesPerUser: settings.maxVotesPerUser,
    });
  } catch (err) {
    console.error('Photo vote error:', err);
    return res.status(503).json({ error: 'Unable to record vote right now.' });
  }
});

app.post('/api/photos/submit', async (req, res) => {
  const user = await verifyUserRequest(req, res);
  if (!user) return;
  const imageData = String(req.body?.imageData || '').trim();
  const isDataImg = /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(imageData);
  const isHttpsImg = /^https:\/\/.+/i.test(imageData) && imageData.length <= 500;
  if ((!isDataImg && !isHttpsImg) || imageData.length > 450_000) {
    return res.status(400).json({ error: 'Valid compressed image (max ~350KB) required.' });
  }
  const caption = String(req.body?.caption || '').trim().slice(0, 200);
  const authorName = String(req.body?.authorName || user.name || 'KohaCon27 Guest').trim().slice(0, 80);
  const isAdminUser = isVerifiedAdminUser(user);
  try {
    const ref = await db.collection('_photo_wall').add({
      uid: user.uid,
      authorName,
      caption,
      imageData,
      approved: isAdminUser,
      createdAt: FieldValue.serverTimestamp(),
    });
    if (isAdminUser) invalidatePhotosCache();
    return res.status(201).json({ ok: true, id: ref.id, approved: isAdminUser });
  } catch (err) {
    console.error('Photo submit error:', err);
    return res.status(503).json({ error: 'Unable to upload photo right now.' });
  }
});

app.get('/api/admin/photos', async (req, res) => {
  const adminUser = await verifyAdminRequest(req, res);
  if (!adminUser) return;
  try {
    const [snap, voteSnap, settings] = await Promise.all([
      db.collection('_photo_wall').get(),
      db.collection('_photo_votes').get(),
      getPhotoWallSettings(),
    ]);
    const voteCounts = {};
    voteSnap.docs.forEach((doc) => {
      const pid = String(doc.data()?.photoId || '');
      if (pid) voteCounts[pid] = (voteCounts[pid] || 0) + 1;
    });
    const list = snap.docs
      .map(serializeDoc)
      .map((p) => ({ ...p, voteCount: voteCounts[p.id] || 0 }))
      .sort((a, b) => Number(b.voteCount || 0) - Number(a.voteCount || 0) || Number(b.createdAt || 0) - Number(a.createdAt || 0));
    res.set('Cache-Control', 'no-store');
    return res.json({ photos: list, settings });
  } catch (err) {
    console.error('Admin photos fetch error:', err);
    return res.status(503).json({ error: 'Unable to load photos right now.' });
  }
});

app.post('/api/admin/photos/settings', async (req, res) => {
  const adminUser = await verifyAdminRequest(req, res);
  if (!adminUser) return;
  const maxRaw = Number(req.body?.maxVotesPerUser);
  const maxVotesPerUser = Number.isFinite(maxRaw)
    ? Math.max(1, Math.min(50, Math.round(maxRaw)))
    : 6;
  const driveRaw = String(req.body?.driveFolderUrl || '').trim();
  const driveFolderUrl = /^https:\/\/.+/i.test(driveRaw) ? driveRaw.slice(0, 400) : '';
  try {
    await db.collection('_server_config').doc('photo_wall').set({
      maxVotesPerUser,
      driveFolderUrl,
      updatedAt: FieldValue.serverTimestamp(),
    });
    photoSettingsCache = { maxVotesPerUser, driveFolderUrl };
    photoSettingsCachedAt = Date.now();
    return res.json({ ok: true, settings: photoSettingsCache });
  } catch (err) {
    console.error('Photo settings save error:', err);
    return res.status(503).json({ error: 'Unable to save photo settings.' });
  }
});

app.post('/api/admin/photos/moderate', async (req, res) => {
  const adminUser = await verifyAdminRequest(req, res);
  if (!adminUser) return;
  const id = String(req.body?.id || '').trim();
  const action = String(req.body?.action || '').trim();
  if (!id || id.includes('/') || !['approve', 'unapprove', 'delete'].includes(action)) {
    return res.status(400).json({ error: 'Valid photo id and action required.' });
  }
  try {
    const ref = db.collection('_photo_wall').doc(id);
    if (action === 'delete') {
      const votesSnap = await db.collection('_photo_votes').where('photoId', '==', id).get();
      const batch = db.batch();
      batch.delete(ref);
      votesSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    } else {
      await ref.update({ approved: action === 'approve' });
    }
    invalidatePhotosCache();
    return res.json({ ok: true, id, action });
  } catch (err) {
    console.error('Photo moderate error:', err);
    return res.status(503).json({ error: 'Unable to moderate photo right now.' });
  }
});

// ---------------------------
// Daily Meal / Lunch Check-In Limits (Default: 1 per day, Europe/Istanbul)
// ---------------------------
let mealSettingsCache = null;
let mealSettingsCachedAt = 0;

function getIstanbulDateKey() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getIstanbulTimeLabel() {
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
}

async function getMealSettings() {
  const now = Date.now();
  if (mealSettingsCache && now - mealSettingsCachedAt < 30_000) return mealSettingsCache;
  try {
    const snap = await db.collection('_server_config').doc('meal_checkin').get();
    const d = snap.exists ? snap.data() || {} : {};
    const raw = Number(d.maxMealsPerDay);
    const maxMealsPerDay = Number.isFinite(raw) ? Math.max(1, Math.min(10, Math.round(raw))) : 1;
    mealSettingsCache = { maxMealsPerDay };
    mealSettingsCachedAt = now;
    return mealSettingsCache;
  } catch {
    return { maxMealsPerDay: 1 };
  }
}

app.get('/api/public/meal-settings', async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  const settings = await getMealSettings();
  return res.json({ ...settings, mealDate: getIstanbulDateKey() });
});

app.get('/api/badge/meal-status', async (req, res) => {
  const user = await verifyUserRequest(req, res);
  if (!user) return;
  res.set('Cache-Control', 'no-store');
  try {
    const [settings, badgeSnap] = await Promise.all([
      getMealSettings(),
      db.collection('badges').doc(user.uid).get(),
    ]);
    const mealDate = getIstanbulDateKey();
    const regId = badgeSnap.exists ? String(badgeSnap.data()?.regId || '') : '';
    let todayCount = 0;
    if (regId) {
      const snap = await db.collection('checkins').where('regId', '==', regId).get();
      todayCount = snap.docs.filter((d) => {
        const data = d.data() || {};
        return data.mealDate === mealDate && data.checkinType === 'check-in';
      }).length;
    }
    return res.json({
      mealDate,
      todayCount,
      maxMealsPerDay: settings.maxMealsPerDay,
      remaining: Math.max(0, settings.maxMealsPerDay - todayCount),
    });
  } catch (err) {
    console.error('Meal status error:', err);
    return res.status(503).json({ error: 'Unable to load meal status.' });
  }
});

app.post('/api/admin/meal-settings', async (req, res) => {
  const adminUser = await verifyAdminRequest(req, res);
  if (!adminUser) return;
  const raw = Number(req.body?.maxMealsPerDay);
  const maxMealsPerDay = Number.isFinite(raw) ? Math.max(1, Math.min(10, Math.round(raw))) : 1;
  try {
    await db.collection('_server_config').doc('meal_checkin').set({
      maxMealsPerDay,
      updatedAt: FieldValue.serverTimestamp(),
    });
    mealSettingsCache = { maxMealsPerDay };
    mealSettingsCachedAt = Date.now();
    return res.json({ ok: true, maxMealsPerDay });
  } catch (err) {
    console.error('Meal settings save error:', err);
    return res.status(503).json({ error: 'Unable to save meal settings.' });
  }
});

app.post('/api/admin/meal-checkin', async (req, res) => {
  const adminUser = await verifyAdminRequest(req, res);
  if (!adminUser) return;
  const regId = String(req.body?.regId || '').trim().toUpperCase();
  if (!regId) return res.status(400).json({ error: 'Valid regId required.' });
  try {
    const [settings, badgeSnap] = await Promise.all([
      getMealSettings(),
      db.collection('badges').where('regId', '==', regId).limit(1).get(),
    ]);
    if (badgeSnap.empty) {
      return res.status(404).json({ error: 'Attendee badge not found.' });
    }
    const badgeDoc = badgeSnap.docs[0];
    const badge = badgeDoc.data() || {};
    const mealDate = getIstanbulDateKey();
    const existingSnap = await db.collection('checkins').where('regId', '==', regId).get();
    const todayCount = existingSnap.docs.filter((d) => {
      const data = d.data() || {};
      return data.mealDate === mealDate && data.checkinType === 'check-in';
    }).length;

    if (todayCount >= settings.maxMealsPerDay) {
      return res.status(409).json({
        error: `Daily meal limit reached (${todayCount}/${settings.maxMealsPerDay}).`,
        mealDate,
        todayCount,
        maxMealsPerDay: settings.maxMealsPerDay,
        remaining: 0,
      });
    }

    const timeLabel = getIstanbulTimeLabel();
    const docId = `${regId}_meal_${mealDate}_${todayCount + 1}`;
    await db.collection('checkins').doc(docId).set({
      regId,
      attendeeUid: badgeDoc.id,
      attendeeName: String(badge.name || regId),
      attendeeOrg: String(badge.org || ''),
      checkinType: 'check-in',
      mealDate,
      mealNumber: todayCount + 1,
      timeLabel,
      scannedByUid: String(adminUser.uid || ''),
      staffEmail: String(adminUser.email || ''),
      createdAt: FieldValue.serverTimestamp(),
      timestamp: FieldValue.serverTimestamp(),
    });
    invalidateOverviewCache();
    const newCount = todayCount + 1;
    return res.json({
      ok: true,
      regId,
      attendeeName: String(badge.name || regId),
      mealDate,
      todayCount: newCount,
      maxMealsPerDay: settings.maxMealsPerDay,
      remaining: Math.max(0, settings.maxMealsPerDay - newCount),
      timeLabel,
    });
  } catch (err) {
    console.error('Meal checkin error:', err);
    return res.status(503).json({ error: 'Unable to record meal check-in.' });
  }
});

// ---------------------------
// Live Weather for Rami Library, İstanbul (Open-Meteo, 10-min cache)
// ---------------------------
let weatherCache = null;
let weatherCachedAt = 0;

function mapWmoWeather(code) {
  if (code === 0) return { tr: 'Açık', en: 'Clear', icon: 'sun' };
  if (code === 1 || code === 2) return { tr: 'Parçalı Bulutlu', en: 'Partly Cloudy', icon: 'partly' };
  if (code === 3) return { tr: 'Bulutlu', en: 'Cloudy', icon: 'cloud' };
  if (code === 45 || code === 48) return { tr: 'Sisli', en: 'Foggy', icon: 'cloud' };
  if (code >= 51 && code <= 67) return { tr: 'Yağmurlu', en: 'Rain', icon: 'rain' };
  if (code >= 71 && code <= 77) return { tr: 'Karlı', en: 'Snow', icon: 'snow' };
  if (code >= 80 && code <= 82) return { tr: 'Sağanak', en: 'Showers', icon: 'rain' };
  if (code >= 95) return { tr: 'Fırtına', en: 'Thunderstorm', icon: 'rain' };
  return { tr: 'Açık', en: 'Clear', icon: 'sun' };
}

app.get('/api/public/weather', async (_req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  const now = Date.now();
  if (weatherCache && now - weatherCachedAt < 600_000) {
    return res.json(weatherCache);
  }
  try {
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=41.0561&longitude=28.9183&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=Europe%2FIstanbul';
    const r = await fetch(url);
    if (!r.ok) throw new Error(`weather_http_${r.status}`);
    const d = await r.json();
    const cur = d.current || {};
    const info = mapWmoWeather(Number(cur.weather_code ?? 0));
    weatherCache = {
      tempC: Math.round(Number(cur.temperature_2m ?? 0)),
      humidity: Math.round(Number(cur.relative_humidity_2m ?? 0)),
      windKmh: Math.round(Number(cur.wind_speed_10m ?? 0)),
      labelTr: info.tr,
      labelEn: info.en,
      icon: info.icon,
      updatedAt: now,
    };
    weatherCachedAt = now;
    return res.json(weatherCache);
  } catch (err) {
    console.warn('Weather fetch warning:', err?.message || err);
    if (weatherCache) return res.json(weatherCache);
    return res.status(503).json({ error: 'Weather unavailable right now.' });
  }
});

// ---------------------------
// Public Certificate Verification (No Login Required; minimal non-contact fields only)
// ---------------------------
app.get('/api/public/verify-certificate/:regId', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const code = String(req.params.regId || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 40);
  if (!code || code.length < 4) {
    return res.status(400).json({ valid: false, error: 'Invalid verification code.' });
  }
  try {
    const badgeSnap = await db.collection('badges').where('regId', '==', code).limit(1).get();
    if (badgeSnap.empty) {
      return res.status(404).json({ valid: false, regId: code, error: 'Certificate not found.' });
    }
    const b = badgeSnap.docs[0].data() || {};
    let checkedIn = false;
    try {
      const checkSnap = await db
        .collection('checkins')
        .where('regId', '==', code)
        .where('checkinType', '==', 'check-in')
        .limit(1)
        .get();
      checkedIn = !checkSnap.empty;
    } catch {
      checkedIn = false;
    }
    return res.json({
      valid: true,
      regId: String(b.regId || code),
      name: String(b.name || ''),
      org: String(b.org || ''),
      country: String(b.country || ''),
      badgeCategory: String(b.badgeCategory || 'Attendee'),
      checkedIn,
      event: 'KohaCon27 İstanbul',
      datesTr: '23–27 Ağustos 2027',
      datesEn: '23–27 August 2027',
      venueTr: 'Rami Kütüphanesi, İstanbul',
      venueEn: 'Rami Library, İstanbul',
    });
  } catch (err) {
    console.error('Certificate verification error:', err);
    return res.status(503).json({ valid: false, error: 'Verification service temporarily unavailable.' });
  }
});

// ---------------------------
// KVKK (Law No. 6698) Explicit Consent & Right to Erasure
// ---------------------------
const KVKK_POLICY_VERSION = '2027-v1';

app.get('/api/privacy/consent', async (req, res) => {
  const user = await verifyUserRequest(req, res);
  if (!user) return;
  try {
    const snap = await db.collection('_kvkk_consents').doc(user.uid).get();
    res.set('Cache-Control', 'no-store');
    if (!snap.exists) {
      return res.json({
        consent: {
          crossBorderStorage: false,
          vcardSharing: false,
          photoWall: false,
          version: KVKK_POLICY_VERSION,
          updatedAt: null,
        },
      });
    }
    const d = snap.data() || {};
    return res.json({
      consent: {
        crossBorderStorage: Boolean(d.crossBorderStorage),
        vcardSharing: Boolean(d.vcardSharing),
        photoWall: Boolean(d.photoWall),
        version: String(d.version || KVKK_POLICY_VERSION),
        updatedAt:
          d.updatedAt && typeof d.updatedAt.toMillis === 'function'
            ? d.updatedAt.toMillis()
            : null,
      },
    });
  } catch (err) {
    console.error('KVKK consent fetch error:', err);
    return res.status(503).json({ error: 'Unable to load consent preferences.' });
  }
});

app.post('/api/privacy/consent', async (req, res) => {
  const user = await verifyUserRequest(req, res);
  if (!user) return;
  const payload = {
    crossBorderStorage: Boolean(req.body?.crossBorderStorage),
    vcardSharing: Boolean(req.body?.vcardSharing),
    photoWall: Boolean(req.body?.photoWall),
    version: KVKK_POLICY_VERSION,
    updatedAt: FieldValue.serverTimestamp(),
  };
  try {
    await db.collection('_kvkk_consents').doc(user.uid).set(payload);
    return res.json({ ok: true, consent: { ...payload, updatedAt: Date.now() } });
  } catch (err) {
    console.error('KVKK consent save error:', err);
    return res.status(503).json({ error: 'Unable to save consent preferences.' });
  }
});

app.post('/api/privacy/delete-my-data', async (req, res) => {
  const user = await verifyUserRequest(req, res);
  if (!user) return;
  try {
    const [subsSnap, ratingsSnap, photosSnap, myVotesSnap] = await Promise.all([
      db.collection('_push_subscriptions').where('uid', '==', user.uid).get(),
      db.collection('_session_ratings').where('uid', '==', user.uid).get(),
      db.collection('_photo_wall').where('uid', '==', user.uid).get(),
      db.collection('_photo_votes').where('uid', '==', user.uid).get(),
    ]);

    const photoVoteSnaps = await Promise.all(
      photosSnap.docs.map((p) => db.collection('_photo_votes').where('photoId', '==', p.id).get())
    );

    const deleteRefMap = new Map();
    const queueDelete = (ref) => deleteRefMap.set(ref.path, ref);
    queueDelete(db.collection('_vcard_profiles').doc(user.uid));
    queueDelete(db.collection('_kvkk_consents').doc(user.uid));
    subsSnap.docs.forEach((d) => queueDelete(d.ref));
    ratingsSnap.docs.forEach((d) => queueDelete(d.ref));
    photosSnap.docs.forEach((d) => queueDelete(d.ref));

    const deletedVotePaths = new Set();
    myVotesSnap.docs.forEach((d) => {
      deletedVotePaths.add(d.ref.path);
      queueDelete(d.ref);
    });
    photoVoteSnaps.forEach((snap) => {
      snap.docs.forEach((d) => {
        deletedVotePaths.add(d.ref.path);
        queueDelete(d.ref);
      });
    });

    const refsToDelete = Array.from(deleteRefMap.values());
    const BATCH_LIMIT = 450;
    for (let i = 0; i < refsToDelete.length; i += BATCH_LIMIT) {
      const batch = db.batch();
      refsToDelete.slice(i, i + BATCH_LIMIT).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }

    ratingsCache = null;
    ratingsCachedAt = 0;
    invalidatePhotosCache();
    invalidateOverviewCache();
    return res.json({
      ok: true,
      deleted: {
        vcard: true,
        pushSubscriptions: subsSnap.size,
        ratings: ratingsSnap.size,
        photos: photosSnap.size,
        photoVotes: deletedVotePaths.size,
      },
    });
  } catch (err) {
    console.error('KVKK erasure error:', err);
    return res.status(503).json({ error: 'Unable to erase personal data right now.' });
  }
});

app.post('/api/admin/invalidate-cache', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  invalidateCatalogCache();
  return res.json({ ok: true, version: catalogVersion });
});

app.get('/api/public/catalog-version', (_req, res) => {
  const now = Date.now();
  const fresh = Boolean(bootstrapCache && now - bootstrapCachedAt < CACHE_TTL_MS);
  res.set('Cache-Control', 'no-store');
  return res.json({
    version: fresh ? bootstrapCache.version : catalogVersion,
    stale: !fresh,
  });
});

app.get('/api/public/bootstrap', async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const now = Date.now();
    if (bootstrapCache && now - bootstrapCachedAt < CACHE_TTL_MS) {
      return res.json(bootstrapCache);
    }

    if (!bootstrapInflight) {
      bootstrapInflight = (async () => {
        await ensureSeedData();
        await ensureExpandedSchedule();
        const [sessionsSnap, speakersSnap, venuesSnap, annSnap, qSnap, resSnap, metaSnap] =
          await Promise.all([
            db.collection('sessions').get(),
            db.collection('speakers').get(),
            db.collection('venues').get(),
            db.collection('announcements').get(),
            db.collection('questions').where('approved', '==', true).get(),
            db.collection('_session_resources').get(),
            db.collection('_announcement_meta').get(),
          ]);

        const resourceMap = new Map();
        resSnap.docs.forEach((d) => resourceMap.set(d.id, d.data() || {}));
        const annMetaMap = new Map();
        metaSnap.docs.forEach((d) => annMetaMap.set(d.id, d.data() || {}));

        const sessions = sessionsSnap.docs
          .map(serializeDoc)
          .map((s) => {
            const extra = resourceMap.get(s.id);
            return extra
              ? {
                  ...s,
                  slidesUrl: String(extra.slidesUrl || ''),
                  recordingUrl: String(extra.recordingUrl || ''),
                }
              : s;
          })
          .sort((a, b) => a.day - b.day || String(a.time).localeCompare(String(b.time)));
        const speakers = speakersSnap.docs
          .map(serializeDoc)
          .sort((a, b) => String(a.id).localeCompare(String(b.id)));
        const venues = venuesSnap.docs
          .map(serializeDoc)
          .sort((a, b) => String(a.id).localeCompare(String(b.id)));
        const announcements = annSnap.docs
          .map(serializeDoc)
          .map(({ authorId: _omit, ...rest }) => {
            const meta = annMetaMap.get(rest.id);
            return {
              ...rest,
              authorId: '',
              ...(meta?.targetTab ? { targetTab: String(meta.targetTab) } : {}),
              ...(meta?.targetSessionId ? { targetSessionId: String(meta.targetSessionId) } : {}),
            };
          })
          .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
        const questions = qSnap.docs
          .map(serializeDoc)
          .map(({ authorId: _omitAuthor, voterIds: _omitVoters, ...rest }) => ({
            ...rest,
            authorId: '',
            voterIds: [],
          }))
          .sort((a, b) => {
            if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
            return Number(b.votes || 0) - Number(a.votes || 0);
          });

        const version = Date.now();
        catalogVersion = version;
        bootstrapCache = { version, sessions, speakers, venues, announcements, questions };
        bootstrapCachedAt = version;
        return bootstrapCache;
      })().finally(() => {
        bootstrapInflight = null;
      });
    }

    return res.json(await bootstrapInflight);
  } catch (err) {
    console.error('Bootstrap error:', err);
    return res.status(503).json({ error: 'Unable to load conference data right now.' });
  }
});

// ---- Stateless Digital Business Card endpoints (no DB storage, KVKK-safe) ----
function escapeHtmlCard(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeVCardServer(v) {
  return String(v || '')
    .replace(/\\/g, '\\\\')
    .replace(/[\r\n]+/g, ' ')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function safeCardUrl(raw) {
  return sanitizeHttpUrl(raw, 240);
}

function decodeCardParam(raw) {
  if (typeof raw !== 'string' || !raw || raw.length > 4096) return null;
  try {
    const b64 = raw.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
    const jsonStr = Buffer.from(b64 + pad, 'base64').toString('utf8');
    const obj = JSON.parse(jsonStr);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    const cleanField = (val, maxLen) =>
      String(val || '')
        .replace(/[\r\n]+/g, ' ')
        .trim()
        .slice(0, maxLen);
    const name = cleanField(obj.n, 140);
    if (!name) return null;
    const phoneRaw = String(obj.p || '')
      .replace(/[\r\n]+/g, '')
      .trim()
      .slice(0, 32);
    const phone = phoneRaw.startsWith('+')
      ? `+${phoneRaw.replace(/[^\d]/g, '')}`
      : phoneRaw.replace(/[^\d+]/g, '');
    const email = String(obj.e || '')
      .replace(/[\r\n]+/g, '')
      .trim()
      .slice(0, 160);
    return {
      n: name,
      o: cleanField(obj.o, 160),
      d: cleanField(obj.d, 160),
      t: cleanField(obj.t, 120),
      p: phone === '+' ? '' : phone,
      e: email,
      w: safeCardUrl(obj.w),
      r: cleanField(obj.r, 64),
    };
  } catch {
    return null;
  }
}

function buildServerVCard(card) {
  const parts = card.n.split(/\s+/).filter(Boolean);
  const first = parts.length <= 1 ? parts[0] || '' : parts.slice(0, -1).join(' ');
  const last = parts.length <= 1 ? '' : parts[parts.length - 1];
  const uid = crypto.randomUUID();
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `UID:urn:uuid:${uid}`,
    `N:${escapeVCardServer(last)};${escapeVCardServer(first)};;;`,
    `FN:${escapeVCardServer(card.n)}`,
  ];
  if (card.o || card.d) {
    lines.push(
      card.d
        ? `ORG:${escapeVCardServer(card.o)};${escapeVCardServer(card.d)}`
        : `ORG:${escapeVCardServer(card.o)}`
    );
  }
  if (card.t) lines.push(`TITLE:${escapeVCardServer(card.t)}`);
  if (card.p) lines.push(`TEL;TYPE=CELL,VOICE:${card.p}`);
  if (card.e) lines.push(`EMAIL;TYPE=INTERNET:${escapeVCardServer(card.e)}`);
  if (card.w) lines.push(`URL:${card.w}`);
  if (card.r) lines.push(`NOTE:KohaCon27 Istanbul (${escapeVCardServer(card.r)})`);
  lines.push('END:VCARD');
  return `${lines.join('\r\n')}\r\n`;
}

app.get('/card.vcf', (req, res) => {
  const card = decodeCardParam(String(req.query.d || ''));
  if (!card) {
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    });
    return res.status(400).type('text/plain').send('Invalid contact card');
  }
  const vcf = buildServerVCard(card);
  const slug =
    card.n
      .replace(/[ıİI]/g, 'i')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'contact';
  const ua = String(req.headers['user-agent'] || '');
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  res.set({
    'Content-Type': 'text/vcard; charset=utf-8',
    'Content-Disposition': `${isIOS ? 'inline' : 'attachment'}; filename="${slug}.vcf"`,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
  });
  return res.send(vcf);
});

app.get('/card', (req, res) => {
  const rawD = String(req.query.d || '');
  const card = decodeCardParam(rawD);
  if (!card) {
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    });
    return res
      .status(400)
      .type('html')
      .send(
        '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KohaCon27</title></head><body style="font-family:system-ui,sans-serif;text-align:center;padding:48px 20px"><h2>Geçersiz kartvizit bağlantısı</h2><p style="color:#64748b">Invalid contact card link</p><p><a href="/" style="color:#E00000;font-weight:700">KohaCon27’ye dön / Back to KohaCon27</a></p></body></html>'
      );
  }
  const vcfHref = `/card.vcf?d=${encodeURIComponent(rawD)}`;
  const waDigits = card.p ? card.p.replace(/[^\d]/g, '') : '';
  const orgLine = [card.o, card.d].filter(Boolean).join(' • ');
  const html = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="robots" content="noindex, nofollow" />
  <title>${escapeHtmlCard(card.n)} — KohaCon27 İstanbul</title>
  <style>
    :root { color-scheme: light dark; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100dvh;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f5f5f4;
      color: #0f172a;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    @media (prefers-color-scheme: dark) {
      body { background: #0b0f17; color: #f1f5f9; }
      .card { background: #131926 !important; border-color: #273244 !important; }
      .row { background: #0f172a !important; border-color: #273244 !important; color: #e2e8f0 !important; }
      .muted { color: #94a3b8 !important; }
    }
    .card {
      width: 100%;
      max-width: 420px;
      background: #fff;
      border: 1px solid #e7e5e4;
      border-radius: 28px;
      overflow: hidden;
      box-shadow: 0 20px 50px rgba(15, 23, 42, .12);
    }
    .hero {
      background: linear-gradient(135deg, #b80000 0%, #E00000 60%, #7f1d1d 100%);
      color: #fff;
      padding: 28px 24px 24px;
      text-align: center;
    }
    .badge {
      display: inline-block;
      background: rgba(255,255,255,.18);
      border-radius: 999px;
      padding: 4px 12px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .04em;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    h1 { margin: 0; font-size: 24px; line-height: 1.2; font-weight: 800; }
    .sub { margin: 6px 0 0; font-size: 13px; opacity: .92; font-weight: 600; }
    .body { padding: 20px; display: flex; flex-direction: column; gap: 10px; }
    .cta {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      width: 100%;
      padding: 14px 18px;
      border-radius: 16px;
      background: #E00000;
      color: #fff;
      text-decoration: none;
      font-size: 15px;
      font-weight: 800;
      text-align: center;
      box-shadow: 0 8px 20px rgba(224,0,0,.28);
    }
    .cta span { font-size: 11px; font-weight: 600; opacity: .9; letter-spacing: .02em; }
    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 14px;
      border: 1px solid #e7e5e4;
      background: #fafaf9;
      text-decoration: none;
      color: #0f172a;
      font-size: 13px;
      font-weight: 600;
      word-break: break-all;
    }
    .row small { font-size: 10px; font-weight: 700; text-transform: uppercase; opacity: .65; flex-shrink: 0; }
    .muted { text-align: center; font-size: 11px; color: #64748b; margin: 6px 0 0; line-height: 1.45; }
  </style>
</head>
<body>
  <main class="card">
    <div class="hero">
      <div class="badge">KohaCon27 İstanbul${card.r ? ` • ${escapeHtmlCard(card.r)}` : ''}</div>
      <h1>${escapeHtmlCard(card.n)}</h1>
      ${card.t ? `<p class="sub">${escapeHtmlCard(card.t)}</p>` : ''}
      ${orgLine ? `<p class="sub" style="opacity:.85">${escapeHtmlCard(orgLine)}</p>` : ''}
    </div>
    <div class="body">
      <a class="cta" id="add-contact" href="${escapeHtmlCard(vcfHref)}">＋ Rehbere Yeni Kişi Olarak Ekle<span>Add as New Contact</span></a>
      ${card.p ? `<a class="row" href="tel:${escapeHtmlCard(card.p)}"><span>📞 ${escapeHtmlCard(card.p)}</span><small>Ara / <span lang="en">Call</span></small></a>` : ''}
      ${waDigits ? `<a class="row" href="https://wa.me/${escapeHtmlCard(waDigits)}" target="_blank" rel="noopener noreferrer"><span>💬 WhatsApp</span><small>Mesaj / <span lang="en">Message</span></small></a>` : ''}
      ${card.e ? `<a class="row" href="mailto:${escapeHtmlCard(card.e)}"><span>✉️ ${escapeHtmlCard(card.e)}</span><small>E-posta / <span lang="en">Email</span></small></a>` : ''}
      ${card.w ? `<a class="row" href="${escapeHtmlCard(card.w)}" target="_blank" rel="noopener noreferrer"><span>🔗 ${escapeHtmlCard(card.w.replace(/^https?:\/\//i, ''))}</span><small>Web / <span lang="en">Link</span></small></a>` : ''}
      <p class="muted">Yeni kişi olarak kaydetmek için yukarıdaki kırmızı butona dokunun. Bu kart sunucuda saklanmaz.<br/>Tap the red button above to save as a new contact. Not stored on any server.</p>
    </div>
  </main>
  <script>
    (function () {
      var isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (isIOS && !sessionStorage.getItem('kc27_vcf_opened')) {
        sessionStorage.setItem('kc27_vcf_opened', '1');
        setTimeout(function () {
          window.location.href = ${JSON.stringify(vcfHref)};
        }, 180);
      }
    })();
  </script>
</body>
</html>`;
  res.set({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  return res.send(html);
});

const distDir = path.join(__dirname, 'dist');

app.get('/sw.js', (_req, res) => {
  res.set({
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Service-Worker-Allowed': '/',
    'Content-Type': 'application/javascript; charset=utf-8',
  });
  return res.sendFile(path.join(distDir, 'sw.js'));
});

app.get('/index.html', (_req, res) => {
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  return res.sendFile(path.join(distDir, 'index.html'));
});

app.get('/manifest.webmanifest', (_req, res) => {
  res.set({
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Content-Type': 'application/manifest+json; charset=utf-8',
  });
  return res.sendFile(path.join(distDir, 'manifest.webmanifest'));
});

app.use(
  '/icons',
  express.static(path.join(distDir, 'icons'), {
    maxAge: 0,
    setHeaders: (res) => {
      res.set('Cache-Control', 'no-cache, must-revalidate');
    },
  })
);

app.use(express.static(distDir, { index: false, maxAge: '7d' }));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  return res.sendFile(path.join(distDir, 'index.html'));
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, () => {
  console.log(`KohaCon27 server listening at http://localhost:${port}`);
  void ensureSeedData().then(() => ensureExpandedSchedule());
});
