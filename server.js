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
      console.log('Seeded initial KohaCon27 conference collections.');
    })().catch((err) => {
      seedPromise = null;
      console.error('Seed failed:', err);
    });
  }
  return seedPromise;
}

const app = express();
app.use(express.json());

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
    const isVerifiedAdmin =
      decoded.email === 'ismail.krc@gmail.com' && decoded.email_verified === true;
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
  if (!['ismail.krc@gmail.com', 'm.eneskale@gmail.com'].includes(String(decoded.email || '').toLowerCase()) || decoded.email_verified !== true) {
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

  const lang = req.body?.lang === 'en' ? 'en' : 'tr';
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

  const isAdminUser = ['ismail.krc@gmail.com', 'm.eneskale@gmail.com'].includes(String(user.email || '').toLowerCase()) && user.email_verified === true;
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
            const payload = JSON.stringify({
              title: data.lang === 'en' ? titleEn : titleTr,
              body: data.lang === 'en' ? bodyEn : bodyTr,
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

  const ALLOWED_TABS = new Set(['schedule', 'speakers', 'qr', 'map', 'qa']);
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

  const isAdminUser = ['ismail.krc@gmail.com', 'm.eneskale@gmail.com'].includes(String(user.email || '').toLowerCase()) && user.email_verified === true;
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
    res.set('Cache-Control', 'no-store');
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
  const clean = (v, max = 160) => String(v || '').trim().slice(0, max);
  const sanitizeUrl = (u) => {
    const s = clean(u, 240);
    if (!s) return '';
    return /^https?:\/\//i.test(s) ? s : `https://${s}`;
  };
  const payload = {
    title: clean(req.body?.title, 120),
    phone: clean(req.body?.phone, 40),
    email: clean(req.body?.email, 160),
    website: sanitizeUrl(req.body?.website),
    sharePhone: Boolean(req.body?.sharePhone),
    shareEmail: Boolean(req.body?.shareEmail),
    shareWebsite: Boolean(req.body?.shareWebsite),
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
  void ensureSeedData();
});
