import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  BellOff,
  BellRing,
  CalendarDays,
  CalendarPlus,
  CalendarX,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Coffee,
  Compass,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Map as MapIcon,
  Moon,
  Navigation,
  PhoneCall,
  PlayCircle,
  Sun,
  Train,
  Tv,
  MapPin,
  MessageSquarePlus,
  Plus,
  QrCode,
  Radio,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import {
  auth,
  consumePendingProfile,
  db,
  formatAuthError,
  getStandaloneUrl,
  handleFirestoreError,
  OperationType,
  registerWithEmail,
  resetPasswordForEmail,
  signInAsGuest,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import { DAYS, HALLS, isAdminEmail } from './data/seedData';
import { detectDeviceLang, isSupportedLang, SUPPORTED_LANGS, t } from './i18n';
import type {
  AnnouncementItem,
  AttendeeBadge,
  BadgeCategory,
  BootstrapPayload,
  CheckInLog,
  CheckinType,
  Lang,
  QaQuestion,
  SessionItem,
  SessionRatingSummary,
  SpeakerItem,
  TabKey,
  VenueZoneItem,
} from './types';
import { QrCameraScanner } from './components/QrCameraScanner';
import { AdminDashboard } from './components/AdminDashboard';
import { VCardSection } from './components/VCardSection';
import { CertificateModal } from './components/CertificateModal';
import { KvkkModal } from './components/KvkkModal';
import { KioskView } from './components/KioskView';
import { VerifyCertificateView } from './components/VerifyCertificateView';
import MeniscusTabBar, { type MeniscusItem } from './components/ui/meniscus-liquid-tab-bar';
import { PhotoWallSection, SponsorsSection } from './components/CommunityExtras';
import { downloadSessionsIcs, getGoogleCalendarUrl } from './utils/calendar';
import {
  findConflictingSessionIds,
  getUpcomingFavoriteSessions,
} from './utils/schedule';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ToastItem {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'warning';
}

function tsToMillis(val: unknown): number {
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function checkinTsMillis(c: CheckInLog): number {
  const raw = c as CheckInLog & { timestamp?: unknown };
  return tsToMillis(raw.createdAt) || tsToMillis(raw.timestamp);
}

function formatCheckinTimeLabel(c: CheckInLog, isTr: boolean): string {
  const raw = c as CheckInLog & { timestamp?: unknown; mealDate?: string };
  if (raw.mealDate && c.timeLabel) return `${raw.mealDate} • ${c.timeLabel}`;
  if (c.timeLabel) return c.timeLabel;
  const ms = checkinTsMillis(c);
  if (ms > 0) {
    return new Date(ms).toLocaleTimeString(isTr ? 'tr-TR' : 'en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return raw.mealDate || '';
}

const ALLOWED_DEEP_LINK_TABS: readonly TabKey[] = [
  'schedule',
  'speakers',
  'qr',
  'map',
  'qa',
  'certificate',
];

type ThemePref = 'auto' | 'light' | 'dark';
type NotifPerm = NotificationPermission | 'unsupported';

function readNotifPerm(): NotifPerm {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: window-controls-overlay)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function readThemePref(): ThemePref {
  try {
    const v = localStorage.getItem('kc27_theme');
    return v === 'light' || v === 'dark' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

function annVersionKey(a: AnnouncementItem): string {
  const ts = tsToMillis(a.createdAt);
  return ts > 0 ? `${a.id}:${ts}` : a.id;
}

function nowTimeLabel(): string {
  return new Date().toTimeString().slice(0, 5);
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function slugifySessionId(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || `ses-${Date.now().toString(36)}`;
}

const HALL_CHOICES = HALLS.filter((h) => h.id !== 'ALL');

type AuthModalTab = 'email-login' | 'email-register' | 'guest';

function playAlertChime() {
  try {
    if ('vibrate' in navigator) {
      navigator.vibrate([120, 60, 120]);
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // ignore autoplay / audio restrictions
  }
}

async function getReadyServiceWorker(timeoutMs = 5000): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), timeoutMs)),
    ]);
  } catch {
    return null;
  }
}

const QA_EXTRA_TEXT: Record<
  Lang,
  { photoWallBtn: string; dayLabel: string; translateBtn: string }
> = {
  tr: { photoWallBtn: '📸 Fotoğraf Duvarı', dayLabel: 'Gün', translateBtn: 'Çevir' },
  en: { photoWallBtn: '📸 Photo Wall', dayLabel: 'Day', translateBtn: 'Translate' },
  fr: { photoWallBtn: '📸 Mur photo', dayLabel: 'Jour', translateBtn: 'Traduire' },
  de: { photoWallBtn: '📸 Fotowand', dayLabel: 'Tag', translateBtn: 'Übersetzen' },
  mi: { photoWallBtn: '📸 Pātū Whakaahua', dayLabel: 'Rā', translateBtn: 'Whakamāori' },
};

const UI_I18N: Record<
  Lang,
  {
    mobileSignIn: string;
    subTabProgram: string;
    subTabPhotos: string;
    themeLight: string;
    themeDark: string;
    switchToLight: string;
    switchToDark: string;
    kvkkFooter: string;
    primaryNav: string;
    fullNamePlaceholder: string;
    orgPlaceholder: string;
    countryPlaceholder: string;
    roles: Record<BadgeCategory, string>;
  }
> = {
  tr: {
    mobileSignIn: 'Giriş',
    subTabProgram: '📅 Program Akışı',
    subTabPhotos: '📸 Fotoğraf Duvarı & Oylama',
    themeLight: 'Gündüz',
    themeDark: 'Gece',
    switchToLight: 'Aydınlık Moda Geç',
    switchToDark: 'Karanlık Moda Geç',
    kvkkFooter: 'KVKK Aydınlatma & Açık Rıza',
    primaryNav: 'Ana Menü',
    fullNamePlaceholder: 'Ad Soyad',
    orgPlaceholder: 'Kurum',
    countryPlaceholder: 'Ülke',
    roles: {
      Attendee: 'Katılımcı',
      Speaker: 'Konuşmacı',
      Developer: 'Geliştirici',
      Organizer: 'Organizatör',
    },
  },
  en: {
    mobileSignIn: 'Sign in',
    subTabProgram: '📅 Schedule',
    subTabPhotos: '📸 Photo Wall & Voting',
    themeLight: 'Light',
    themeDark: 'Dark',
    switchToLight: 'Switch to Light Mode',
    switchToDark: 'Switch to Dark Mode',
    kvkkFooter: 'KVKK Privacy & Consent',
    primaryNav: 'Primary Navigation',
    fullNamePlaceholder: 'Full Name',
    orgPlaceholder: 'Organization',
    countryPlaceholder: 'Country',
    roles: {
      Attendee: 'Attendee',
      Speaker: 'Speaker',
      Developer: 'Developer',
      Organizer: 'Organizer',
    },
  },
  fr: {
    mobileSignIn: 'Connexion',
    subTabProgram: '📅 Programme',
    subTabPhotos: '📸 Mur photo & Votes',
    themeLight: 'Clair',
    themeDark: 'Sombre',
    switchToLight: 'Passer en mode clair',
    switchToDark: 'Passer en mode sombre',
    kvkkFooter: 'Confidentialité & Consentement KVKK',
    primaryNav: 'Navigation principale',
    fullNamePlaceholder: 'Nom complet',
    orgPlaceholder: 'Organisation',
    countryPlaceholder: 'Pays',
    roles: {
      Attendee: 'Participant',
      Speaker: 'Intervenant',
      Developer: 'Développeur',
      Organizer: 'Organisateur',
    },
  },
  de: {
    mobileSignIn: 'Login',
    subTabProgram: '📅 Programm',
    subTabPhotos: '📸 Fotowand & Wahl',
    themeLight: 'Hell',
    themeDark: 'Dunkel',
    switchToLight: 'Zum hellen Modus wechseln',
    switchToDark: 'Zum dunklen Modus wechseln',
    kvkkFooter: 'KVKK Datenschutz & Einwilligung',
    primaryNav: 'Hauptnavigation',
    fullNamePlaceholder: 'Vollständiger Name',
    orgPlaceholder: 'Organisation',
    countryPlaceholder: 'Land',
    roles: {
      Attendee: 'Teilnehmer',
      Speaker: 'Referent',
      Developer: 'Entwickler',
      Organizer: 'Organisator',
    },
  },
  mi: {
    mobileSignIn: 'Takiuru',
    subTabProgram: '📅 Hōtaka',
    subTabPhotos: '📸 Pātū Whakaahua & Pōti',
    themeLight: 'Ao',
    themeDark: 'Pō',
    switchToLight: 'Huri ki te Aratau Ao',
    switchToDark: 'Huri ki te Aratau Pō',
    kvkkFooter: 'Tūmataiti & Whakaaetanga KVKK',
    primaryNav: 'Tahua Matua',
    fullNamePlaceholder: 'Ingoa Katoa',
    orgPlaceholder: 'Whakahaere',
    countryPlaceholder: 'Whenua',
    roles: {
      Attendee: 'Kaiuru',
      Speaker: 'Kaikōrero',
      Developer: 'Kaiwhakawhanake',
      Organizer: 'Kaiwhakahaere',
    },
  },
};

const CERT_PAGE_TEXT: Record<
  Lang,
  {
    title: string;
    subtitle: string;
    verifyBtn: string;
    signInTitle: string;
    signInDesc: string;
    signInBtn: string;
    codeLabel: string;
    confirmed: string;
    preview: string;
    openBtn: string;
    editBtn: string;
    whatTitle: string;
    b1: string;
    b2: string;
    b3: string;
  }
> = {
  tr: {
    title: 'Katılım Sertifikası',
    subtitle: 'Yatay A4 (TR/EN) PDF & PNG indirme, çevrimiçi doğrulama, LinkedIn ve Instagram paylaşımı',
    verifyBtn: 'Sertifika Doğrula',
    signInTitle: 'Sertifikanızı Oluşturmak İçin Giriş Yapın',
    signInDesc: 'Adınız, kurumunuz ve doğrulama kodunuzla size özel çift dilli (TR/EN) sertifikanız anında hazırlanır.',
    signInBtn: 'Giriş Yap',
    codeLabel: 'Doğrulama Kodu',
    confirmed: 'Giriş Onaylandı • Resmi Sertifika Hazır',
    preview: 'Önizleme Modu — Yemek QR okutulduğunda resmi onaylanır',
    openBtn: 'Önizle, PDF / PNG İndir & Paylaş',
    editBtn: 'Ad / Kurum Bilgisini Düzenle',
    whatTitle: 'Sertifika ile neler yapabilirsiniz?',
    b1: 'Tek tıkla Yatay A4 PDF veya yüksek çözünürlüklü PNG (2970×2100) olarak indirin.',
    b2: 'LinkedIn Profiline Ekle ile 2 saniyelik rehber sonrası otomatik aktarın; Medya ve Yetenekleri kopyalayın.',
    b3: 'Instagram Gönderi (1:1) ve Hikâye (9:16) görsellerini otomatik kopyalanan metinle paylaşın.',
  },
  en: {
    title: 'Certificate of Participation',
    subtitle: 'Landscape A4 (TR/EN) PDF & PNG download, online verification, LinkedIn & Instagram sharing',
    verifyBtn: 'Verify Certificate',
    signInTitle: 'Sign In to Access Your Certificate',
    signInDesc: 'Your personalized bilingual (TR/EN) certificate with verification QR is generated automatically.',
    signInBtn: 'Sign In',
    codeLabel: 'Verification Code',
    confirmed: 'Check-In Confirmed • Official Certificate Ready',
    preview: 'Preview Mode — Confirmed after Lunch QR check-in',
    openBtn: 'Preview, PDF / PNG & Share',
    editBtn: 'Edit Name / Organization',
    whatTitle: 'What you can do with your certificate:',
    b1: 'Download as Landscape A4 PDF or high-resolution PNG (2970×2100).',
    b2: 'Add to LinkedIn Profile with our 2-second guide, Skills chips, and Media PNG.',
    b3: 'Share Instagram Post (1:1) and Story (9:16) graphics with auto-copied captions.',
  },
  fr: {
    title: 'Certificat de participation',
    subtitle: 'PDF & PNG A4 paysage (TR/EN), vérification en ligne, partage LinkedIn & Instagram',
    verifyBtn: 'Vérifier le certificat',
    signInTitle: 'Connectez-vous pour accéder à votre certificat',
    signInDesc: 'Votre certificat bilingue (TR/EN) personnalisé avec QR de vérification est généré automatiquement.',
    signInBtn: 'Se connecter',
    codeLabel: 'Code de vérification',
    confirmed: 'Présence confirmée • Certificat officiel prêt',
    preview: 'Mode aperçu — Confirmé après le scan du QR déjeuner',
    openBtn: 'Aperçu, PDF / PNG & Partage',
    editBtn: 'Modifier nom / organisme',
    whatTitle: 'Ce que vous pouvez faire avec votre certificat :',
    b1: 'Télécharger en PDF A4 paysage ou PNG haute résolution (2970×2100).',
    b2: 'Ajouter au profil LinkedIn avec notre guide de 2 secondes, compétences et média PNG.',
    b3: 'Partager des visuels Instagram Post (1:1) et Story (9:16) avec légende copiée.',
  },
  de: {
    title: 'Teilnahmezertifikat',
    subtitle: 'A4-Querformat (TR/EN) PDF & PNG Download, Online-Prüfung, LinkedIn & Instagram',
    verifyBtn: 'Zertifikat prüfen',
    signInTitle: 'Anmelden für Ihr Zertifikat',
    signInDesc: 'Ihr personalisiertes zweisprachiges Zertifikat (TR/EN) mit Prüf-QR wird automatisch erstellt.',
    signInBtn: 'Anmelden',
    codeLabel: 'Prüfcode',
    confirmed: 'Check-in bestätigt • Offizielles Zertifikat bereit',
    preview: 'Vorschaumodus — Bestätigung nach Lunch-QR-Scan',
    openBtn: 'Vorschau, PDF / PNG & Teilen',
    editBtn: 'Name / Organisation bearbeiten',
    whatTitle: 'Was Sie mit Ihrem Zertifikat tun können:',
    b1: 'Als A4-Querformat-PDF oder hochauflösendes PNG (2970×2100) herunterladen.',
    b2: 'Mit 2-Sekunden-Hinweis zu LinkedIn hinzufügen; Kenntnisse und Medien-PNG kopieren.',
    b3: 'Instagram-Post (1:1) und Story (9:16) mit automatisch kopiertem Text teilen.',
  },
  mi: {
    title: 'Tiwhikete Whakauru',
    subtitle: 'PDF & PNG A4 whakapae (TR/EN), manatoko ipurangi, LinkedIn me Instagram',
    verifyBtn: 'Manatoko Tiwhikete',
    signInTitle: 'Takiuru kia kite i tō tiwhikete',
    signInDesc: 'Ka waihangatia aunoatia tō tiwhikete reorua (TR/EN) me te QR manatoko.',
    signInBtn: 'Takiuru',
    codeLabel: 'Waehere Manatoko',
    confirmed: 'Kua whakaaetia • Kua rite te tiwhikete whaimana',
    preview: 'Aratau arokite — Ka whakaaetia i muri i te karapa QR tina',
    openBtn: 'Arokite, PDF / PNG & Tohatoha',
    editBtn: 'Whakatika Ingoa / Whakahaere',
    whatTitle: 'Ngā mea ka taea e koe me tō tiwhikete:',
    b1: 'Tikiake hei PDF A4 whakapae, hei PNG kounga teitei rānei (2970×2100).',
    b2: 'Tāpiri ki LinkedIn me te aratohu 2-hēkona, ngā pūkenga me te PNG.',
    b3: 'Tohatoha Pou Instagram (1:1) me te Kōrero (9:16) me te kupu kua tāruatia.',
  },
};

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('kc27_lang');
      if (isSupportedLang(saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return detectDeviceLang();
  });
  const langRef = useRef<Lang>(lang);
  useEffect(() => {
    langRef.current = lang;
    try {
      document.documentElement.lang = lang;
    } catch {
      // ignore
    }
  }, [lang]);
  const [activeTab, setActiveTab] = useState<TabKey>('schedule');
  const [scheduleDay, setScheduleDay] = useState<number>(1);
  const [scheduleHall, setScheduleHall] = useState<string>('ALL');
  const [onlyFavorites, setOnlyFavorites] = useState<boolean>(false);
  const [speakerSearch, setSpeakerSearch] = useState<string>('');
  const [selectedSpeaker, setSelectedSpeaker] = useState<SpeakerItem | null>(null);
  const [selectedZoneKey, setSelectedZoneKey] = useState<string>('F1 Main Auditorium');

  const [qrSubTab, setQrSubTab] = useState<'badge' | 'scanner'>('badge');
  const [manualRegId, setManualRegId] = useState<string>('');
  const [qaSession, setQaSession] = useState<string>('ses-1');
  const [qaSort, setQaSort] = useState<'popular' | 'newest'>('popular');
  const [qaModMode, setQaModMode] = useState<boolean>(false);
  const [qaText, setQaText] = useState<string>('');
  const [qaAnon, setQaAnon] = useState<boolean>(false);

  const [annModalOpen, setAnnModalOpen] = useState<boolean>(false);
  const [adminAnnOpen, setAdminAnnOpen] = useState<boolean>(false);
  const [newAnnTitle, setNewAnnTitle] = useState<string>('');
  const [newAnnBody, setNewAnnBody] = useState<string>('');
  const [lastSeenAnnIds, setLastSeenAnnIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('kc27_seen_ann_v2');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [pwaModalOpen, setPwaModalOpen] = useState<boolean>(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => detectStandalone());
  const [notifPerm, setNotifPerm] = useState<NotifPerm>(() => readNotifPerm());
  const [themePref, setThemePref] = useState<ThemePref>(() => readThemePref());
  const [isDark, setIsDark] = useState<boolean>(() => {
    const p = readThemePref();
    if (p === 'dark') return true;
    if (p === 'light') return false;
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  });
  const openAnnRef = useRef<() => void>(() => {});
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [showAuthFallback, setShowAuthFallback] = useState<boolean>(false);

  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<AuthModalTab>('email-login');
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authName, setAuthName] = useState<string>('');
  const [authOrg, setAuthOrg] = useState<string>('');
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const authResolverRef = useRef<((u: User | null) => void) | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [speakers, setSpeakers] = useState<SpeakerItem[]>([]);
  const [venues, setVenues] = useState<VenueZoneItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [badge, setBadge] = useState<AttendeeBadge | null>(null);
  const [badgeDraftName, setBadgeDraftName] = useState<string>('');
  const [badgeDraftOrg, setBadgeDraftOrg] = useState<string>('');
  const [badgeDraftCategory, setBadgeDraftCategory] = useState<BadgeCategory>('Attendee');
  const [badgeDraftCountry, setBadgeDraftCountry] = useState<string>('Türkiye');
  const [allBadges, setAllBadges] = useState<AttendeeBadge[]>([]);
  const [checkIns, setCheckIns] = useState<CheckInLog[]>([]);
  const [questions, setQuestions] = useState<QaQuestion[]>([]);
  const [approvedQuestionsMap, setApprovedQuestionsMap] = useState<Record<string, QaQuestion>>({});
  const [ownQuestionsMap, setOwnQuestionsMap] = useState<Record<string, QaQuestion>>({});

  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const knownAnnIdsRef = useRef<Set<string>>(new Set());
  const annInitializedRef = useRef<boolean>(false);
  const catalogVersionRef = useRef<number>(0);
  const badgeEnsuringRef = useRef<string | null>(null);
  const isAdminRef = useRef<boolean>(false);

  const [notifEnabled, setNotifEnabled] = useState<boolean>(true);
  const notifEnabledRef = useRef<boolean>(true);
  const [notifWelcomeModalOpen, setNotifWelcomeModalOpen] = useState<boolean>(false);
  const [pushSubscribed, setPushSubscribed] = useState<boolean>(false);
  const [pushBusy, setPushBusy] = useState<boolean>(false);
  const [liveAlertBanner, setLiveAlertBanner] = useState<AnnouncementItem | null>(null);
  const [resendingAnnId, setResendingAnnId] = useState<string | null>(null);
  const [detailSession, setDetailSession] = useState<SessionItem | null>(null);
  const [kioskMode, setKioskMode] = useState<boolean>(() => {
    try {
      const p = window.location.pathname.replace(/\/+$/, '');
      return p === '/kiosk' || new URLSearchParams(window.location.search).get('kiosk') === '1';
    } catch {
      return false;
    }
  });
  const [verifyRouteCode, setVerifyRouteCode] = useState<string | null>(() => {
    try {
      const p = window.location.pathname.replace(/\/+$/, '');
      const sp = new URLSearchParams(window.location.search);
      if (p === '/verify') return sp.get('code') || '';
      if (p.startsWith('/verify/')) return decodeURIComponent(p.slice('/verify/'.length));
      if (sp.has('verify')) return sp.get('code') || sp.get('verify') || '';
      return null;
    } catch {
      return null;
    }
  });
  const [certificateOpen, setCertificateOpen] = useState<boolean>(false);
  const [kvkkModalTab, setKvkkModalTab] = useState<'notice' | 'consent' | null>(null);
  const [vcardResetKey, setVcardResetKey] = useState<number>(0);
  const [mealStatus, setMealStatus] = useState<{ todayCount: number; maxMealsPerDay: number; remaining: number }>({
    todayCount: 0,
    maxMealsPerDay: 1,
    remaining: 1,
  });
  const [homeSubTab, setHomeSubTab] = useState<'program' | 'photos'>('program');
  const [cardSubTab, setCardSubTab] = useState<'vcard' | 'lunch' | 'profile'>('vcard');
  const [lunchQrFullOpen, setLunchQrFullOpen] = useState<boolean>(false);
  const lunchQrFullCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sessionRatings, setSessionRatings] = useState<Record<string, SessionRatingSummary>>({});
  const [rateScore, setRateScore] = useState<number>(5);
  const [rateComment, setRateComment] = useState<string>('');
  const [rateBusy, setRateBusy] = useState<boolean>(false);

  const [sendNotifModalOpen, setSendNotifModalOpen] = useState<boolean>(false);
  const [sendNotifTitleTr, setSendNotifTitleTr] = useState<string>('');
  const [sendNotifTitleEn, setSendNotifTitleEn] = useState<string>('');
  const [sendNotifBodyTr, setSendNotifBodyTr] = useState<string>('');
  const [sendNotifBodyEn, setSendNotifBodyEn] = useState<string>('');
  const [sendNotifTargetTab, setSendNotifTargetTab] = useState<string>('');
  const [sendNotifTargetSessionId, setSendNotifTargetSessionId] = useState<string>('');
  const [sendNotifBusy, setSendNotifBusy] = useState<boolean>(false);

  const [sessionModalOpen, setSessionModalOpen] = useState<boolean>(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [sesId, setSesId] = useState<string>('');
  const [sesDay, setSesDay] = useState<number>(1);
  const [sesTime, setSesTime] = useState<string>('10:00 – 11:00');
  const [sesHall, setSesHall] = useState<string>('F1 Main Auditorium');
  const [sesLive, setSesLive] = useState<boolean>(false);
  const [sesSpeakerIds, setSesSpeakerIds] = useState<string[]>([]);
  const [sesTitleTr, setSesTitleTr] = useState<string>('');
  const [sesTitleEn, setSesTitleEn] = useState<string>('');
  const [sesDescTr, setSesDescTr] = useState<string>('');
  const [sesDescEn, setSesDescEn] = useState<string>('');
  const [sesBusy, setSesBusy] = useState<boolean>(false);

  const isAdmin = Boolean(
    authUser && isAdminEmail(authUser.email) && authUser.emailVerified
  );

  const pushToast = (message: string, tone: ToastItem['tone'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  };

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const onInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
      setPwaModalOpen(false);
      notifEnabledRef.current = true;
      setNotifEnabled(true);
      if (auth.currentUser) {
        try {
          localStorage.removeItem(`kc27_notif_optout_${auth.currentUser.uid}`);
        } catch {
          // ignore storage errors
        }
      }
      if ('Notification' in window && Notification.permission === 'default') {
        void Notification.requestPermission()
          .then((perm) => {
            setNotifPerm(perm);
            if (auth.currentUser) {
              void syncPushEnrollment(auth.currentUser, {
                requestBrowserPerm: false,
                forceSync: true,
              }).then((mode) => setPushSubscribed(mode === 'webpush'));
            }
          })
          .catch(() => {});
      } else if (auth.currentUser) {
        void syncPushEnrollment(auth.currentUser, {
          requestBrowserPerm: false,
          forceSync: true,
        }).then((mode) => setPushSubscribed(mode === 'webpush'));
      }
      setNotifWelcomeModalOpen(true);
    };
    const refreshPerm = () => setNotifPerm(readNotifPerm());
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshPerm();
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('focus', refreshPerm);
    document.addEventListener('visibilitychange', onVisible);
    let permStatus: PermissionStatus | null = null;
    navigator.permissions
      ?.query({ name: 'notifications' as PermissionName })
      .then((st) => {
        permStatus = st;
        st.onchange = refreshPerm;
      })
      .catch(() => {});
    const standaloneMq = window.matchMedia?.('(display-mode: standalone)');
    const onStandaloneChange = () => setIsStandalone(detectStandalone());
    standaloneMq?.addEventListener?.('change', onStandaloneChange);

    // First open: immediately recommend installing the app (once per session), except in Kiosk/TV mode
    let installTimer: number | undefined;
    try {
      const p = window.location.pathname.replace(/\/+$/, '');
      const isKioskUrl = p === '/kiosk' || new URLSearchParams(window.location.search).get('kiosk') === '1';
      const isVerifyUrl = p === '/verify' || p.startsWith('/verify/') || new URLSearchParams(window.location.search).has('verify');
      if (
        !isKioskUrl &&
        !isVerifyUrl &&
        !detectStandalone() &&
        sessionStorage.getItem('kc27_install_prompted') !== '1'
      ) {
        sessionStorage.setItem('kc27_install_prompted', '1');
        installTimer = window.setTimeout(() => setPwaModalOpen(true), 700);
      }
    } catch {
      // ignore storage errors
    }

    // Deep-link from URL query params (?tab=schedule&session=ses-1)
    try {
      const sp = new URLSearchParams(window.location.search);
      const qTab = sp.get('tab');
      if (qTab && ALLOWED_DEEP_LINK_TABS.includes(qTab as TabKey)) {
        setActiveTab(qTab as TabKey);
      }
      const qSes = sp.get('session');
      if (qSes) {
        setQaSession(qSes);
      }
    } catch {
      // ignore URL errors
    }

    // Fetch aggregated session ratings (30s server cache)
    fetch('/api/sessions/ratings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { ratings?: Record<string, SessionRatingSummary> } | null) => {
        if (d?.ratings) setSessionRatings(d.ratings);
      })
      .catch(() => {});

    // Open target tab or announcements when a push notification is clicked
    const onSwMessage = (ev: MessageEvent) => {
      if (ev.data && ev.data.type === 'kc27-open-announcements') {
        const tTab = String(ev.data.targetTab || '');
        const tSes = String(ev.data.targetSessionId || '');
        if (tTab && ALLOWED_DEEP_LINK_TABS.includes(tTab as TabKey)) {
          setActiveTab(tTab as TabKey);
          if (tSes) setQaSession(tSes);
        } else {
          openAnnRef.current();
        }
      }
    };
    navigator.serviceWorker?.addEventListener('message', onSwMessage);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('focus', refreshPerm);
      document.removeEventListener('visibilitychange', onVisible);
      if (permStatus) permStatus.onchange = null;
      standaloneMq?.removeEventListener?.('change', onStandaloneChange);
      if (installTimer) window.clearTimeout(installTimer);
      navigator.serviceWorker?.removeEventListener('message', onSwMessage);
    };
  }, []);

  // Theme: follow the device by default, optional manual override
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = themePref === 'dark' || (themePref === 'auto' && mq.matches);
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? '#0b1120' : '#E00000');
    };
    apply();
    try {
      if (themePref === 'auto') localStorage.removeItem('kc27_theme');
      else localStorage.setItem('kc27_theme', themePref);
    } catch {
      // ignore storage errors
    }
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [themePref]);

  useEffect(() => {
    notifEnabledRef.current = notifEnabled;
  }, [notifEnabled]);

  useEffect(() => {
    isAdminRef.current = isAdmin;
  }, [isAdmin]);

  const refreshPublicCatalog = async (triggerAlertOnNewAnn: boolean) => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) throw new Error('bootstrap_failed');
      const data = (await res.json()) as BootstrapPayload;
      catalogVersionRef.current = data.version || Date.now();
      if (!isAdminRef.current) {
        setSessions(data.sessions || []);
        setSpeakers(data.speakers || []);
        setVenues(data.venues || []);
        const anns = data.announcements || [];
        if (!annInitializedRef.current) {
          anns.forEach((a) => knownAnnIdsRef.current.add(annVersionKey(a)));
          annInitializedRef.current = true;
        } else {
          const newlyAdded = anns.filter((a) => !knownAnnIdsRef.current.has(annVersionKey(a)));
          anns.forEach((a) => knownAnnIdsRef.current.add(annVersionKey(a)));
          if (triggerAlertOnNewAnn && newlyAdded.length > 0 && notifEnabledRef.current) {
            const newest = newlyAdded[0];
            setLiveAlertBanner(newest);
            playAlertChime();
            if ('Notification' in window && Notification.permission === 'granted') {
              const isNotifTr = langRef.current === 'tr';
              const title = isNotifTr ? newest.titleTr : newest.titleEn;
              const body = isNotifTr ? newest.bodyTr : newest.bodyEn;
              void getReadyServiceWorker(3000)
                .then((reg) => {
                  if (reg) {
                    return reg.showNotification(title, {
                      body,
                      icon: '/icons/notif-icon-192.png',
                      badge: '/icons/notif-badge-96.png',
                      tag: annVersionKey(newest),
                    });
                  }
                  new Notification(title, { body, icon: '/icons/notif-icon-192.png', tag: annVersionKey(newest) });
                  return undefined;
                })
                .catch(() => {});
            }
          }
        }
        setAnnouncements(anns);
        if (!auth.currentUser) {
          setQuestions(data.questions || []);
        }
      }
      setLoading(false);
    } catch {
      setLoading(false);
    }
  };

  // Load initial public catalog from single-flight RAM cache (0 direct unauthenticated Firestore reads)
  useEffect(() => {
    void refreshPublicCatalog(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lightweight catalog-version watcher for all non-admin visitors & attendees (0 DB reads on steady state)
  useEffect(() => {
    if (isAdmin) return;
    let checking = false;
    const checkVersion = async () => {
      if (checking || document.visibilityState !== 'visible') return;
      checking = true;
      try {
        const res = await fetch('/api/public/catalog-version');
        if (!res.ok) return;
        const info = (await res.json()) as { version?: number; stale?: boolean };
        if (info.stale || (info.version && info.version !== catalogVersionRef.current)) {
          await refreshPublicCatalog(true);
        }
      } catch {
        // ignore transient network errors
      } finally {
        checking = false;
      }
    };
    const timer = window.setInterval(() => {
      void checkVersion();
    }, 15000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkVersion();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  // Auth listener & strictly scoped real-time Firestore subscriptions
  useEffect(() => {
    let unsubs: Unsubscribe[] = [];
    let authGen = 0;
    const clearListeners = () => {
      unsubs.forEach((u) => u());
      unsubs = [];
    };

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      const myGen = ++authGen;
      clearListeners();
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        badgeEnsuringRef.current = null;
        setFavoriteIds([]);
        setBadge(null);
        setAllBadges([]);
        setCheckIns([]);
        setApprovedQuestionsMap({});
        setOwnQuestionsMap({});
        setQaModMode(false);
        setNotifEnabled(true);
        setNotifWelcomeModalOpen(false);
        return;
      }

      const optedOut = localStorage.getItem(`kc27_notif_optout_${user.uid}`) === '1';
      setNotifEnabled(!optedOut);
      notifEnabledRef.current = !optedOut;
      {
        const welcomeSeen = localStorage.getItem(`kc27_notif_welcome_${user.uid}`) === '1';
        const fullyOn = !optedOut && readNotifPerm() === 'granted';
        let naggedThisSession = false;
        try {
          naggedThisSession = sessionStorage.getItem('kc27_notif_nag') === '1';
          if (!fullyOn) sessionStorage.setItem('kc27_notif_nag', '1');
        } catch {
          // ignore storage errors
        }
        // Always ask again (once per session) while alerts are off
        if (!welcomeSeen || (!fullyOn && !naggedThisSession)) {
          setNotifWelcomeModalOpen(true);
        }
      }

      const userIsAdmin = isAdminEmail(user.email) && user.emailVerified;
      const pendingProfile = consumePendingProfile();
      const badgeRef = doc(db, 'badges', user.uid);

      // Personal bookmarks (always scoped to ownerId)
      unsubs.push(
        onSnapshot(
          query(collection(db, 'favorites'), where('ownerId', '==', user.uid)),
          (snap) => {
            setFavoriteIds(snap.docs.map((d) => String(d.data().sessionId)));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'favorites')
        )
      );

      // Personal badge doc (triggers server-side creation once if missing — no redundant pre-getDoc)
      unsubs.push(
        onSnapshot(
          badgeRef,
          (snap) => {
            if (snap.exists()) {
              const data = snap.data() as AttendeeBadge;
              setBadge(data);
              setBadgeDraftName(data.name);
              setBadgeDraftOrg(data.org);
              setBadgeDraftCategory(data.badgeCategory);
              setBadgeDraftCountry(data.country);
              return;
            }
            if (badgeEnsuringRef.current === user.uid || myGen !== authGen) return;
            badgeEnsuringRef.current = user.uid;
            void user
              .getIdToken()
              .then((idToken) =>
                fetch('/api/badge/ensure', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                  },
                  body: JSON.stringify({
                    name: pendingProfile?.name || user.displayName || undefined,
                    org: pendingProfile?.org || undefined,
                  }),
                })
              )
              .then((res) => {
                if (!res.ok) throw new Error(`badge_init_failed_${res.status}`);
              })
              .catch((err) => {
                badgeEnsuringRef.current = null;
                console.error('Badge init error:', err);
              });
          },
          (err) => handleFirestoreError(err, OperationType.GET, `badges/${user.uid}`)
        )
      );

      // Admin-only full real-time collection listeners (attendees read shared catalog from RAM cache)
      if (userIsAdmin) {
        unsubs.push(
          onSnapshot(
            collection(db, 'sessions'),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<SessionItem, 'id'>) }))
                .sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
              setSessions(list);
              setLoading(false);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'sessions')
          )
        );

        unsubs.push(
          onSnapshot(
            collection(db, 'speakers'),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<SpeakerItem, 'id'>) }))
                .sort((a, b) => a.id.localeCompare(b.id));
              setSpeakers(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'speakers')
          )
        );

        unsubs.push(
          onSnapshot(
            collection(db, 'venues'),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<VenueZoneItem, 'id'>) }))
                .sort((a, b) => a.id.localeCompare(b.id));
              setVenues(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'venues')
          )
        );

        unsubs.push(
          onSnapshot(
            collection(db, 'announcements'),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementItem, 'id'>) }))
                .sort((a, b) => tsToMillis(b.createdAt) - tsToMillis(a.createdAt));

              if (!annInitializedRef.current) {
                list.forEach((a) => knownAnnIdsRef.current.add(annVersionKey(a)));
                annInitializedRef.current = true;
              } else {
                const newlyAdded = list.filter((a) => !knownAnnIdsRef.current.has(annVersionKey(a)));
                list.forEach((a) => knownAnnIdsRef.current.add(annVersionKey(a)));
                if (newlyAdded.length > 0 && notifEnabledRef.current) {
                  const newest = newlyAdded[0];
                  setLiveAlertBanner(newest);
                  playAlertChime();
                  if ('Notification' in window && Notification.permission === 'granted') {
                    const isNotifTr = langRef.current === 'tr';
                    const title = isNotifTr ? newest.titleTr : newest.titleEn;
                    const body = isNotifTr ? newest.bodyTr : newest.bodyEn;
                    void getReadyServiceWorker(3000)
                      .then((reg) => {
                        if (reg) {
                          return reg.showNotification(title, {
                            body,
                            icon: '/icons/notif-icon-192.png',
                            badge: '/icons/notif-badge-96.png',
                            tag: annVersionKey(newest),
                          });
                        }
                        new Notification(title, { body, icon: '/icons/notif-icon-192.png', tag: annVersionKey(newest) });
                        return undefined;
                      })
                      .catch(() => {});
                  }
                }
              }
              setAnnouncements(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'announcements')
          )
        );

        unsubs.push(
          onSnapshot(
            collection(db, 'badges'),
            (snap) => {
              setAllBadges(snap.docs.map((d) => d.data() as AttendeeBadge));
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'badges')
          )
        );
        unsubs.push(
          onSnapshot(
            collection(db, 'checkins'),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<CheckInLog, 'id'>) }))
                .sort((a, b) => checkinTsMillis(b) - checkinTsMillis(a));
              setCheckIns(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'checkins')
          )
        );
        unsubs.push(
          onSnapshot(
            collection(db, 'questions'),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<QaQuestion, 'id'>) }))
                .sort((a, b) => tsToMillis(b.createdAt) - tsToMillis(a.createdAt));
              setQuestions(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'questions')
          )
        );
      }
    });

    return () => {
      authGen++;
      clearListeners();
      unsubAuth();
    };
  }, []);

  // Tab-scoped check-in listener for non-admin attendees (active on QR Badge & Certificate tabs)
  const needsOwnCheckins = Boolean(
    authUser && !isAdmin && (activeTab === 'qr' || activeTab === 'certificate')
  );
  useEffect(() => {
    if (!authUser || !needsOwnCheckins) return;
    const unsub = onSnapshot(
      query(collection(db, 'checkins'), where('attendeeUid', '==', authUser.uid)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<CheckInLog, 'id'>) }))
          .sort((a, b) => checkinTsMillis(b) - checkinTsMillis(a));
        setCheckIns(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'checkins')
    );
    return () => unsub();
  }, [authUser, needsOwnCheckins]);

  useEffect(() => {
    if (!authUser || activeTab !== 'qr') return;
    let active = true;
    authUser
      .getIdToken()
      .then((token) =>
        fetch('/api/badge/meal-status', { headers: { Authorization: `Bearer ${token}` } })
      )
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { todayCount?: number; maxMealsPerDay?: number; remaining?: number } | null) => {
        if (!active || !d) return;
        setMealStatus({
          todayCount: Number(d.todayCount || 0),
          maxMealsPerDay: Number(d.maxMealsPerDay || 1),
          remaining: Number(d.remaining ?? Math.max(0, Number(d.maxMealsPerDay || 1) - Number(d.todayCount || 0))),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authUser, activeTab, checkIns.length]);

  // Tab- & session-scoped Live Q&A listeners for non-admin attendees (no global questions download)
  useEffect(() => {
    if (!authUser || isAdmin || activeTab !== 'qa' || !qaSession) return;
    setApprovedQuestionsMap({});
    setOwnQuestionsMap({});
    const unsubApproved = onSnapshot(
      query(
        collection(db, 'questions'),
        where('sessionId', '==', qaSession),
        where('approved', '==', true)
      ),
      (snap) => {
        const map: Record<string, QaQuestion> = {};
        snap.docs.forEach((d) => {
          map[d.id] = { id: d.id, ...(d.data() as Omit<QaQuestion, 'id'>) };
        });
        setApprovedQuestionsMap(map);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'questions')
    );
    const unsubOwn = onSnapshot(
      query(
        collection(db, 'questions'),
        where('sessionId', '==', qaSession),
        where('authorId', '==', authUser.uid)
      ),
      (snap) => {
        const map: Record<string, QaQuestion> = {};
        snap.docs.forEach((d) => {
          map[d.id] = { id: d.id, ...(d.data() as Omit<QaQuestion, 'id'>) };
        });
        setOwnQuestionsMap(map);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'questions')
    );
    return () => {
      unsubApproved();
      unsubOwn();
    };
  }, [authUser, isAdmin, activeTab, qaSession]);

  // Merge approved + own questions for non-admin attendees
  const visibleQuestions = useMemo(() => {
    if (!authUser || isAdmin) return questions;
    return Object.values({ ...approvedQuestionsMap, ...ownQuestionsMap });
  }, [authUser, isAdmin, questions, approvedQuestionsMap, ownQuestionsMap]);

  // Render real QR code onto canvas when Lunch QR Pass is visible
  useEffect(() => {
    if (activeTab !== 'qr' || qrSubTab !== 'badge' || cardSubTab !== 'lunch' || !badge || !qrCanvasRef.current) return;
    const payload = JSON.stringify({
      event: 'KohaCon27',
      regId: badge.regId,
    });
    QRCode.toCanvas(qrCanvasRef.current, payload, {
      width: 210,
      margin: 1,
      color: { dark: '#000000', light: '#FFFFFF' },
    }).catch((err) => console.error('QR render error:', err));
  }, [activeTab, qrSubTab, cardSubTab, badge]);

  // Render edge-to-edge fullscreen Lunch QR + Wake Lock
  useEffect(() => {
    if (!lunchQrFullOpen || !badge) return;
    if (lunchQrFullCanvasRef.current) {
      const c = lunchQrFullCanvasRef.current;
      const payload = JSON.stringify({
        event: 'KohaCon27',
        regId: badge.regId,
      });
      QRCode.toCanvas(c, payload, {
        width: 720,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#000000', light: '#FFFFFF' },
      })
        .then(() => {
          c.style.width = '100%';
          c.style.height = '100%';
        })
        .catch(() => {});
    }
    let wakeLock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    nav.wakeLock
      ?.request('screen')
      .then((wl) => {
        wakeLock = wl;
      })
      .catch(() => {});
    return () => {
      wakeLock?.release().catch(() => {});
    };
  }, [lunchQrFullOpen, badge]);

  const unreadCount = useMemo(
    () => announcements.filter((a) => !lastSeenAnnIds.includes(annVersionKey(a))).length,
    [announcements, lastSeenAnnIds]
  );

  const completeAuthModal = (user: User | null) => {
    setAuthModalOpen(false);
    setAuthError('');
    setAuthBusy(false);
    const resolve = authResolverRef.current;
    authResolverRef.current = null;
    if (resolve) resolve(user);
  };

  const ensureSignedIn = (initialTab?: AuthModalTab): Promise<User | null> => {
    if (auth.currentUser) return Promise.resolve(auth.currentUser);
    if (authResolverRef.current) {
      authResolverRef.current(null);
      authResolverRef.current = null;
    }
    if (initialTab) setAuthModalTab(initialTab);
    setAuthError('');
    setAuthModalOpen(true);
    return new Promise<User | null>((resolve) => {
      authResolverRef.current = resolve;
    });
  };

  const handleDirectGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      const res = await signInWithGoogle();
      if (res.needsExternalBrowser) {
        setShowAuthFallback(true);
        const msg = t(lang, 'authFallbackHint');
        setAuthError(msg);
        pushToast(msg, 'warning');
        return;
      }
      if (res.user) {
        setShowAuthFallback(false);
        setAuthUser(res.user);
        completeAuthModal(res.user);
        return;
      }
      if (res.errorCode) {
        setAuthError(formatAuthError(res.errorCode, lang));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authEmail.trim() || !authPassword) return;
    if (authModalTab === 'email-register' && !authName.trim()) {
      setAuthError(lang === 'tr' ? 'Lütfen adınızı ve soyadınızı girin.' : 'Please enter your full name.');
      return;
    }
    setAuthBusy(true);
    try {
      const res =
        authModalTab === 'email-register'
          ? await registerWithEmail({
              name: authName,
              org: authOrg,
              email: authEmail,
              password: authPassword,
            })
          : await signInWithEmail(authEmail, authPassword);
      if (res.user) {
        setShowAuthFallback(false);
        setAuthUser(res.user);
        setAuthPassword('');
        completeAuthModal(res.user);
        if (authModalTab === 'email-register') {
          pushToast(
            lang === 'tr'
              ? 'Hesabınız oluşturuldu ve giriş yapıldı!'
              : 'Account created and signed in!',
            'success'
          );
        }
        return;
      }
      setAuthError(formatAuthError(res.errorCode, lang));
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError('');
    const target = authEmail.trim();
    if (!target) {
      setAuthError(
        lang === 'tr'
          ? 'Şifre sıfırlama bağlantısı için önce e-posta adresinizi yazın.'
          : 'Enter your email address first to receive a reset link.'
      );
      return;
    }
    setAuthBusy(true);
    try {
      const res = await resetPasswordForEmail(target);
      if (res.ok) {
        pushToast(
          lang === 'tr'
            ? 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.'
            : 'Password reset link sent to your email.',
          'success'
        );
      } else {
        setAuthError(formatAuthError(res.errorCode, lang));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGuestAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authName.trim()) {
      setAuthError(lang === 'tr' ? 'Lütfen adınızı ve soyadınızı girin.' : 'Please enter your full name.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await signInAsGuest({ name: authName, org: authOrg });
      if (res.user) {
        setShowAuthFallback(false);
        setAuthUser(res.user);
        completeAuthModal(res.user);
        pushToast(
          lang === 'tr'
            ? 'Misafir olarak giriş yapıldı!'
            : 'Signed in as guest!',
          'success'
        );
        return;
      }
      setAuthError(formatAuthError(res.errorCode, lang));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSelectLanguage = (next: Lang) => {
    if (!isSupportedLang(next)) return;
    setLang(next);
    try {
      localStorage.setItem('kc27_lang', next);
    } catch {
      // ignore storage errors
    }
    const meta = SUPPORTED_LANGS.find((l) => l.code === next);
    pushToast(`${meta?.flag ?? ''} ${meta?.label ?? next.toUpperCase()}`);
  };

  const handleToggleFavorite = async (sessionId: string) => {
    const user = await ensureSignedIn();
    if (!user) return;
    const favRef = doc(db, 'favorites', `${user.uid}_${sessionId}`);
    const exists = favoriteIds.includes(sessionId);
    try {
      if (exists) {
        await deleteDoc(favRef);
        pushToast(
          lang === 'tr' ? 'Programımdan çıkarıldı.' : 'Removed from My Schedule.',
          'info'
        );
      } else {
        await setDoc(favRef, {
          ownerId: user.uid,
          sessionId,
          createdAt: serverTimestamp(),
        });
        pushToast(lang === 'tr' ? 'Programıma eklendi.' : 'Added to My Schedule.', 'success');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `favorites/${user.uid}_${sessionId}`);
    }
  };

  const handleToggleLiveSession = async (session: SessionItem) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'sessions', session.id), { isLive: !session.isLive });
      await invalidatePublicCache();
      pushToast(
        !session.isLive
          ? lang === 'tr'
            ? 'Oturum CANLI olarak işaretlendi.'
            : 'Session marked as LIVE.'
          : lang === 'tr'
          ? 'Canlı etiketi kaldırıldı.'
          : 'Live badge removed.',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `sessions/${session.id}`);
    }
  };

  const handleSaveBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = await ensureSignedIn();
    if (!user || !badge) return;
    const cleanName = badgeDraftName.trim().slice(0, 120);
    const cleanOrg = badgeDraftOrg.trim().slice(0, 160);
    const cleanCountry = badgeDraftCountry.trim().slice(0, 80);
    if (!cleanName || !cleanOrg || !cleanCountry) return;

    const allowedCat: BadgeCategory =
      badgeDraftCategory === 'Organizer' && !isAdmin
        ? badge.badgeCategory === 'Organizer'
          ? 'Organizer'
          : 'Attendee'
        : badgeDraftCategory;

    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/badge/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: cleanName,
          org: cleanOrg,
          badgeCategory: allowedCat,
          country: cleanCountry,
        }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'badge_update_failed');
      }
      setBadge((prev) =>
        prev
          ? { ...prev, name: cleanName, org: cleanOrg, badgeCategory: allowedCat, country: cleanCountry }
          : prev
      );
      pushToast(
        lang === 'tr' ? 'Yaka kartı ve QR kod güncellendi.' : 'Badge & QR code updated.',
        'success'
      );
    } catch {
      pushToast(
        lang === 'tr' ? 'Yaka kartı güncellenemedi.' : 'Could not update badge.',
        'warning'
      );
    }
  };

  const recordCheckIn = async (
    targetBadge: AttendeeBadge | null,
    fallbackRegId: string,
    mode: CheckinType
  ) => {
    if (!isAdmin || !auth.currentUser) return;
    const regId = (targetBadge?.regId || fallbackRegId)
      .trim()
      .toUpperCase();
    if (!/^KC27-IST-[A-Z0-9]{4,10}$/.test(regId)) {
      pushToast(
        lang === 'tr'
          ? 'Geçerli bir kayıt kodu girin (ör. KC27-IST-XXXXXXXXXX).'
          : 'Enter a valid Reg ID (e.g. KC27-IST-XXXXXXXXXX).',
        'warning'
      );
      return;
    }

    if (mode === 'check-in') {
      try {
        const token = await auth.currentUser.getIdToken();
        const res = await fetch('/api/admin/meal-checkin', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ regId }),
        });
        const d = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          attendeeName?: string;
          todayCount?: number;
          maxMealsPerDay?: number;
          remaining?: number;
          error?: string;
        };
        if (res.status === 409) {
          pushToast(
            lang === 'tr'
              ? `Günlük yemek hakkı doldu! (${d.todayCount ?? 1}/${d.maxMealsPerDay ?? 1})`
              : `Daily lunch limit reached! (${d.todayCount ?? 1}/${d.maxMealsPerDay ?? 1})`,
            'warning'
          );
          return;
        }
        if (!res.ok) {
          pushToast(
            d.error ||
              (lang === 'tr' ? 'Yemek check-in kaydedilemedi.' : 'Could not record meal check-in.'),
            'warning'
          );
          return;
        }
        pushToast(
          lang === 'tr'
            ? `Öğle yemeği onaylandı: ${d.attendeeName || regId} (${d.todayCount}/${d.maxMealsPerDay})`
            : `Lunch check-in approved: ${d.attendeeName || regId} (${d.todayCount}/${d.maxMealsPerDay})`,
          'success'
        );
        return;
      } catch {
        pushToast(
          lang === 'tr' ? 'Sunucuya ulaşılamadı.' : 'Could not reach server.',
          'warning'
        );
        return;
      }
    }

    const duplicate = checkIns.find(
      (c) => c.regId === regId && c.checkinType === mode
    );
    if (duplicate) {
      pushToast(
        lang === 'tr'
          ? `Uyarı: ${regId} için bu kayıt zaten mevcut!`
          : `Warning: ${regId} is already logged as ${mode}!`,
        'warning'
      );
      return;
    }

    const docId = `${regId}_${mode}`;
    try {
      await setDoc(doc(db, 'checkins', docId), {
        attendeeUid: targetBadge?.uid || 'manual_entry',
        regId,
        attendeeName: (targetBadge?.name || regId).slice(0, 120),
        attendeeOrg: (targetBadge?.org || 'KohaCon27 Guest').slice(0, 160),
        checkinType: mode,
        scannedByUid: auth.currentUser.uid,
        timeLabel: nowTimeLabel(),
        createdAt: serverTimestamp(),
      });
      setManualRegId('');
      pushToast(
        mode === 'kit'
          ? `Hackfest kit: ${targetBadge?.name || regId}`
          : `Check-in OK: ${targetBadge?.name || regId}`,
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `checkins/${docId}`);
    }
  };

  const handleQrDecoded = (rawText: string) => {
    try {
      const parsed: unknown = JSON.parse(rawText);
      const hasUid =
        typeof parsed === 'object' &&
        parsed !== null &&
        'uid' in parsed &&
        (parsed as { uid?: unknown }).uid !== undefined;
      if (
        typeof parsed !== 'object' ||
        parsed === null ||
        !('event' in parsed) ||
        !('regId' in parsed) ||
        (parsed as { event?: unknown }).event !== 'KohaCon27' ||
        typeof (parsed as { regId?: unknown }).regId !== 'string' ||
        (hasUid && typeof (parsed as { uid?: unknown }).uid !== 'string')
      ) {
        pushToast(
          lang === 'tr' ? 'Geçersiz QR kart verisi.' : 'Invalid QR badge payload.',
          'warning'
        );
        return;
      }
      const qrRegId = (parsed as { regId: string }).regId.trim().toUpperCase();
      const qrUid = hasUid ? (parsed as { uid: string }).uid.trim() : null;
      if (!qrRegId || (hasUid && !qrUid)) {
        pushToast(
          lang === 'tr' ? 'Geçersiz QR kart verisi.' : 'Invalid QR badge payload.',
          'warning'
        );
        return;
      }
      const matched =
        allBadges.find(
          (b) => b.regId.toUpperCase() === qrRegId && (qrUid === null || b.uid === qrUid)
        ) || null;
      if (!matched) {
        pushToast(
          lang === 'tr' ? 'Katılımcı kaydı doğrulanamadı.' : 'Attendee badge could not be verified.',
          'warning'
        );
        return;
      }
      void recordCheckIn(matched, matched.regId, 'check-in');
    } catch {
      pushToast(
        lang === 'tr' ? 'Geçerli bir KohaCon27 QR kodu okutun.' : 'Scan a valid KohaCon27 QR badge.',
        'warning'
      );
    }
  };

  const handleSubmitQa = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = qaText.trim().slice(0, 1000);
    if (!text) return;
    const user = await ensureSignedIn();
    if (!user) return;

    const authorName = qaAnon
      ? lang === 'tr'
        ? 'Anonim'
        : 'Anonymous'
      : (badge?.name || user.displayName || 'Attendee').slice(0, 120);

    try {
      await addDoc(collection(db, 'questions'), {
        sessionId: qaSession,
        authorId: user.uid,
        authorName,
        text,
        votes: 0,
        voterIds: [],
        approved: isAdmin,
        answered: false,
        pinned: false,
        createdAt: serverTimestamp(),
      });
      setQaText('');
      pushToast(
        isAdmin
          ? lang === 'tr'
            ? 'Sorunuz yayınlandı.'
            : 'Question published.'
          : lang === 'tr'
          ? 'Sorunuz moderatör onayına gönderildi.'
          : 'Question sent for moderator approval.',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'questions');
    }
  };

  const handleUpvoteQa = async (qItem: QaQuestion) => {
    const user = await ensureSignedIn();
    if (!user) return;
    if (qItem.authorId === user.uid) {
      pushToast(t(lang, 'ownQuestionHint'), 'info');
      return;
    }
    if (!qItem.approved) {
      pushToast(t(lang, 'pendingApproval'), 'warning');
      return;
    }
    const qRef = doc(db, 'questions', qItem.id);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(qRef);
        if (!snap.exists()) return;
        const data = snap.data() as QaQuestion;
        if (!data.approved || data.authorId === user.uid) return;
        const currentVoters = Array.isArray(data.voterIds) ? data.voterIds : [];
        const alreadyVoted = currentVoters.includes(user.uid);
        const nextVoters = alreadyVoted
          ? currentVoters.filter((uid) => uid !== user.uid)
          : [...currentVoters, user.uid];
        tx.update(qRef, {
          voterIds: nextVoters,
          votes: nextVoters.length,
        });
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `questions/${qItem.id}`);
    }
  };

  const handleModAction = async (
    qItem: QaQuestion,
    action: 'approve' | 'pin' | 'answer' | 'delete'
  ) => {
    if (!isAdmin) return;
    const ref = doc(db, 'questions', qItem.id);
    try {
      if (action === 'delete') {
        await deleteDoc(ref);
        await invalidatePublicCache();
        return;
      }
      if (action === 'approve') await updateDoc(ref, { approved: !qItem.approved });
      if (action === 'pin') await updateDoc(ref, { pinned: !qItem.pinned });
      if (action === 'answer') await updateDoc(ref, { answered: !qItem.answered });
      await invalidatePublicCache();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `questions/${qItem.id}`);
    }
  };

  const handleOpenAnnouncements = () => {
    const allIds = announcements.map(annVersionKey);
    setLastSeenAnnIds(allIds);
    try {
      localStorage.setItem('kc27_seen_ann_v2', JSON.stringify(allIds));
    } catch {
      // ignore storage errors
    }
    setAnnModalOpen(true);
  };
  openAnnRef.current = handleOpenAnnouncements;

  const showImmediateWelcomeNotification = (targetLang: Lang) => {
    const titleTr = 'KohaCon27 İstanbul Bildirimleri Aktif';
    const titleEn = 'KohaCon27 İstanbul Alerts Active';
    const bodyTr = 'Önemli bilgi ve güncellemeler size bildirim olarak gelecektir.';
    const bodyEn = 'Important information and updates will be sent to you as notifications.';
    setLiveAlertBanner({
      id: `welcome-${Date.now()}`,
      authorId: 'system',
      titleTr,
      titleEn,
      bodyTr,
      bodyEn,
      timeLabel: nowTimeLabel(),
      createdAt: Date.now(),
    });
    playAlertChime();
    if ('Notification' in window && Notification.permission === 'granted') {
      const title = targetLang === 'tr' ? titleTr : titleEn;
      const body = targetLang === 'tr' ? bodyTr : bodyEn;
      void getReadyServiceWorker(3000)
        .then((reg) => {
          if (reg) {
            return reg.showNotification(title, {
              body,
              icon: '/icons/notif-icon-192.png',
              badge: '/icons/notif-badge-96.png',
              tag: 'kohacon27-welcome',
            });
          }
          new Notification(title, { body, icon: '/icons/notif-icon-192.png', tag: 'kohacon27-welcome' });
          return undefined;
        })
        .catch(() => {});
    }
  };

  const syncPushEnrollment = async (
    user: User,
    options: { requestBrowserPerm: boolean; forceSync?: boolean }
  ): Promise<'webpush' | 'inapp'> => {
    if (
      options.requestBrowserPerm &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      await Notification.requestPermission().catch(() => {});
      setNotifPerm(readNotifPerm());
    }

    const syncKey = `kc27_push_sync_${user.uid}`;
    const readCachedSync = (): { mode: 'webpush' | 'inapp'; endpoint: string; lang: string; ts: number } | null => {
      try {
        const raw = localStorage.getItem(syncKey);
        return raw ? (JSON.parse(raw) as { mode: 'webpush' | 'inapp'; endpoint: string; lang: string; ts: number }) : null;
      } catch {
        return null;
      }
    };
    const writeCachedSync = (mode: 'webpush' | 'inapp', endpoint: string) => {
      try {
        localStorage.setItem(syncKey, JSON.stringify({ mode, endpoint, lang, ts: Date.now() }));
      } catch {
        // ignore storage errors
      }
    };

    const cached = !options.forceSync ? readCachedSync() : null;
    const cacheFresh = Boolean(cached && Date.now() - cached.ts < 12 * 60 * 60 * 1000);
    const canWebPush =
      'Notification' in window &&
      Notification.permission === 'granted' &&
      'serviceWorker' in navigator &&
      'PushManager' in window;

    let enrolledWebPush = false;

    if (canWebPush) {
      try {
        const reg = await getReadyServiceWorker(5000);
        if (reg) {
          let sub = await reg.pushManager.getSubscription();
          if (
            cacheFresh &&
            cached?.mode === 'webpush' &&
            cached.lang === lang &&
            sub &&
            cached.endpoint === sub.endpoint
          ) {
            setPushSubscribed(true);
            setNotifEnabled(true);
            return 'webpush';
          }

          const keyRes = await fetch('/api/push/vapid-public-key');
          if (keyRes.ok) {
            const { publicKey } = (await keyRes.json()) as { publicKey: string };
            const appServerKey = urlBase64ToUint8Array(publicKey);
            if (!sub) {
              try {
                sub = await reg.pushManager.subscribe({
                  userVisibleOnly: true,
                  applicationServerKey: appServerKey,
                });
              } catch {
                // Retry once after clearing any stale subscription key
                const stale = await reg.pushManager.getSubscription();
                if (stale) await stale.unsubscribe().catch(() => {});
                sub = await reg.pushManager.subscribe({
                  userVisibleOnly: true,
                  applicationServerKey: appServerKey,
                });
              }
            }
            const idToken = await user.getIdToken();
            const subRes = await fetch('/api/push/subscribe', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                mode: 'webpush',
                subscription: sub.toJSON(),
                lang,
              }),
            });
            if (subRes.ok) {
              enrolledWebPush = true;
              writeCachedSync('webpush', sub.endpoint);
            }
          }
        }
      } catch (err) {
        console.warn('Web push registration fell back to in-app alerts:', err);
      }
    }

    if (enrolledWebPush) {
      setPushSubscribed(true);
      setNotifEnabled(true);
      return 'webpush';
    }

    if (cacheFresh && cached?.mode === 'inapp' && cached.lang === lang) {
      setPushSubscribed(false);
      setNotifEnabled(true);
      return 'inapp';
    }

    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          mode: 'inapp',
          lang,
        }),
      });
      if (res.ok) {
        writeCachedSync('inapp', '');
      }
    } catch {
      // Keep in-app live alerts active even during transient network drops
    }
    setPushSubscribed(false);
    setNotifEnabled(true);
    return 'inapp';
  };

  useEffect(() => {
    let active = true;
    if (!authUser) {
      setPushSubscribed(false);
      return;
    }
    let optedOut = localStorage.getItem(`kc27_notif_optout_${authUser.uid}`) === '1';
    const standaloneNow = detectStandalone();
    if (standaloneNow && optedOut && localStorage.getItem(`kc27_standalone_init_${authUser.uid}`) !== '1') {
      try {
        localStorage.removeItem(`kc27_notif_optout_${authUser.uid}`);
        localStorage.setItem(`kc27_standalone_init_${authUser.uid}`, '1');
      } catch {
        // ignore storage errors
      }
      optedOut = false;
    }
    if (optedOut) {
      setPushSubscribed(false);
      setNotifEnabled(false);
      return;
    }
    void syncPushEnrollment(authUser, { requestBrowserPerm: standaloneNow }).then((mode) => {
      if (active) {
        setPushSubscribed(mode === 'webpush');
        setNotifPerm(readNotifPerm());
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser]);

  const handleConfirmWelcomeNotifications = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission().catch(() => {});
      setNotifPerm(readNotifPerm());
    }
    if (!authUser) {
      setNotifWelcomeModalOpen(false);
      return;
    }
    setPushBusy(true);
    try {
      localStorage.removeItem(`kc27_notif_optout_${authUser.uid}`);
      localStorage.setItem(`kc27_notif_welcome_${authUser.uid}`, '1');
      notifEnabledRef.current = true;
      setNotifEnabled(true);
      const mode = await syncPushEnrollment(authUser, {
        requestBrowserPerm: false,
        forceSync: true,
      });
      showImmediateWelcomeNotification(lang);
      setNotifWelcomeModalOpen(false);
      if (mode === 'webpush') {
        pushToast(t(lang, 'pushEnabledToast'), 'success');
      } else if ('Notification' in window && Notification.permission === 'denied') {
        pushToast(
          lang === 'tr'
            ? 'Canlı uygulama içi bildirimler aktif. Cihaz bildirimleri için tarayıcı ayarlarından izin verebilirsiniz.'
            : 'In-app live alerts are active. Allow notifications in browser settings for background alerts.',
          'info'
        );
      } else {
        pushToast(t(lang, 'notifWelcomeNotice'), 'success');
      }
    } finally {
      setPushBusy(false);
    }
  };

  const handleMuteNotifications = async () => {
    if (!authUser) return;
    setPushBusy(true);
    try {
      localStorage.setItem(`kc27_notif_optout_${authUser.uid}`, '1');
      localStorage.setItem(`kc27_notif_welcome_${authUser.uid}`, '1');
      localStorage.removeItem(`kc27_push_sync_${authUser.uid}`);
      notifEnabledRef.current = false;
      setNotifEnabled(false);
      setPushSubscribed(false);
      let endpoint = '';
      if ('serviceWorker' in navigator && 'PushManager' in window) {
        const reg = await getReadyServiceWorker(3000);
        const existing = await reg?.pushManager.getSubscription();
        if (existing) {
          endpoint = existing.endpoint;
          await existing.unsubscribe().catch(() => {});
        }
      }
      const idToken = await authUser.getIdToken();
      await fetch('/api/push/unsubscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ endpoint, allForUser: true }),
      }).catch(() => {});
      setNotifWelcomeModalOpen(false);
      pushToast(t(lang, 'pushDisabledToast'), 'info');
    } finally {
      setPushBusy(false);
    }
  };

  const handleProfileNotifClick = async () => {
    if (!authUser) {
      void ensureSignedIn();
      return;
    }
    if (!notifEnabled) {
      if ('Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission().catch(() => {});
      setNotifPerm(readNotifPerm());
      }
      setPushBusy(true);
      try {
        localStorage.removeItem(`kc27_notif_optout_${authUser.uid}`);
        notifEnabledRef.current = true;
        setNotifEnabled(true);
        const mode = await syncPushEnrollment(authUser, {
          requestBrowserPerm: false,
          forceSync: true,
        });
        showImmediateWelcomeNotification(lang);
        pushToast(
          mode === 'webpush' ? t(lang, 'pushEnabledToast') : t(lang, 'notifWelcomeNotice'),
          'success'
        );
      } finally {
        setPushBusy(false);
      }
      return;
    }
    setNotifWelcomeModalOpen(true);
  };

  const resendAdminNotification = async (a: AnnouncementItem) => {
    if (!isAdmin || !auth.currentUser || resendingAnnId) return;
    const isTr = lang === 'tr';
    const title = isTr ? a.titleTr : a.titleEn;
    const ok = window.confirm(
      isTr
        ? `"${title}" duyurusu tüm katılımcılara tekrar bildirim olarak gönderilsin mi?`
        : `Resend "${title}" as a notification to all attendees?`
    );
    if (!ok) return;
    setResendingAnnId(a.id);
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch('/api/admin/resend-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ announcementId: a.id, timeLabel: nowTimeLabel() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        sentCount?: number;
        activeSubscribers?: number;
        error?: string;
      };
      if (!res.ok) {
        pushToast(
          isTr ? 'Bildirim tekrar gönderilemedi.' : 'Could not resend notification.',
          'warning'
        );
        return;
      }
      pushToast(
        isTr
          ? `Bildirim tekrar gönderildi · ${data.activeSubscribers ?? 0} abone, ${data.sentCount ?? 0} cihaz`
          : `Notification resent · ${data.activeSubscribers ?? 0} subscribers, ${data.sentCount ?? 0} devices`,
        'success'
      );
    } catch {
      pushToast(
        isTr ? 'Bildirim tekrar gönderilemedi.' : 'Could not resend notification.',
        'warning'
      );
    } finally {
      setResendingAnnId(null);
    }
  };

  const handleRateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailSession || rateBusy) return;
    const user = await ensureSignedIn();
    if (!user) return;
    setRateBusy(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/sessions/rate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId: detailSession.id,
          score: rateScore,
          comment: rateComment.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        summary?: SessionRatingSummary;
      };
      if (!res.ok) {
        pushToast(
          lang === 'tr' ? 'Değerlendirme kaydedilemedi.' : 'Could not save rating.',
          'warning'
        );
        return;
      }
      if (data.summary) {
        setSessionRatings((prev) => ({ ...prev, [detailSession.id]: data.summary! }));
      }
      setRateComment('');
      pushToast(
        lang === 'tr' ? 'Değerlendirmeniz kaydedildi, teşekkürler!' : 'Thanks for your feedback!',
        'success'
      );
    } finally {
      setRateBusy(false);
    }
  };

  const sendAdminNotification = async (payload: {
    titleTr: string;
    titleEn?: string;
    bodyTr: string;
    bodyEn?: string;
    targetTab?: string;
    targetSessionId?: string;
  }) => {
    if (!isAdmin || !auth.currentUser) return false;
    const token = await auth.currentUser.getIdToken();
    const res = await fetch('/api/admin/send-notification', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        titleTr: payload.titleTr.trim().slice(0, 200),
        titleEn: (payload.titleEn || payload.titleTr).trim().slice(0, 200),
        bodyTr: payload.bodyTr.trim().slice(0, 2000),
        bodyEn: (payload.bodyEn || payload.bodyTr).trim().slice(0, 2000),
        timeLabel: nowTimeLabel(),
        targetTab: payload.targetTab || '',
        targetSessionId: payload.targetSessionId || '',
      }),
    });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || `send_notification_failed_${res.status}`);
    }
    const result = (await res.json()) as {
      sentCount?: number;
      totalSubscribers?: number;
      activeSubscribers?: number;
    };
    pushToast(
      lang === 'tr'
        ? `Bildirim yayınlandı! (${result.activeSubscribers ?? result.totalSubscribers ?? 0} aktif katılımcı, ${result.sentCount ?? 0} arka plan cihaz bildirimi)`
        : `Notification published! (${result.activeSubscribers ?? result.totalSubscribers ?? 0} active attendees, ${result.sentCount ?? 0} background push devices)`,
      'success'
    );
    return true;
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !auth.currentUser) return;
    const title = newAnnTitle.trim().slice(0, 200);
    const body = newAnnBody.trim().slice(0, 2000);
    if (!title || !body) return;
    try {
      await sendAdminNotification({ titleTr: title, bodyTr: body });
      setNewAnnTitle('');
      setNewAnnBody('');
      setAdminAnnOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      pushToast(
        lang === 'tr'
          ? `Bildirim gönderilemedi${msg ? `: ${msg}` : '.'}`
          : `Failed to send notification${msg ? `: ${msg}` : '.'}`,
        'warning'
      );
    }
  };

  const handleSendNotifModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !auth.currentUser) return;
    const titleTr = sendNotifTitleTr.trim();
    const bodyTr = sendNotifBodyTr.trim();
    if (!titleTr || !bodyTr) return;
    setSendNotifBusy(true);
    try {
      await sendAdminNotification({
        titleTr,
        titleEn: sendNotifTitleEn.trim() || titleTr,
        bodyTr,
        bodyEn: sendNotifBodyEn.trim() || bodyTr,
        targetTab: sendNotifTargetTab,
        targetSessionId: sendNotifTargetSessionId,
      });
      setSendNotifTitleTr('');
      setSendNotifTitleEn('');
      setSendNotifBodyTr('');
      setSendNotifBodyEn('');
      setSendNotifTargetTab('');
      setSendNotifTargetSessionId('');
      setSendNotifModalOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      pushToast(
        lang === 'tr'
          ? `Bildirim gönderilemedi${msg ? `: ${msg}` : '.'}`
          : `Failed to send notification${msg ? `: ${msg}` : '.'}`,
        'warning'
      );
    } finally {
      setSendNotifBusy(false);
    }
  };

  const invalidatePublicCache = async () => {
    if (!auth.currentUser) return;
    try {
      const token = await auth.currentUser.getIdToken();
      await fetch('/api/admin/invalidate-cache', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Cache expires automatically
    }
  };

  const openNewSessionModal = () => {
    setEditingSessionId(null);
    setSesId('');
    setSesDay(scheduleDay);
    setSesTime('10:00 – 11:00');
    setSesHall(scheduleHall === 'ALL' ? 'F1 Main Auditorium' : scheduleHall);
    setSesLive(false);
    setSesSpeakerIds([]);
    setSesTitleTr('');
    setSesTitleEn('');
    setSesDescTr('');
    setSesDescEn('');
    setSessionModalOpen(true);
  };

  const openEditSessionModal = (s: SessionItem) => {
    setEditingSessionId(s.id);
    setSesId(s.id);
    setSesDay(s.day);
    setSesTime(s.time);
    setSesHall(s.hall);
    setSesLive(s.isLive);
    setSesSpeakerIds(s.speakerIds || []);
    setSesTitleTr(s.titleTr);
    setSesTitleEn(s.titleEn);
    setSesDescTr(s.descTr);
    setSesDescEn(s.descEn);
    setSessionModalOpen(true);
  };

  const handleSaveSessionModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const cleanTitleTr = sesTitleTr.trim().slice(0, 240);
    if (!cleanTitleTr) return;
    const cleanTitleEn = (sesTitleEn.trim() || cleanTitleTr).slice(0, 240);
    const cleanDescTr = sesDescTr.trim().slice(0, 2000);
    const cleanDescEn = (sesDescEn.trim() || cleanDescTr).slice(0, 2000);
    const id = editingSessionId || slugifySessionId(sesId || cleanTitleEn || cleanTitleTr);
    if (!/^[a-zA-Z0-9_-]{1,60}$/.test(id)) {
      pushToast(
        lang === 'tr' ? 'Geçersiz oturum kodu.' : 'Invalid session ID.',
        'warning'
      );
      return;
    }
    const payload = {
      id,
      day: Number(sesDay),
      time: sesTime.trim().slice(0, 40),
      hall: sesHall.trim().slice(0, 80),
      isLive: sesLive,
      speakerIds: Array.from(new Set(sesSpeakerIds)).slice(0, 10),
      titleTr: cleanTitleTr,
      titleEn: cleanTitleEn,
      descTr: cleanDescTr,
      descEn: cleanDescEn,
    };
    setSesBusy(true);
    try {
      if (editingSessionId) {
        await updateDoc(doc(db, 'sessions', id), payload);
        pushToast(
          lang === 'tr' ? 'Oturum güncellendi.' : 'Session updated.',
          'success'
        );
      } else {
        await setDoc(doc(db, 'sessions', id), payload);
        pushToast(
          lang === 'tr' ? 'Yeni oturum eklendi.' : 'New session added.',
          'success'
        );
      }
      setSessionModalOpen(false);
      await invalidatePublicCache();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `sessions/${id}`);
    } finally {
      setSesBusy(false);
    }
  };

  const handleDeleteSessionDirect = async (s: SessionItem) => {
    if (!isAdmin) return;
    if (
      !window.confirm(
        lang === 'tr'
          ? `"${s.titleTr}" oturumunu silmek istediğinize emin misiniz?`
          : `Delete session "${s.titleEn}"?`
      )
    ) {
      return;
    }
    try {
      const linkedVenues = venues.filter((v) => v.nextSessionId === s.id);
      for (const v of linkedVenues) {
        await updateDoc(doc(db, 'venues', v.id), { nextSessionId: '' });
      }
      await deleteDoc(doc(db, 'sessions', s.id));
      await invalidatePublicCache();
      pushToast(lang === 'tr' ? 'Oturum silindi.' : 'Session deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `sessions/${s.id}`);
    }
  };

  const handleTestNotification = () => {
    if (!('Notification' in window)) {
      pushToast(
        lang === 'tr'
          ? 'Bu tarayıcı masaüstü bildirimlerini desteklemiyor.'
          : 'Browser Notification API is not supported here.',
        'warning'
      );
      return;
    }
    const showLocal = (body: string) => {
      if ('serviceWorker' in navigator) {
        void navigator.serviceWorker.ready
          .then((reg) =>
            reg.showNotification('KohaCon27 İstanbul', {
              body,
              icon: '/icons/notif-icon-192.png',
              badge: '/icons/notif-badge-96.png',
              tag: 'kohacon27-test',
            })
          )
          .catch(() => {
            new Notification('KohaCon27 İstanbul', { body });
          });
      } else {
        new Notification('KohaCon27 İstanbul', { body });
      }
    };
    if (Notification.permission === 'granted') {
      showLocal(
        lang === 'tr'
          ? 'F1 Büyük Salon açılış konuşması 10 dakika içinde başlıyor!'
          : 'F1 Main Auditorium keynote starts in 10 minutes!'
      );
      pushToast(lang === 'tr' ? 'Test bildirimi gönderildi!' : 'Notification sent!', 'success');
    } else if (Notification.permission !== 'denied') {
      void Notification.requestPermission().then((p) => {
        if (p === 'granted') {
          showLocal(
            lang === 'tr'
              ? 'Rami Kütüphanesi etkinlik bildirimleri aktif.'
              : 'Notifications enabled for Rami Library updates.'
          );
          pushToast(
            lang === 'tr' ? 'Bildirim izni verildi!' : 'Notification permission granted!',
            'success'
          );
        } else {
          pushToast(lang === 'tr' ? 'Bildirim izni reddedildi.' : 'Permission declined.', 'warning');
        }
      });
    } else {
      pushToast(
        lang === 'tr'
          ? 'Bildirimler tarayıcı ayarlarından engellenmiş.'
          : 'Notifications are blocked in browser settings.',
        'warning'
      );
    }
  };

  const enableNotificationsFromBar = async () => {
    if (notifPerm === 'unsupported') {
      pushToast(
        isIosDevice()
          ? lang === 'tr'
            ? 'iPhone / iPad için önce Safari Paylaş → "Ana Ekrana Ekle" ile uygulamayı kurun, sonra bildirimleri açın.'
            : 'On iPhone / iPad, first add the app to your Home Screen via Safari Share, then enable alerts.'
          : lang === 'tr'
          ? 'Bu tarayıcı bildirimleri desteklemiyor.'
          : 'This browser does not support notifications.',
        'warning'
      );
      return;
    }
    if (Notification.permission === 'denied') {
      setNotifPerm('denied');
      pushToast(
        lang === 'tr'
          ? 'Bildirimler tarayıcıda engelli. Adres çubuğundaki kilit/ayarlar simgesinden "Bildirimler → İzin ver" seçin, sonra sayfayı yenileyin.'
          : 'Notifications are blocked. Use the lock/settings icon in the address bar → Notifications → Allow, then reload.',
        'warning'
      );
      return;
    }
    if (Notification.permission === 'default') {
      await Notification.requestPermission().catch(() => {});
      setNotifPerm(readNotifPerm());
    }
    const user = authUser || (await ensureSignedIn());
    if (!user) return;
    setPushBusy(true);
    try {
      localStorage.removeItem(`kc27_notif_optout_${user.uid}`);
      localStorage.setItem(`kc27_notif_welcome_${user.uid}`, '1');
      notifEnabledRef.current = true;
      setNotifEnabled(true);
      const mode = await syncPushEnrollment(user, { requestBrowserPerm: false, forceSync: true });
      setNotifPerm(readNotifPerm());
      if (readNotifPerm() === 'granted') showImmediateWelcomeNotification(lang);
      pushToast(
        mode === 'webpush' ? t(lang, 'pushEnabledToast') : t(lang, 'notifWelcomeNotice'),
        'success'
      );
    } finally {
      setPushBusy(false);
    }
  };

  const alertsOff = notifPerm !== 'granted' || (Boolean(authUser) && !notifEnabled);

  const cycleTheme = () => setThemePref(isDark ? 'light' : 'dark');

  const handleTriggerInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      setIsStandalone(true);
      setPwaModalOpen(false);
      notifEnabledRef.current = true;
      setNotifEnabled(true);
      if ('Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission().catch(() => {});
        setNotifPerm(readNotifPerm());
      }
      if (authUser) {
        try {
          localStorage.removeItem(`kc27_notif_optout_${authUser.uid}`);
        } catch {
          // ignore storage errors
        }
        const mode = await syncPushEnrollment(authUser, {
          requestBrowserPerm: false,
          forceSync: true,
        });
        setPushSubscribed(mode === 'webpush');
        if (readNotifPerm() === 'granted') {
          showImmediateWelcomeNotification(lang);
          pushToast(t(lang, 'pushEnabledToast'), 'success');
        }
      }
    }
  };

  const conflictingIds = useMemo(
    () => findConflictingSessionIds(sessions, favoriteIds),
    [sessions, favoriteIds]
  );

  useEffect(() => {
    if (sessions.length === 0 || favoriteIds.length === 0) return;
    const check = () => {
      if (!notifEnabledRef.current) return;
      const upcoming = getUpcomingFavoriteSessions(sessions, favoriteIds, 10);
      for (const s of upcoming) {
        const key = `kc27_rem_${s.id}`;
        try {
          if (localStorage.getItem(key) === '1') continue;
          localStorage.setItem(key, '1');
        } catch {
          // ignore
        }
        const title =
          lang === 'tr'
            ? `10 dk içinde başlıyor: ${s.titleTr}`
            : `Starts in 10 min: ${s.titleEn}`;
        const body = `${s.time} • ${s.hall}`;
        playAlertChime();
        setLiveAlertBanner({
          id: `rem-${s.id}`,
          authorId: '',
          titleTr: `10 dk içinde başlıyor: ${s.titleTr}`,
          titleEn: `Starts in 10 min: ${s.titleEn}`,
          bodyTr: `${s.time} • ${s.hall}`,
          bodyEn: `${s.time} • ${s.hall}`,
          timeLabel: s.time,
          targetTab: 'schedule',
          targetSessionId: s.id,
        });
        if ('Notification' in window && Notification.permission === 'granted') {
          if ('serviceWorker' in navigator) {
            void navigator.serviceWorker.ready.then((reg) => {
              reg.showNotification(title, {
                body,
                icon: '/icons/notif-icon-192.png',
                badge: '/icons/notif-badge-96.png',
                tag: `rem-${s.id}`,
              });
            });
          } else {
            new Notification(title, { body, icon: '/icons/notif-icon-192.png' });
          }
        }
      }
    };
    check();
    const timer = window.setInterval(check, 30_000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessions, favoriteIds, lang]);

  const filteredSessions = useMemo(
    () =>
      sessions.filter((s) => {
        const matchDay = s.day === scheduleDay;
        const matchHall = scheduleHall === 'ALL' || s.hall === scheduleHall;
        const matchFav = !onlyFavorites || favoriteIds.includes(s.id);
        return matchDay && matchHall && matchFav;
      }),
    [sessions, scheduleDay, scheduleHall, onlyFavorites, favoriteIds]
  );

  const filteredSpeakers = useMemo(() => {
    const q = speakerSearch.trim().toLowerCase();
    if (!q) return speakers;
    return speakers.filter(
      (sp) =>
        sp.name.toLowerCase().includes(q) ||
        sp.org.toLowerCase().includes(q) ||
        sp.country.toLowerCase().includes(q) ||
        sp.tags.some((tg) => tg.toLowerCase().includes(q))
    );
  }, [speakers, speakerSearch]);

  const currentVenue = useMemo(
    () => venues.find((v) => v.zoneKey === selectedZoneKey) || venues[0] || null,
    [venues, selectedZoneKey]
  );

  const filteredQuestions = useMemo(
    () =>
      visibleQuestions
        .filter((q) => q.sessionId === qaSession)
        .filter((q) =>
          qaModMode && isAdmin
            ? true
            : q.approved || (authUser && q.authorId === authUser.uid)
        )
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return qaSort === 'popular'
            ? b.votes - a.votes
            : tsToMillis(b.createdAt) - tsToMillis(a.createdAt);
        }),
    [visibleQuestions, qaSession, qaModMode, isAdmin, authUser, qaSort]
  );

  const myCheckins = useMemo(
    () =>
      authUser
        ? checkIns.filter((c) => c.attendeeUid === authUser.uid)
        : [],
    [checkIns, authUser]
  );

  const pendingQaCount = useMemo(
    () => (isAdmin ? questions.filter((q) => !q.approved).length : 0),
    [isAdmin, questions]
  );

  useEffect(() => {
    if (authReady && !isAdmin && activeTab === 'admin') {
      setActiveTab('schedule');
    }
  }, [authReady, isAdmin, activeTab]);

  const isTr = lang === 'tr';
  const ui = UI_I18N[lang] || UI_I18N.en;
  const qaExtra = QA_EXTRA_TEXT[lang] || QA_EXTRA_TEXT.en;
  const certText = CERT_PAGE_TEXT[lang] || CERT_PAGE_TEXT.en;
  const getHallName = (hallId: string) => {
    if (hallId === 'ALL') return t(lang, 'allHalls');
    const h = HALLS.find((item) => item.id === hallId);
    if (!h) return hallId;
    return isTr ? h.tr : h.en;
  };
  const inAdminView = activeTab === 'admin' && isAdmin && Boolean(authUser);

  const navItems: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'schedule', label: t(lang, 'navSchedule'), icon: <CalendarDays className="w-5 h-5" /> },
    { key: 'speakers', label: t(lang, 'navSpeakers'), icon: <Users className="w-5 h-5" /> },
    { key: 'qr', label: t(lang, 'navQr'), icon: <QrCode className="w-5 h-5" /> },
    { key: 'certificate', label: t(lang, 'navCertificate'), icon: <Award className="w-5 h-5" /> },
    { key: 'map', label: t(lang, 'navMap'), icon: <MapIcon className="w-5 h-5" /> },
    { key: 'qa', label: t(lang, 'navQa'), icon: <MessageSquarePlus className="w-5 h-5" /> },
  ];

  const shortNav = {
    schedule: { tr: 'Program', en: 'Program', fr: 'Prog.', de: 'Prog.', mi: 'Hōtaka' },
    speakers: { tr: 'Kişiler', en: 'Speakers', fr: 'Orateurs', de: 'Redner', mi: 'Kōrero' },
    qr: { tr: 'Kartım', en: 'Card', fr: 'Carte', de: 'Karte', mi: 'Kāri' },
    certificate: { tr: 'Sertifika', en: 'Cert', fr: 'Cert.', de: 'Zert.', mi: 'Tiwh.' },
    map: { tr: 'Mekân', en: 'Venue', fr: 'Lieu', de: 'Ort', mi: 'Wāhi' },
    qa: { tr: 'Soru', en: 'Q&A', fr: 'Q&R', de: 'F&A', mi: 'Pātai' },
  } as const;

  const meniscusItems: MeniscusItem[] = [
    {
      label: t(lang, 'navSchedule'),
      shortLabel: shortNav.schedule[lang],
      accent: '#E00000',
      icon: (
        <>
          <rect x="3" y="4" width="18" height="17" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18M8 14h2M14 14h2" />
        </>
      ),
    },
    {
      label: t(lang, 'navSpeakers'),
      shortLabel: shortNav.speakers[lang],
      accent: '#e11d48',
      icon: (
        <>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </>
      ),
    },
    {
      label: t(lang, 'navQr'),
      shortLabel: shortNav.qr[lang],
      accent: '#c81e1e',
      icon: (
        <>
          <rect x="3" y="3" width="6" height="6" rx="1" />
          <rect x="15" y="3" width="6" height="6" rx="1" />
          <rect x="3" y="15" width="6" height="6" rx="1" />
          <path d="M15 15h3v3M21 15v6h-6M15 21v-1" />
        </>
      ),
    },
    {
      label: t(lang, 'navCertificate'),
      shortLabel: shortNav.certificate[lang],
      accent: '#b91c1c',
      icon: (
        <>
          <circle cx="12" cy="8" r="6" />
          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
        </>
      ),
    },
    {
      label: t(lang, 'navMap'),
      shortLabel: shortNav.map[lang],
      accent: '#f97316',
      icon: (
        <>
          <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
          <path d="M9 3v15M15 6v15" />
        </>
      ),
    },
    {
      label: t(lang, 'navQa'),
      shortLabel: shortNav.qa[lang],
      accent: '#db2777',
      icon: (
        <>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="M12 7v6M9 10h6" />
        </>
      ),
    },
  ];
  const activeNavIndex = Math.max(
    0,
    navItems.findIndex((i) => i.key === activeTab)
  );

  return (
    <div className="relative min-h-screen w-full bg-rami-bg flex flex-col">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-rami-stone w-full max-w-full overflow-x-clip">
        <div className="max-w-7xl mx-auto w-full px-2.5 sm:px-6 lg:px-8 py-2 md:py-3 flex items-center justify-between gap-1.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('schedule');
              setHomeSubTab('program');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2 min-w-0 text-left shrink"
          >
            <img
              src="/kohacon27-header-logo.png"
              alt="KohaCon27 İstanbul"
              className="h-7 sm:h-10 w-auto max-w-[108px] sm:max-w-none object-contain object-left block dark:hidden shrink-0"
            />
            <img
              src="/kohacon27-header-logo-dark.png"
              alt="KohaCon27 İstanbul"
              className="h-7 sm:h-10 w-auto max-w-[108px] sm:max-w-none object-contain object-left hidden dark:block shrink-0"
            />
            <h1 className="sr-only">KohaCon27 İstanbul</h1>
            <p className="hidden xl:block text-[11px] font-medium text-slate-500 border-l border-stone-200 pl-2.5 truncate">
              {t(lang, 'subtitle')}
            </p>
          </button>

          {/* Desktop Center Navigation */}
          <nav
            aria-label="Main Navigation"
            className="hidden md:flex items-center gap-1 bg-stone-100 p-1 rounded-2xl border border-stone-200"
          >
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  type="button"
                  key={item.key}
                  onClick={() => {
                    setActiveTab(item.key);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs transition flex items-center gap-1.5 whitespace-nowrap [&_svg]:w-4 [&_svg]:h-4 ${
                    active
                      ? 'bg-white text-koha-700 shadow-sm font-bold'
                      : 'text-slate-600 hover:text-slate-900 font-semibold'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab(activeTab === 'admin' ? 'schedule' : 'admin');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-[11px] font-bold transition flex items-center gap-1 border shrink-0 ${
                  activeTab === 'admin'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                }`}
                aria-label={t(lang, 'adminBtn')}
                title={t(lang, 'adminBtn')}
              >
                <ShieldCheck className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span className="hidden sm:inline whitespace-nowrap">{t(lang, 'adminBtn')}</span>
                {pendingQaCount > 0 && activeTab !== 'admin' && (
                  <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-rose-600 text-white text-[9px] font-extrabold flex items-center justify-center ring-2 ring-white">
                    {pendingQaCount > 9 ? '9+' : pendingQaCount}
                  </span>
                )}
              </button>
            )}

            <div className="relative flex items-center shrink-0">
              <div className="px-1.5 sm:px-2 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-[11px] font-bold text-slate-700 flex items-center gap-1 pointer-events-none">
                <Globe className="hidden sm:inline w-3.5 h-3.5 text-bosphorus-600" />
                <span>{SUPPORTED_LANGS.find((l) => l.code === lang)?.short || 'EN'}</span>
              </div>
              <select
                value={lang}
                onChange={(e) => handleSelectLanguage(e.target.value as Lang)}
                aria-label="Language"
                title="Language"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              >
                {SUPPORTED_LANGS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.flag} {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={cycleTheme}
              className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border text-[11px] font-bold transition flex items-center gap-1.5 shadow-sm shrink-0 ${
                isDark
                  ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-600'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-300'
              }`}
              aria-label={isDark ? ui.switchToLight : ui.switchToDark}
              title={isDark ? ui.switchToLight : ui.switchToDark}
            >
              {isDark ? (
                <Moon className="w-4 h-4 shrink-0 fill-current" />
              ) : (
                <Sun className="w-4 h-4 shrink-0" />
              )}
              <span className="hidden sm:inline whitespace-nowrap">
                {isDark ? ui.themeDark : ui.themeLight}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPwaModalOpen(true)}
              className="p-1.5 sm:p-2 rounded-xl bg-koha-50 hover:bg-koha-100 text-koha-700 border border-koha-100 transition shrink-0"
              title={t(lang, 'installNowBtn')}
              aria-label={t(lang, 'installNowBtn')}
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleOpenAnnouncements}
              className="relative p-1.5 sm:p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 border border-stone-200 transition shrink-0"
              aria-label={t(lang, 'annTitle')}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center shadow ring-2 ring-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {authReady && (
              authUser ? (
                <div className="flex items-center gap-1 shrink-0">
                  <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-[11px] font-semibold text-slate-700 max-w-[150px] truncate">
                    {authUser.displayName || badge?.name || authUser.email || (isTr ? 'Katılımcı' : 'Attendee')}
                  </span>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="p-1.5 sm:p-2 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-slate-700 transition flex items-center gap-1 shrink-0"
                    title={t(lang, 'signOutBtn')}
                    aria-label={t(lang, 'signOutBtn')}
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void ensureSignedIn()}
                  className="px-2 sm:px-3.5 py-1.5 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-[11px] md:text-xs font-bold transition flex items-center gap-1 whitespace-nowrap shadow-sm shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{t(lang, 'gmailSignInHeader')}</span>
                  <span className="sm:hidden">{ui.mobileSignIn}</span>
                </button>
              )
            )}
          </div>
        </div>
      </header>

      {/* Top Banners Container */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
        {/* Persistent Alerts-Off Bar */}
        {alertsOff && (
          <div className="mt-3 px-3.5 py-2.5 rounded-2xl bg-rose-600 text-white text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm">
            <div className="flex items-start gap-2 min-w-0">
              <BellOff className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-snug">
                {notifPerm === 'denied'
                  ? t(lang, 'alertsOffBlocked')
                  : isIosDevice() && notifPerm === 'unsupported'
                  ? t(lang, 'alertsOffIos')
                  : t(lang, 'alertsOffBar')}
              </span>
            </div>
            <button
              type="button"
              disabled={pushBusy}
              onClick={() => void enableNotificationsFromBar()}
              className="light-surface shrink-0 px-3.5 py-1.5 rounded-xl bg-white text-rose-700 hover:bg-rose-50 font-extrabold text-[11px] disabled:opacity-60 flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <BellRing className="w-3.5 h-3.5" />
              {pushBusy ? t(lang, 'pushWorking') : t(lang, 'alertsOffBtn')}
            </button>
          </div>
        )}

        {/* Offline Banner */}
        {isOffline && (
          <div className="mt-3 px-3.5 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{t(lang, 'offlineNotice')}</span>
          </div>
        )}

        {/* Embedded Webview Sign-In Fallback */}
        {showAuthFallback && !authUser && (
          <div className="mt-3 p-3.5 rounded-2xl bg-bosphorus-50 border border-bosphorus-100 text-xs text-bosphorus-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="font-medium">{t(lang, 'authFallbackHint')}</p>
            <a
              href={getStandaloneUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bosphorus-600 text-white font-bold w-fit"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {t(lang, 'openInBrowser')}
            </a>
          </div>
        )}

        {/* Live Notification Banner */}
        {liveAlertBanner && (
          <div className="mt-3 p-3.5 rounded-2xl bg-slate-900 text-white shadow-lg border border-slate-700 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-300 flex items-center justify-center shrink-0 mt-0.5">
              <BellRing className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-600 text-[9px] font-extrabold uppercase tracking-wider">
                  <Radio className="w-2.5 h-2.5" />
                  {t(lang, 'liveAlertLabel')}
                </span>
                <span className="text-[10px] text-slate-400 truncate">
                  {liveAlertBanner.timeLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const tTab = liveAlertBanner.targetTab;
                  const tSes = liveAlertBanner.targetSessionId;
                  setLiveAlertBanner(null);
                  if (tTab && ALLOWED_DEEP_LINK_TABS.includes(tTab)) {
                    setActiveTab(tTab);
                    if (tSes) {
                      const found = sessions.find((s) => s.id === tSes);
                      if (found) setDetailSession(found);
                      setQaSession(tSes);
                    }
                  } else {
                    handleOpenAnnouncements();
                  }
                }}
                className="text-left w-full"
              >
                <p className="text-xs font-bold leading-snug">
                  {isTr ? liveAlertBanner.titleTr : liveAlertBanner.titleEn}
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2 leading-relaxed">
                  {isTr ? liveAlertBanner.bodyTr : liveAlertBanner.bodyEn}
                </p>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setLiveAlertBanner(null)}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Attendee Sign-In Hero or Signed-In Profile & Admin Bar */}
        {!inAdminView && authReady && (
          !authUser ? (
            <div className="mt-3 p-4 md:p-6 rounded-3xl bg-gradient-to-br from-koha-600 via-koha-600 to-bosphorus-600 text-white shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-sm md:text-lg font-extrabold leading-snug">
                  {t(lang, 'gmailCardTitle')}
                </h2>
                <p className="text-[11px] md:text-xs text-white/90 leading-relaxed max-w-2xl">
                  {t(lang, 'gmailCardDesc')}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleDirectGoogleSignIn()}
                  className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-white hover:bg-stone-50 disabled:opacity-70 text-slate-900 font-bold text-xs shadow-sm transition flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4 text-koha-600 shrink-0" />
                  <span>{t(lang, 'gmailCardBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void ensureSignedIn('email-login')}
                  className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs transition flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>{t(lang, 'otherSignInBtn')}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className={`mt-3 grid grid-cols-1 ${isAdmin ? 'lg:grid-cols-12' : ''} gap-3 items-stretch`}>
              <div className={`${isAdmin ? 'lg:col-span-5' : ''} px-3.5 md:px-4 py-2.5 rounded-2xl bg-white border border-stone-200 shadow-sm flex items-center justify-between gap-2.5`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  {authUser.photoURL ? (
                    <img
                      src={authUser.photoURL}
                      alt={authUser.displayName || badge?.name || authUser.email || ''}
                      className="w-8 h-8 md:w-9 md:h-9 rounded-full object-cover border border-stone-200 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-koha-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      {(authUser.displayName || badge?.name || authUser.email || 'K')
                        .slice(0, 1)
                        .toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs md:text-sm font-bold text-slate-900 truncate leading-tight">
                      {authUser.displayName ||
                        badge?.name ||
                        authUser.email ||
                        (isTr ? 'Katılımcı' : 'Attendee')}
                    </p>
                    <p className="text-[10px] md:text-[11px] text-slate-500 truncate leading-tight mt-0.5">
                      {authUser.email ||
                        (authUser.isAnonymous
                          ? badge?.org || (isTr ? 'Misafir Katılımcı' : 'Guest Attendee')
                          : '')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!isAdmin && (
                    <div className="hidden md:flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOnlyFavorites(true);
                          setActiveTab('schedule');
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[11px] font-bold flex items-center gap-1 transition"
                      >
                        <Star className="w-3.5 h-3.5 fill-current" />
                        <span>
                          {t(lang, 'mySchedule')} ({favoriteIds.length})
                        </span>
                      </button>
                      {badge?.regId && (
                        <button
                          type="button"
                          onClick={() => {
                            setQrSubTab('badge');
                            setActiveTab('qr');
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-bosphorus-50 hover:bg-bosphorus-100 border border-bosphorus-100 text-bosphorus-700 text-[11px] font-mono font-bold flex items-center gap-1 transition"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>{badge.regId}</span>
                        </button>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() => void handleProfileNotifClick()}
                    className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition flex items-center gap-1.5 disabled:opacity-60 ${
                      notifEnabled
                        ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                        : 'bg-stone-100 hover:bg-stone-200 text-slate-600 border-stone-200'
                    }`}
                  >
                    {notifEnabled ? (
                      <Bell className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <BellOff className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="whitespace-nowrap">
                      {pushBusy
                        ? t(lang, 'pushWorking')
                        : notifEnabled
                        ? t(lang, 'pushActiveBtn')
                        : t(lang, 'notifOffBtn')}
                    </span>
                  </button>
                </div>
              </div>

              {isAdmin && (
                <div className="lg:col-span-7 p-3 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-900 shrink-0">
                    <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>{t(lang, 'adminQuickLabel')}</span>
                  </div>
                  <div className="grid grid-cols-3 sm:flex sm:items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSendNotifModalOpen(true)}
                      className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t(lang, 'sendNotifBtn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={openNewSessionModal}
                      className="py-2 px-3 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-[11px] font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t(lang, 'addSessionBtn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setKioskMode(true)}
                      className="py-2 px-3 rounded-xl bg-white hover:bg-stone-100 text-slate-800 border border-amber-300 text-[11px] font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Tv className="w-3.5 h-3.5 shrink-0 text-koha-600" />
                      <span className="truncate">{isTr ? 'Salon TV' : 'TV Kiosk'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('admin');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t(lang, 'openAdminBtn')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        )}
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4 md:pt-6 pb-24 md:pb-12 space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-4">
            <img
              src="/kohacon27-header-logo.png"
              alt="KohaCon27 İstanbul"
              className="h-14 w-auto mx-auto object-contain block dark:hidden"
            />
            <img
              src="/kohacon27-header-logo-dark.png"
              alt="KohaCon27 İstanbul"
              className="h-14 w-auto mx-auto object-contain hidden dark:block"
            />
            <div className="w-8 h-8 rounded-full border-4 border-koha-100 border-t-koha-600 animate-spin mx-auto" />
            <p className="text-xs font-semibold text-slate-600">{t(lang, 'loadingEvent')}</p>
          </div>
        ) : (
          <>
            {/* MODULE 1: HOME (PROGRAM & PHOTO WALL SUB-TABS) */}
            {activeTab === 'schedule' && (
              <div className="space-y-4">
                <div className="flex items-center gap-1 sm:gap-1.5 bg-white p-1 rounded-2xl border border-stone-200 w-fit max-w-full shadow-sm overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setHomeSubTab('program')}
                    className={`shrink-0 px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition whitespace-nowrap ${
                      homeSubTab === 'program'
                        ? 'bg-koha-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-stone-100'
                    }`}
                  >
                    {ui.subTabProgram}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHomeSubTab('photos')}
                    className={`shrink-0 px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition whitespace-nowrap ${
                      homeSubTab === 'photos'
                        ? 'bg-koha-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-stone-100'
                    }`}
                  >
                    {ui.subTabPhotos}
                  </button>
                </div>

                {homeSubTab === 'photos' && (
                  <PhotoWallSection
                    lang={lang}
                    authUser={authUser}
                    authorNameDefault={badge?.name || authUser?.displayName || ''}
                    ensureSignedIn={() => ensureSignedIn()}
                    onNotify={pushToast}
                  />
                )}

                <section className={`${homeSubTab === 'photos' ? 'hidden' : 'lg:grid'} lg:grid-cols-12 lg:gap-6 lg:items-start space-y-4 lg:space-y-0`}>
                  <div className="lg:col-span-8 xl:col-span-9 space-y-4 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-koha-50 border border-koha-100 text-koha-700 text-[10px] font-bold mb-1">
                          <Sparkles className="w-3 h-3" /> {t(lang, 'officialTag')}
                        </div>
                        <h2 className="text-lg md:text-2xl font-extrabold text-slate-900 leading-tight">
                          {t(lang, 'scheduleTitle')}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">{t(lang, 'scheduleDesc')}</p>
                      </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={openNewSessionModal}
                          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold shadow-sm transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {t(lang, 'addSessionBtn')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setOnlyFavorites((v) => !v)}
                        className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                          onlyFavorites
                            ? 'bg-koha-600 text-white border-koha-600 shadow-sm'
                            : 'bg-white text-slate-700 border-stone-200 hover:bg-stone-50'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
                        {t(lang, 'mySchedule')} ({favoriteIds.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const list = onlyFavorites
                            ? sessions.filter((s) => favoriteIds.includes(s.id))
                            : filteredSessions;
                          if (list.length === 0) {
                            pushToast(
                              isTr
                                ? 'Takvime aktarılacak oturum bulunamadı.'
                                : 'No sessions to export.',
                              'info'
                            );
                            return;
                          }
                          downloadSessionsIcs(
                            list,
                            lang,
                            speakers,
                            onlyFavorites ? 'kohacon27-my-schedule.ics' : 'kohacon27-schedule.ics'
                          );
                          pushToast(
                            isTr ? 'Takvim (.ics) indirildi.' : 'Calendar (.ics) downloaded.',
                            'success'
                          );
                        }}
                        title={isTr ? 'Takvime Aktar (.ics)' : 'Export to Calendar (.ics)'}
                        className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white text-slate-700 border border-stone-200 hover:bg-stone-50 transition"
                      >
                        <CalendarPlus className="w-3.5 h-3.5 text-koha-600" />
                        <span className="hidden sm:inline">.ics</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:grid md:grid-cols-5 md:gap-2 md:overflow-visible">
                    {DAYS.map((d) => (
                      <button
                        type="button"
                        key={d.id}
                        onClick={() => setScheduleDay(d.id)}
                        className={`shrink-0 px-3 py-2 rounded-2xl border text-left transition ${
                          scheduleDay === d.id
                            ? 'bg-koha-600 text-white border-koha-600 shadow-sm'
                            : 'bg-white text-slate-700 border-stone-200 hover:border-koha-500'
                        }`}
                      >
                        <p className="text-[11px] font-extrabold leading-none">
                          {isTr ? d.dateTr : d.dateEn}
                        </p>
                        <p
                          className={`text-[10px] mt-1 ${
                            scheduleDay === d.id ? 'text-koha-100' : 'text-slate-500'
                          }`}
                        >
                          {isTr ? d.labelTr : d.labelEn}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {HALLS.map((h) => (
                      <button
                        type="button"
                        key={h.id}
                        onClick={() => setScheduleHall(h.id)}
                        className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition ${
                          scheduleHall === h.id
                            ? 'bg-bosphorus-600 text-white border-bosphorus-600'
                            : 'bg-white text-slate-600 border-stone-200 hover:border-stone-300'
                        }`}
                      >
                        {getHallName(h.id)}
                      </button>
                    ))}
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={openNewSessionModal}
                      className="sm:hidden w-full py-2.5 px-3 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      {t(lang, 'addSessionBtn')}
                    </button>
                  )}

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                    {filteredSessions.length === 0 ? (
                      <div className="xl:col-span-2 bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
                        <CalendarX className="w-8 h-8 text-slate-400 mx-auto" />
                        <p className="text-sm font-semibold text-slate-700">
                          {t(lang, 'noSessions')}
                        </p>
                      </div>
                    ) : (
                      filteredSessions.map((s) => {
                        const fav = favoriteIds.includes(s.id);
                        const sessionSpeakers = s.speakerIds
                          .map((id) => speakers.find((sp) => sp.id === id))
                          .filter((x): x is SpeakerItem => Boolean(x));
                        const hallObj = HALLS.find((h) => h.id === s.hall);
                        return (
                          <article
                            key={s.id}
                            className={`bg-white rounded-2xl border ${
                              s.isLive ? 'border-koha-500 ring-1 ring-koha-100' : 'border-stone-200'
                            } p-4 shadow-sm flex flex-col justify-between gap-3`}
                          >
                            <div className="space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 text-slate-700 text-[11px] font-bold">
                                    <Clock className="w-3 h-3" /> {s.time}
                                  </span>
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-bosphorus-50 text-bosphorus-700 text-[11px] font-semibold">
                                    <MapPin className="w-3 h-3" />{' '}
                                    {hallObj ? (isTr ? hallObj.tr : hallObj.en) : s.hall}
                                  </span>
                                  {s.isLive && (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-extrabold">
                                      <span className="w-2 h-2 rounded-full bg-rose-600 live-dot" />
                                      {t(lang, 'liveBadge')}
                                    </span>
                                  )}
                                  {isAdmin && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => void handleToggleLiveSession(s)}
                                        className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700"
                                      >
                                        {s.isLive ? t(lang, 'stopLive') : t(lang, 'markLive')}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openEditSessionModal(s)}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[10px] font-bold text-amber-800"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                        {t(lang, 'editBtn')}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => void handleDeleteSessionDirect(s)}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[10px] font-bold text-rose-700"
                                        aria-label={t(lang, 'deleteBtn')}
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        {t(lang, 'deleteBtn')}
                                      </button>
                                    </>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleFavorite(s.id)}
                                  className={`p-2 rounded-xl border transition shrink-0 ${
                                    fav
                                      ? 'bg-amber-50 border-amber-200 text-amber-600'
                                      : 'bg-stone-50 border-stone-200 text-slate-400 hover:text-slate-600'
                                  }`}
                                  aria-label="Favorite"
                                >
                                  <Star className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setRateScore(5);
                                  setRateComment('');
                                  setDetailSession(s);
                                }}
                                className="text-left w-full group"
                              >
                                <h3 className="text-sm font-bold text-slate-900 group-hover:text-koha-600 leading-snug transition">
                                  {isTr ? s.titleTr : s.titleEn}
                                </h3>
                                <p className="text-xs text-slate-600 mt-1 leading-relaxed line-clamp-2">
                                  {isTr ? s.descTr : s.descEn}
                                </p>
                                {(conflictingIds.has(s.id) || sessionRatings[s.id] || s.slidesUrl || s.recordingUrl) && (
                                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                    {conflictingIds.has(s.id) && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                                        <AlertTriangle className="w-3 h-3" />
                                        {isTr ? 'Saat Çakışması' : 'Time Conflict'}
                                      </span>
                                    )}
                                    {sessionRatings[s.id] && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                        ★ {sessionRatings[s.id].avg} ({sessionRatings[s.id].count})
                                      </span>
                                    )}
                                    {s.slidesUrl && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 text-slate-700 text-[10px] font-bold">
                                        <FileText className="w-3 h-3 text-koha-600" />
                                        {isTr ? 'Sunum' : 'Slides'}
                                      </span>
                                    )}
                                    {s.recordingUrl && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 text-slate-700 text-[10px] font-bold">
                                        <PlayCircle className="w-3 h-3 text-rose-600" />
                                        {isTr ? 'Kayıt' : 'Video'}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </button>
                            </div>

                            <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {sessionSpeakers.map((sp) => (
                                  <button
                                    type="button"
                                    key={sp.id}
                                    onClick={() => setSelectedSpeaker(sp)}
                                    className="inline-flex items-center gap-1.5 pr-2.5 py-1 rounded-full bg-stone-50 hover:bg-stone-100 border border-stone-200 transition"
                                  >
                                    <span
                                      className={`w-5 h-5 rounded-full ${sp.color} text-white text-[10px] font-bold flex items-center justify-center`}
                                    >
                                      {sp.initials}
                                    </span>
                                    <span className="text-[11px] font-semibold text-slate-700">
                                      {sp.name}
                                    </span>
                                  </button>
                                ))}
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    downloadSessionsIcs(
                                      [s],
                                      lang,
                                      speakers,
                                      `${s.id}.ics`
                                    );
                                    pushToast(
                                      isTr ? 'Oturum takvime indirildi.' : 'Session added to .ics.',
                                      'success'
                                    );
                                  }}
                                  title={isTr ? 'Takvime Ekle (.ics)' : 'Add to Calendar (.ics)'}
                                  className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-slate-700 transition"
                                  aria-label="Add to Calendar"
                                >
                                  <CalendarPlus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQaSession(s.id);
                                    setActiveTab('qa');
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  className="text-[11px] font-bold text-koha-600 hover:text-koha-700 shrink-0 flex items-center gap-1"
                              >
                                {t(lang, 'askQa')} <ArrowRight className="w-3 h-3" />
                              </button>
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Desktop Right Info Rail */}
                <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 space-y-4 sticky top-20">
                  <div className="bg-white rounded-3xl border border-stone-200 p-4 shadow-sm space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <BellRing className="w-3.5 h-3.5 text-koha-600" />
                        <span>{isTr ? 'Son Duyurular' : 'Latest Alerts'}</span>
                      </h3>
                      <button
                        type="button"
                        onClick={handleOpenAnnouncements}
                        className="text-[11px] font-bold text-koha-600 hover:text-koha-700"
                      >
                        {isTr ? 'Tümünü Gör' : 'View All'}
                      </button>
                    </div>
                    <div className="divide-y divide-stone-100">
                      {announcements.slice(0, 3).map((a) => (
                        <div
                          key={a.id}
                          className="flex items-start gap-2 py-2.5 first:pt-0 last:pb-0"
                        >
                        <button
                          type="button"
                          onClick={handleOpenAnnouncements}
                          className="flex-1 min-w-0 text-left space-y-0.5 hover:opacity-80 transition"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {isTr ? a.titleTr : a.titleEn}
                            </p>
                            <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                              {a.timeLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">
                            {isTr ? a.bodyTr : a.bodyEn}
                          </p>
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            title={t(lang, 'resendNotifBtn')}
                            aria-label={t(lang, 'resendNotifBtn')}
                            disabled={resendingAnnId === a.id}
                            onClick={() => void resendAdminNotification(a)}
                            className="shrink-0 p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-50 transition"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        )}
                        </div>
                      ))}
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setSendNotifModalOpen(true)}
                        className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {t(lang, 'sendNotifBtn')}
                      </button>
                    )}
                  </div>

                  <div className="bg-white rounded-3xl border border-stone-200 p-4 shadow-sm space-y-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      {isTr ? 'Konferans Özeti' : 'Event Summary'}
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setOnlyFavorites((v) => !v)}
                        className="p-3 rounded-2xl bg-amber-50 border border-amber-100 text-left hover:border-amber-300 transition"
                      >
                        <p className="text-lg font-extrabold text-amber-700 leading-none">
                          {favoriteIds.length}
                        </p>
                        <p className="text-[10px] font-bold text-amber-900/80 mt-1">
                          {t(lang, 'mySchedule')}
                        </p>
                      </button>
                      <div className="p-3 rounded-2xl bg-koha-50 border border-koha-100">
                        <p className="text-lg font-extrabold text-koha-700 leading-none">
                          {sessions.length}
                        </p>
                        <p className="text-[10px] font-bold text-koha-900/80 mt-1">
                          {isTr ? 'Toplam Oturum' : 'Total Sessions'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setQrSubTab('badge');
                        setActiveTab('qr');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full p-3 rounded-2xl bg-bosphorus-50 hover:bg-bosphorus-100 border border-bosphorus-100 text-left flex items-center justify-between gap-2 transition"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-bosphorus-700">
                          {t(lang, 'tabBadge')}
                        </p>
                        <p className="text-[10px] text-slate-600 truncate font-mono mt-0.5">
                          {authUser && badge?.regId
                            ? badge.regId
                            : isTr
                            ? 'Giriş Yap & Kart Oluştur'
                            : 'Sign In & Get Badge'}
                        </p>
                      </div>
                      <QrCode className="w-5 h-5 text-bosphorus-600 shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('map');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full p-3 rounded-2xl bg-rami-bg hover:bg-stone-100 border border-stone-200 text-left flex items-center justify-between gap-2 transition"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800">
                          {isTr ? 'Rami Kütüphanesi' : 'Rami Library'}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate mt-0.5">
                          {isTr ? 'İnteraktif salon krokisi' : 'Interactive venue map'}
                        </p>
                      </div>
                      <MapIcon className="w-5 h-5 text-slate-600 shrink-0" />
                    </button>
                  </div>
                </aside>
              </section>
              </div>
            )}

            {/* MODULE 2: SPEAKERS */}
            {activeTab === 'speakers' && (
              <section className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
                  <div>
                    <h2 className="text-lg md:text-2xl font-extrabold text-slate-900">
                      {t(lang, 'speakersTitle')}
                    </h2>
                    <p className="text-xs text-slate-500">{t(lang, 'speakersDesc')}</p>
                  </div>

                  <div className="relative w-full md:w-96 shrink-0">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={speakerSearch}
                      onChange={(e) => setSpeakerSearch(e.target.value)}
                      placeholder={t(lang, 'searchPlaceholder')}
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-koha-600 transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {filteredSpeakers.map((sp) => {
                    const count = sessions.filter((s) => s.speakerIds.includes(sp.id)).length;
                    return (
                      <button
                        type="button"
                        key={sp.id}
                        onClick={() => setSelectedSpeaker(sp)}
                        className="w-full text-left bg-white rounded-2xl border border-stone-200 p-4 shadow-sm hover:border-koha-500 transition flex items-center gap-3.5"
                      >
                        <div
                          className={`w-12 h-12 rounded-2xl ${sp.color} text-white font-extrabold text-base flex items-center justify-center shrink-0 shadow-sm`}
                        >
                          {sp.initials}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-bold text-slate-900 truncate">
                              {sp.name}
                            </h3>
                            <span className="text-xs shrink-0" title={sp.country}>
                              {sp.flag}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-koha-700 truncate">
                            {isTr ? sp.roleTr : sp.roleEn}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{sp.org}</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-slate-700 text-[11px] font-bold shrink-0">
                          {count} {t(lang, 'sessionsCount')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* MODULE 3: QR BADGE & STAFF SCANNER */}
            {activeTab === 'qr' && (
              <section className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
                  <div>
                    <h2 className="text-lg md:text-2xl font-extrabold text-slate-900">
                      {t(lang, 'qrTitle')}
                    </h2>
                    <p className="text-xs text-slate-500">{t(lang, 'qrDesc')}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-stone-200/70 rounded-2xl w-full md:w-80 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQrSubTab('badge')}
                      className={`py-2 rounded-xl text-xs font-bold transition ${
                        qrSubTab === 'badge' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {t(lang, 'tabBadge')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQrSubTab('scanner')}
                      className={`py-2 rounded-xl text-xs font-bold transition ${
                        qrSubTab === 'scanner'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      {t(lang, 'tabScanner')} {isAdmin ? `(${checkIns.length})` : ''}
                    </button>
                  </div>
                </div>

                {qrSubTab === 'badge' ? (
                  !authUser ? (
                    <div className="max-w-xl mx-auto bg-white rounded-3xl border border-stone-200 p-6 md:p-8 text-center space-y-4 shadow-sm">
                      <div className="w-14 h-14 rounded-2xl bg-koha-50 text-koha-700 mx-auto flex items-center justify-center">
                        <QrCode className="w-7 h-7" />
                      </div>
                      <p className="text-xs md:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                        {t(lang, 'signInToBadge')}
                      </p>
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={() => void handleDirectGoogleSignIn()}
                          className="px-5 py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 disabled:opacity-60 text-white text-xs font-bold transition inline-flex items-center justify-center gap-2 whitespace-nowrap"
                        >
                          <LogIn className="w-4 h-4 shrink-0" />
                          <span>{t(lang, 'gmailCardBtn')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void ensureSignedIn('email-login')}
                          className="px-5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-slate-800 text-xs font-bold transition inline-flex items-center justify-center gap-2 whitespace-nowrap"
                        >
                          <Mail className="w-4 h-4 shrink-0" />
                          <span>{t(lang, 'otherSignInBtn')}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Sub-tabs inside Kartım */}
                      <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-2xl border border-stone-200 w-fit max-w-full shadow-sm">
                        <button
                          type="button"
                          onClick={() => setCardSubTab('vcard')}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                            cardSubTab === 'vcard'
                              ? 'bg-koha-600 text-white shadow-sm'
                              : 'text-slate-600 hover:bg-stone-100'
                          }`}
                        >
                          {isTr ? '💼 Kartvizit' : '💼 Business Card'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCardSubTab('lunch')}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                            cardSubTab === 'lunch'
                              ? 'bg-koha-600 text-white shadow-sm'
                              : 'text-slate-600 hover:bg-stone-100'
                          }`}
                        >
                          {isTr ? '🍽️ Yemek QR' : '🍽️ Lunch QR'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCardSubTab('profile')}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                            cardSubTab === 'profile'
                              ? 'bg-koha-600 text-white shadow-sm'
                              : 'text-slate-600 hover:bg-stone-100'
                          }`}
                        >
                          {isTr ? '👤 Profil & Sertifika' : '👤 Profile & Certificate'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      {badge && cardSubTab === 'lunch' && (
                        <div className="lg:col-span-6 lg:col-start-4 bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
                          <div className="bg-gradient-to-br from-koha-700 via-koha-600 to-bosphorus-700 p-5 text-white flex items-start justify-between gap-2">
                            <div>
                              <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider">
                                {isTr ? 'Öğle Yemeği QR Kartı' : 'Daily Lunch QR Pass'} • {badge.badgeCategory}
                              </span>
                              <h3 className="text-lg font-extrabold mt-2 leading-tight">
                                {badge.name}
                              </h3>
                              <p className="text-xs text-koha-100 mt-0.5">{badge.org}</p>
                              <p className="text-[11px] text-white/80 mt-0.5">{badge.country}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-[10px] text-koha-100 uppercase">Reg ID</p>
                              <p className="text-xs font-mono font-bold bg-black/20 px-2 py-1 rounded-lg mt-0.5">
                                {badge.regId}
                              </p>
                            </div>
                          </div>
                          <div className="p-6 flex flex-col items-center text-center space-y-3">
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                                mealStatus.remaining > 0
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {isTr
                                ? `Bugünkü Öğle Yemeği: ${mealStatus.todayCount} / ${mealStatus.maxMealsPerDay} (${mealStatus.remaining > 0 ? 'Hazır' : 'Kullanıldı'})`
                                : `Today's Lunch: ${mealStatus.todayCount} / ${mealStatus.maxMealsPerDay} (${mealStatus.remaining > 0 ? 'Ready' : 'Used'})`}
                            </span>
                            <button
                              type="button"
                              onClick={() => setLunchQrFullOpen(true)}
                              className="light-surface group p-3 bg-white rounded-2xl border-2 border-stone-200 hover:border-koha-500 shadow-inner cursor-pointer transition flex flex-col items-center gap-2"
                              aria-label={isTr ? 'Yemek QR kodunu tam ekran aç' : 'Open Lunch QR fullscreen'}
                            >
                              <canvas ref={qrCanvasRef} />
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 text-white text-[10px] font-bold group-hover:bg-koha-600 transition">
                                {isTr ? 'Tam ekran için QR’a dokunun' : 'Tap QR for fullscreen'}
                              </span>
                            </button>
                            <p className="text-[11px] text-slate-500 max-w-xs leading-snug">
                              {isTr
                                ? 'Bu QR kod yalnızca öğle yemeği check-in sırasında okutulur (kişisel veri içermez).'
                                : 'Used strictly for daily lunch check-in (contains no personal data).'}
                            </p>
                            <div className="flex flex-wrap justify-center gap-1.5">
                              {myCheckins.slice(0, 5).map((c) => (
                                <span
                                  key={c.id}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-koha-50 text-koha-700"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  {formatCheckinTimeLabel(c, isTr)}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      <form
                        onSubmit={(e) => void handleSaveBadge(e)}
                        className={`${cardSubTab === 'profile' ? '' : 'hidden'} lg:col-span-8 lg:col-start-3 max-w-xl mx-auto w-full bg-white rounded-3xl border border-stone-200 p-5 md:p-6 space-y-4 shadow-sm`}
                      >
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          {t(lang, 'editBadge')}
                        </h4>
                        <div className="grid grid-cols-1 gap-3">
                          <input
                            type="text"
                            required
                            maxLength={120}
                            value={badgeDraftName}
                            onChange={(e) => setBadgeDraftName(e.target.value)}
                            placeholder={ui.fullNamePlaceholder}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-koha-600"
                          />
                          <input
                            type="text"
                            required
                            maxLength={160}
                            value={badgeDraftOrg}
                            onChange={(e) => setBadgeDraftOrg(e.target.value)}
                            placeholder={ui.orgPlaceholder}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-koha-600"
                          />
                          <div className="grid grid-cols-2 gap-3">
                            <select
                              value={badgeDraftCategory}
                              onChange={(e) =>
                                setBadgeDraftCategory(e.target.value as BadgeCategory)
                              }
                              className="px-3 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-koha-600"
                            >
                              <option value="Attendee">{ui.roles.Attendee}</option>
                              <option value="Speaker">{ui.roles.Speaker}</option>
                              <option value="Developer">{ui.roles.Developer}</option>
                              {(isAdmin || badge?.badgeCategory === 'Organizer') && (
                                <option value="Organizer">{ui.roles.Organizer}</option>
                              )}
                            </select>
                            <input
                              type="text"
                              required
                              maxLength={80}
                              value={badgeDraftCountry}
                              onChange={(e) => setBadgeDraftCountry(e.target.value)}
                              placeholder={ui.countryPlaceholder}
                              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-koha-600"
                            />
                          </div>
                        </div>
                        <button
                          type="submit"
                          className="w-full py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold transition shadow-sm"
                        >
                          {t(lang, 'updateQr')}
                        </button>
                        {badge && (
                          <button
                            type="button"
                            onClick={() => setCertificateOpen(true)}
                            className="w-full py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-800 border border-stone-200 text-xs font-bold transition flex items-center justify-center gap-1.5"
                          >
                            <Award className="w-4 h-4 text-koha-600" />
                            {isTr ? 'Katılım Sertifikası (PDF)' : 'Certificate of Attendance (PDF)'}
                          </button>
                        )}
                      </form>
                      {authUser && badge && cardSubTab === 'vcard' && (
                        <div className="lg:col-span-12">
                          <VCardSection
                            key={vcardResetKey}
                            user={authUser}
                            badge={badge}
                            lang={lang}
                            onNotify={pushToast}
                            onOpenKvkk={(tab) => setKvkkModalTab(tab || 'notice')}
                          />
                        </div>
                      )}
                      </div>
                    </div>
                  )
                ) : !isAdmin ? (
                  <div className="max-w-xl mx-auto bg-white rounded-3xl border border-stone-200 p-6 md:p-8 text-center space-y-3 shadow-sm">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
                      <Lock className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {t(lang, 'staffLockedTitle')}
                    </h3>
                    <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                      {t(lang, 'staffLockedDesc')}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-5 bg-slate-900 rounded-3xl p-5 text-white space-y-4 shadow-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-koha-500 live-dot" />
                          <span className="text-xs font-bold tracking-wide">
                            {t(lang, 'staffMode')}
                          </span>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-koha-500 text-xs font-bold">
                          {t(lang, 'totalCheckins')}: {checkIns.length}
                        </span>
                      </div>

                      <QrCameraScanner lang={lang} onDecoded={handleQrDecoded} />

                      <div className="pt-2 border-t border-slate-700 space-y-2">
                        <input
                          type="text"
                          value={manualRegId}
                          onChange={(e) => setManualRegId(e.target.value)}
                          placeholder={t(lang, 'manualRegPlaceholder')}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-koha-500"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const id = manualRegId.trim().toUpperCase();
                              if (!id) {
                                pushToast(
                                  lang === 'tr'
                                    ? 'Lütfen manuel kayıt kodunu girin.'
                                    : 'Please enter a Reg ID first.',
                                  'warning'
                                );
                                return;
                              }
                              const target =
                                allBadges.find((b) => b.regId === id) ||
                                (badge?.regId === id ? badge : null);
                              void recordCheckIn(target, id, 'check-in');
                            }}
                            className="py-2.5 px-3 rounded-xl bg-koha-600 hover:bg-koha-500 text-white text-xs font-bold transition"
                          >
                            {t(lang, 'logCheckinBtn')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const id = manualRegId.trim().toUpperCase();
                              if (!id) {
                                pushToast(
                                  lang === 'tr'
                                    ? 'Lütfen manuel kayıt kodunu girin.'
                                    : 'Please enter a Reg ID first.',
                                  'warning'
                                );
                                return;
                              }
                              const target =
                                allBadges.find((b) => b.regId === id) ||
                                (badge?.regId === id ? badge : null);
                              void recordCheckIn(target, id, 'kit');
                            }}
                            className="py-2.5 px-3 rounded-xl bg-bosphorus-600 hover:bg-bosphorus-700 text-white text-xs font-bold transition"
                          >
                            {t(lang, 'logKitBtn')}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-7 bg-white rounded-3xl border border-stone-200 p-5 space-y-2.5 shadow-sm">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        {t(lang, 'recentCheckins')}
                      </h4>
                      <div className="divide-y divide-stone-100">
                        {checkIns.length === 0 ? (
                          <p className="text-xs text-slate-500 py-3">
                            {t(lang, 'notCheckedInYet')}
                          </p>
                        ) : (
                          checkIns.map((c) => (
                            <div
                              key={c.id}
                              className="py-2.5 flex items-center justify-between gap-2"
                            >
                              <div>
                                <p className="text-sm font-bold text-slate-900">
                                  {c.attendeeName}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {c.attendeeOrg} • <span className="font-mono">{c.regId}</span>
                                </p>
                              </div>
                              <div className="text-right">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                    c.checkinType === 'kit'
                                      ? 'bg-bosphorus-50 text-bosphorus-700'
                                      : 'bg-koha-50 text-koha-700'
                                  }`}
                                >
                                  {c.checkinType}
                                </span>
                                <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                                  {formatCheckinTimeLabel(c, isTr)}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* MODULE 4: RAMI LIBRARY MAP */}
            {activeTab === 'map' && currentVenue && (
              <section className="space-y-4">
                <div>
                  <h2 className="text-lg md:text-2xl font-extrabold text-slate-900">{t(lang, 'mapTitle')}</h2>
                  <p className="text-xs text-slate-500">{t(lang, 'mapDesc')}</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 bg-white rounded-3xl border border-stone-200 p-4 md:p-6 shadow-sm">
                  <svg
                    viewBox="0 0 400 290"
                    className="w-full h-auto select-none"
                    role="img"
                    aria-label="Rami Library Floor Plan"
                  >
                    <rect
                      x="6"
                      y="6"
                      width="388"
                      height="278"
                      rx="16"
                      fill="#F8F7F4"
                      stroke="#cbd5e1"
                      strokeWidth="2"
                    />
                    <g
                      onClick={() => setSelectedZoneKey('F2 Seminar Hall')}
                      className={`map-zone ${
                        selectedZoneKey === 'F2 Seminar Hall' ? 'active-zone' : ''
                      }`}
                    >
                      <rect
                        x="85"
                        y="16"
                        width="230"
                        height="44"
                        rx="10"
                        fill="#ffffff"
                        stroke="#94a3b8"
                        strokeWidth="2"
                      />
                      <text
                        x="200"
                        y="42"
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="600"
                        fill="#1E293B"
                      >
                        F2 Seminar Hall / Seminer
                      </text>
                    </g>

                    <g
                      onClick={() => setSelectedZoneKey('Hackfest Lab')}
                      className={`map-zone ${
                        selectedZoneKey === 'Hackfest Lab' ? 'active-zone' : ''
                      }`}
                    >
                      <rect
                        x="16"
                        y="68"
                        width="76"
                        height="100"
                        rx="10"
                        fill="#ffffff"
                        stroke="#94a3b8"
                        strokeWidth="2"
                      />
                      <text
                        x="54"
                        y="114"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#1E293B"
                      >
                        Hackfest
                      </text>
                      <text x="54" y="129" textAnchor="middle" fontSize="10" fill="#64748b">
                        Lab
                      </text>
                    </g>

                    <g
                      onClick={() => setSelectedZoneKey('Prayer Room')}
                      className={`map-zone ${
                        selectedZoneKey === 'Prayer Room' ? 'active-zone' : ''
                      }`}
                    >
                      <rect
                        x="16"
                        y="176"
                        width="76"
                        height="48"
                        rx="10"
                        fill="#ffffff"
                        stroke="#94a3b8"
                        strokeWidth="2"
                      />
                      <text
                        x="54"
                        y="204"
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="600"
                        fill="#1E293B"
                      >
                        Mescit
                      </text>
                    </g>

                    <g
                      onClick={() => setSelectedZoneKey('Rami Courtyard')}
                      className={`map-zone ${
                        selectedZoneKey === 'Rami Courtyard' ? 'active-zone' : ''
                      }`}
                    >
                      <rect
                        x="104"
                        y="72"
                        width="192"
                        height="148"
                        rx="14"
                        fill="#fef2f2"
                        stroke="#ef4444"
                        strokeWidth="2"
                        strokeDasharray="5,3"
                      />
                      <text
                        x="200"
                        y="140"
                        textAnchor="middle"
                        fontSize="13"
                        fontWeight="700"
                        fill="#991b1b"
                      >
                        Rami Orta Avlu
                      </text>
                      <text x="200" y="158" textAnchor="middle" fontSize="10" fill="#e00000">
                        Central Courtyard
                      </text>
                    </g>

                    <g
                      onClick={() => setSelectedZoneKey('F1 Main Auditorium')}
                      className={`map-zone ${
                        selectedZoneKey === 'F1 Main Auditorium' ? 'active-zone' : ''
                      }`}
                    >
                      <rect
                        x="308"
                        y="68"
                        width="76"
                        height="100"
                        rx="10"
                        fill="#ffffff"
                        stroke="#94a3b8"
                        strokeWidth="2"
                      />
                      <text
                        x="346"
                        y="112"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#1E293B"
                      >
                        F1 Main
                      </text>
                      <text x="346" y="127" textAnchor="middle" fontSize="10" fill="#64748b">
                        Auditorium
                      </text>
                    </g>

                    <g
                      onClick={() => setSelectedZoneKey('Coffee & Tea Lounge')}
                      className={`map-zone ${
                        selectedZoneKey === 'Coffee & Tea Lounge' ? 'active-zone' : ''
                      }`}
                    >
                      <rect
                        x="308"
                        y="176"
                        width="76"
                        height="48"
                        rx="10"
                        fill="#ffffff"
                        stroke="#94a3b8"
                        strokeWidth="2"
                      />
                      <text
                        x="346"
                        y="204"
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="600"
                        fill="#1E293B"
                      >
                        Coffee/Tea
                      </text>
                    </g>

                    <g
                      onClick={() => setSelectedZoneKey('Registration Desk')}
                      className={`map-zone ${
                        selectedZoneKey === 'Registration Desk' ? 'active-zone' : ''
                      }`}
                    >
                      <rect
                        x="85"
                        y="232"
                        width="135"
                        height="42"
                        rx="10"
                        fill="#ffffff"
                        stroke="#94a3b8"
                        strokeWidth="2"
                      />
                      <text
                        x="152"
                        y="257"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#1E293B"
                      >
                        Registration / Kayıt
                      </text>
                    </g>

                    <g
                      onClick={() => setSelectedZoneKey('Info Desk')}
                      className={`map-zone ${
                        selectedZoneKey === 'Info Desk' ? 'active-zone' : ''
                      }`}
                    >
                      <rect
                        x="228"
                        y="232"
                        width="87"
                        height="42"
                        rx="10"
                        fill="#ffffff"
                        stroke="#94a3b8"
                        strokeWidth="2"
                      />
                      <text
                        x="271"
                        y="257"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#1E293B"
                      >
                        Info Desk
                      </text>
                    </g>
                  </svg>
                </div>

                <div className="lg:col-span-5 lg:sticky lg:top-20 bg-white rounded-3xl border border-koha-100 p-5 shadow-sm space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-lg bg-koha-50 text-koha-700 text-[11px] font-bold">
                        {currentVenue.badge}
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900 mt-1">
                        {isTr ? currentVenue.titleTr : currentVenue.titleEn}
                      </h3>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-bosphorus-600 text-white flex items-center justify-center shrink-0">
                      <Compass className="w-4 h-4" />
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isTr ? currentVenue.descTr : currentVenue.descEn}
                  </p>

                  <div className="p-3 rounded-xl bg-rami-bg border border-stone-200 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-bosphorus-700">
                      {t(lang, 'directionsLabel')}
                    </p>
                    <p className="text-xs text-slate-700">
                      {isTr ? currentVenue.dirTr : currentVenue.dirEn}
                    </p>
                    <p className="text-[11px] text-slate-500 pt-1">📶 {currentVenue.wifi}</p>
                  </div>

                  {currentVenue.nextSessionId &&
                    (() => {
                      const nextSes = sessions.find((s) => s.id === currentVenue.nextSessionId);
                      if (!nextSes) return null;
                      return (
                        <div className="p-3 rounded-xl bg-koha-50/70 border border-koha-100 space-y-0.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-koha-700">
                            {t(lang, 'nextSessionLabel')}
                          </p>
                          <p className="text-xs font-bold text-slate-900">
                            {isTr ? nextSes.titleTr : nextSes.titleEn}
                          </p>
                          <p className="text-[11px] text-slate-600">
                            {qaExtra.dayLabel} {nextSes.day} • {nextSes.time}
                          </p>
                        </div>
                      );
                    })()}

                  <a
                    href="https://maps.google.com/?q=Rami+K%C3%BCt%C3%BCphanesi,+Yeni+Rami+Mah.,+Rami+K%C4%B1%C5%9Fla+Cd.+98/1,+Ey%C3%BCpsultan,+%C4%B0stanbul"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center justify-center gap-2"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {t(lang, 'openGoogleMaps')}
                  </a>
                </div>
                </div>

                {/* Practical Info & Istanbul Guide */}
                <div className="pt-2 space-y-3">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      {isTr ? 'Pratik Bilgiler & İstanbul Rehberi' : 'Practical Info & Istanbul Guide'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {isTr
                        ? 'Rami Kütüphanesi ulaşım, yeme-içme, Hackfest masaları ve acil iletişim bilgileri'
                        : 'Transport, dining, Hackfest developer links, and helpdesk contacts'}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                    <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-2">
                      <div className="flex items-center gap-2 text-koha-600 font-bold text-xs">
                        <Train className="w-4 h-4 shrink-0" />
                        <span>{isTr ? 'Ulaşım & Havaalanı' : 'Transit & Airports'}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        {isTr
                          ? 'T4 Tramvay (Rami durağı, 4 dk yürüyüş) ve M1A/M1B Metro (Sağmalcılar / Uluyol). IST Havalimanı ~35 dk, SAW ~55 dk.'
                          : 'T4 Tram (Rami stop, 4 min walk) and M1A/M1B Metro. Istanbul Airport (IST) ~35 min, Sabiha Gökçen (SAW) ~55 min.'}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-2">
                      <div className="flex items-center gap-2 text-koha-600 font-bold text-xs">
                        <Coffee className="w-4 h-4 shrink-0" />
                        <span>{isTr ? 'Yeme-İçme & Kahve' : 'Dining & Coffee'}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        {isTr
                          ? 'Rami Orta Avlu kafeleri (08:30–22:00) ve konferans öğle ikramları Doğu Avlu alanında 12:30–14:00 arasıdır.'
                          : 'Central Courtyard cafes (08:30–22:00) and conference lunch catering in the East Courtyard from 12:30 to 14:00.'}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-2">
                      <div className="flex items-center gap-2 text-koha-600 font-bold text-xs">
                        <Code2 className="w-4 h-4 shrink-0" />
                        <span>{isTr ? 'Hackfest & Geliştirici' : 'Hackfest & Dev Links'}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        {isTr
                          ? 'Batı Kanadı masalarında her masada priz ve yüksek hızlı fiber mevcut. Bugzilla ve Koha Testing Docker için Danışma ile görüşün.'
                          : 'West Wing tables include power strips and gigabit Wi-Fi. Visit the Info Desk for Bugzilla & Koha Testing Docker mentoring.'}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-2">
                      <div className="flex items-center gap-2 text-koha-600 font-bold text-xs">
                        <PhoneCall className="w-4 h-4 shrink-0" />
                        <span>{isTr ? 'Danışma & Acil Durum' : 'Helpdesk & Emergency'}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        {isTr
                          ? 'Kayıt & Danışma Masası (08:30–18:00). Acil Yardım: 112 • Konum: Yeni Rami Mah., Rami Kışla Cd. 98/1, Eyüpsultan.'
                          : 'Registration & Info Desk (08:30–18:00). Emergency: 112 • Address: Rami Kışla Cd. 98/1, Eyüpsultan, İstanbul.'}
                      </p>
                    </div>
                  </div>
                </div>

                <SponsorsSection lang={lang} />
              </section>
            )}

            {/* MODULE 5: LIVE Q&A & PHOTO WALL */}
            {activeTab === 'qa' && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg md:text-2xl font-extrabold text-slate-900">{t(lang, 'qaTitle')}</h2>
                    <p className="text-xs text-slate-500">{t(lang, 'qaDesc')}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        document.getElementById('photo-wall')?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-koha-50 text-koha-700 border border-koha-200 hover:bg-koha-100 transition"
                    >
                      <span>{(QA_EXTRA_TEXT[lang] || QA_EXTRA_TEXT.en).photoWallBtn}</span>
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setQaModMode((v) => !v)}
                        className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                          qaModMode
                            ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                            : 'bg-white text-slate-600 border-stone-200 hover:bg-stone-50'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" /> {t(lang, 'modMode')}
                      </button>
                    )}
                  </div>
                </div>

                {qaModMode && isAdmin && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs text-amber-900 font-medium flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{t(lang, 'modBanner')}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
                  <div className="bg-white rounded-3xl border border-stone-200 p-4 space-y-1.5 shadow-sm">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {t(lang, 'selectSession')}
                    </label>
                    <select
                      value={qaSession}
                      onChange={(e) => setQaSession(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-rami-bg border border-stone-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-koha-600"
                    >
                      {sessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {qaExtra.dayLabel} {s.day} ({getHallName(s.hall)}) — {isTr ? s.titleTr : s.titleEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <form
                    onSubmit={(e) => void handleSubmitQa(e)}
                    className="bg-white rounded-3xl border border-stone-200 p-4 space-y-3 shadow-sm"
                  >
                    <textarea
                      rows={3}
                      required
                      maxLength={1000}
                      value={qaText}
                      onChange={(e) => setQaText(e.target.value)}
                      placeholder={t(lang, 'qaPlaceholder')}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-rami-bg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-koha-600 resize-none"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={qaAnon}
                          onChange={(e) => setQaAnon(e.target.checked)}
                          className="rounded border-stone-300 text-koha-600 focus:ring-koha-600"
                        />
                        <span>{t(lang, 'anonymousLabel')}</span>
                      </label>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold transition flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" /> {t(lang, 'sendQuestion')}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">
                    {filteredQuestions.length} {t(lang, 'questionsCount')}
                  </span>
                  <div className="flex items-center gap-1 bg-stone-200/70 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setQaSort('popular')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                        qaSort === 'popular'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      {t(lang, 'sortPopular')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQaSort('newest')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                        qaSort === 'newest'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      {t(lang, 'sortNewest')}
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {filteredQuestions.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-xs text-slate-500">
                      {t(lang, 'noQuestions')}
                    </div>
                  ) : (
                    filteredQuestions.map((qItem) => {
                      const upvoted = Boolean(authUser && qItem.voterIds.includes(authUser.uid));
                      const isMine = Boolean(authUser && qItem.authorId === authUser.uid);
                      return (
                        <div
                          key={qItem.id}
                          className={`bg-white rounded-2xl border ${
                            qItem.pinned
                              ? 'border-bosphorus-600 ring-1 ring-bosphorus-100'
                              : !qItem.approved
                              ? 'border-amber-300 bg-amber-50/30'
                              : 'border-stone-200'
                          } p-4 shadow-sm flex items-start gap-3`}
                        >
                          <button
                            type="button"
                            onClick={() => void handleUpvoteQa(qItem)}
                            className={`flex flex-col items-center justify-center min-w-[44px] py-2 rounded-xl border transition shrink-0 ${
                              upvoted
                                ? 'bg-koha-600 border-koha-600 text-white'
                                : isMine
                                ? 'bg-stone-100 border-stone-200 text-slate-400'
                                : 'bg-stone-50 border-stone-200 text-slate-600 hover:bg-stone-100'
                            }`}
                          >
                            <ChevronUp className="w-4 h-4" />
                            <span className="text-xs font-bold leading-none mt-0.5">
                              {qItem.votes}
                            </span>
                          </button>

                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-700">
                                {qItem.authorName}
                              </span>
                              {qItem.pinned && (
                                <span className="px-2 py-0.5 rounded-md bg-bosphorus-50 text-bosphorus-700 text-[10px] font-bold">
                                  📌 {t(lang, 'pinnedBadge')}
                                </span>
                              )}
                              {qItem.answered && (
                                <span className="px-2 py-0.5 rounded-md bg-koha-50 text-koha-700 text-[10px] font-bold">
                                  ✓ {t(lang, 'answeredBadge')}
                                </span>
                              )}
                              {!qItem.approved && (
                                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                                  {t(lang, 'pendingApproval')}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-slate-800 leading-relaxed">{qItem.text}</p>
                            <div className="pt-0.5">
                              <a
                                href={`https://translate.google.com/?sl=auto&tl=${lang}&text=${encodeURIComponent(qItem.text)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 hover:bg-stone-200 text-[10px] font-semibold text-slate-600 hover:text-slate-900 transition"
                              >
                                <Globe className="w-3 h-3 text-koha-600" />
                                {(QA_EXTRA_TEXT[lang] || QA_EXTRA_TEXT.en).translateBtn}
                              </a>
                            </div>
                            {qaModMode && isAdmin && (
                              <div className="pt-2 flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleModAction(qItem, 'approve')}
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                    qItem.approved
                                      ? 'bg-stone-100 text-slate-700'
                                      : 'bg-koha-600 text-white'
                                  }`}
                                >
                                  {qItem.approved ? 'Hide' : 'Approve'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleModAction(qItem, 'pin')}
                                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-bosphorus-50 text-bosphorus-700"
                                >
                                  {qItem.pinned ? 'Unpin' : 'Pin'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleModAction(qItem, 'answer')}
                                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-700"
                                >
                                  {qItem.answered ? 'Unmark Answered' : 'Mark Answered'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleModAction(qItem, 'delete')}
                                  className="p-1 rounded-lg bg-rose-50 text-rose-700"
                                  aria-label="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                </div>
                </div>
                <div id="photo-wall" className="pt-4 border-t border-stone-200">
                  <PhotoWallSection
                    lang={lang}
                    authUser={authUser}
                    authorNameDefault={badge?.name || authUser?.displayName || ''}
                    ensureSignedIn={() => ensureSignedIn()}
                    onNotify={pushToast}
                  />
                </div>
              </section>
            )}
            {/* DEDICATED CERTIFICATE MAIN PAGE */}
            {activeTab === 'certificate' && (() => {
              const cp = CERT_PAGE_TEXT[lang] || CERT_PAGE_TEXT.en;
              return (
              <section className="max-w-3xl mx-auto space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg md:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
                      <Award className="w-6 h-6 text-koha-600" />
                      <span>{cp.title}</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {cp.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyRouteCode(badge?.regId || '');
                      try {
                        window.history.replaceState(
                          null,
                          '',
                          badge?.regId ? `/verify?code=${encodeURIComponent(badge.regId)}` : '/verify'
                        );
                      } catch {
                        // ignore
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {cp.verifyBtn}
                  </button>
                </div>

                {!authUser || !badge ? (
                  <div className="bg-white rounded-3xl border border-stone-200 p-8 text-center shadow-sm space-y-4">
                    <div className="w-14 h-14 rounded-2xl bg-koha-50 text-koha-600 mx-auto flex items-center justify-center">
                      <Award className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-extrabold text-slate-900">
                        {cp.signInTitle}
                      </h3>
                      <p className="text-xs text-slate-500 max-w-md mx-auto">
                        {cp.signInDesc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void ensureSignedIn()}
                      className="px-5 py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm transition"
                    >
                      <LogIn className="w-4 h-4" />
                      {cp.signInBtn}
                    </button>
                  </div>
                ) : (
                  <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
                    <div className="bg-gradient-to-br from-koha-700 via-koha-600 to-bosphorus-700 p-6 text-white flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider">
                          KohaCon27 İstanbul • {badge.badgeCategory}
                        </span>
                        <h3 className="text-xl sm:text-2xl font-extrabold leading-tight">
                          {badge.name}
                        </h3>
                        <p className="text-xs text-koha-100">
                          {[badge.org, badge.country].filter(Boolean).join(' • ')}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-[10px] text-koha-100 uppercase font-bold">
                          {cp.codeLabel}
                        </p>
                        <p className="text-sm font-mono font-extrabold bg-black/20 px-3 py-1 rounded-xl mt-1">
                          {badge.regId}
                        </p>
                      </div>
                    </div>

                    <div className="p-6 space-y-5">
                      <div className="flex flex-wrap items-center gap-2">
                        {myCheckins.some((c) => c.checkinType === 'check-in') ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                            <CheckCircle2 className="w-4 h-4" />
                            {cp.confirmed}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                            <Clock className="w-4 h-4" />
                            {cp.preview}
                          </span>
                        )}
                        <a
                          href="https://kohacon27.ktb.gov.tr/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-stone-100 hover:bg-stone-200 text-slate-700 text-xs font-bold transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-koha-600" />
                          kohacon27.ktb.gov.tr
                        </a>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setCertificateOpen(true)}
                          className="py-3.5 px-4 rounded-2xl bg-koha-600 hover:bg-koha-700 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm transition"
                        >
                          <Award className="w-5 h-5" />
                          {cp.openBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('qr');
                            setCardSubTab('profile');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="py-3.5 px-4 rounded-2xl bg-stone-100 hover:bg-stone-200 text-slate-800 border border-stone-200 text-sm font-bold flex items-center justify-center gap-2 transition"
                        >
                          <Edit3 className="w-4 h-4 text-koha-600" />
                          {cp.editBtn}
                        </button>
                      </div>

                      <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-xs text-slate-600 space-y-1.5">
                        <p className="font-extrabold text-slate-800">
                          {cp.whatTitle}
                        </p>
                        <ul className="list-disc pl-5 space-y-1 text-[11px]">
                          <li>{cp.b1}</li>
                          <li>{cp.b2}</li>
                          <li>{cp.b3}</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </section>
              );
            })()}

            {/* MODULE 6: ADMIN CONSOLE */}
            {inAdminView && authUser && (
              <AdminDashboard
                lang={lang}
                adminUser={authUser}
                sessions={sessions}
                speakers={speakers}
                venues={venues}
                announcements={announcements}
                allBadges={allBadges}
                checkIns={checkIns}
                questions={questions}
                onBack={() => {
                  setActiveTab('schedule');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onNotify={pushToast}
                onRecordCheckIn={recordCheckIn}
                onQrDecoded={handleQrDecoded}
              />
            )}
          </>
        )}
      </main>

      {/* Compact Privacy / KVKK Footer */}
      {!inAdminView && (
        <footer className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-2 pb-28 md:pb-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
          <span>© 2027 KohaCon27 İstanbul</span>
          <span>•</span>
          <button
            type="button"
            onClick={() => setKvkkModalTab('notice')}
            className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-koha-600 transition"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-koha-600" />
            {ui.kvkkFooter}
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => {
              setVerifyRouteCode('');
              try {
                window.history.replaceState(null, '', '/verify');
              } catch {
                // ignore history errors
              }
            }}
            className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-koha-600 transition"
          >
            <Award className="w-3.5 h-3.5 text-koha-600" />
            {certText.verifyBtn}
          </button>
        </footer>
      )}

      {/* Meniscus Liquid Bottom Navigation Bar (mobile only; desktop uses sticky top nav) */}
      {!inAdminView && (
        <nav className="fixed bottom-0 inset-x-0 z-30 md:hidden pointer-events-none px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] flex justify-center">
          <div className="pointer-events-auto w-full max-w-[460px]">
            <MeniscusTabBar
              items={meniscusItems}
              value={activeNavIndex}
              onChange={(idx) => {
                const target = navItems[idx];
                if (target) {
                  setActiveTab(target.key);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              theme={isDark ? 'dark' : 'light'}
              height={66}
              stiffness={160}
              liquid={1}
              ariaLabel={ui.primaryNav}
            />
          </div>
        </nav>
      )}

      {/* Speaker Profile Modal */}
      {selectedSpeaker && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedSpeaker(null);
          }}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center pt-12 sm:pt-4 px-0 sm:px-4 pb-0 sm:pb-4"
        >
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[82dvh] sm:max-h-[88dvh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between shrink-0">
              <h3 className="font-bold text-slate-900">{t(lang, 'speakerProfile')}</h3>
              <button
                type="button"
                onClick={() => setSelectedSpeaker(null)}
                className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 transition shrink-0"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-16 h-16 rounded-2xl ${selectedSpeaker.color} text-white font-extrabold text-xl flex items-center justify-center shrink-0 shadow`}
                >
                  {selectedSpeaker.initials}
                </div>
                <div>
                  <h4 className="text-base font-extrabold text-slate-900">
                    {selectedSpeaker.name} {selectedSpeaker.flag}
                  </h4>
                  <p className="text-xs font-semibold text-koha-700">
                    {isTr ? selectedSpeaker.roleTr : selectedSpeaker.roleEn}
                  </p>
                  <p className="text-xs text-slate-500">{selectedSpeaker.org}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedSpeaker.tags.map((tg) => (
                  <span
                    key={tg}
                    className="px-2.5 py-1 rounded-full bg-bosphorus-50 text-bosphorus-700 text-[11px] font-semibold"
                  >
                    #{tg}
                  </span>
                ))}
              </div>
              <div className="bg-rami-bg rounded-2xl p-4 border border-stone-200">
                <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  {t(lang, 'bioLabel')}
                </h5>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {isTr ? selectedSpeaker.bioTr : selectedSpeaker.bioEn}
                </p>
              </div>
              <div className="space-y-2">
                <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t(lang, 'linkedSessions')}
                </h5>
                {sessions
                  .filter((s) => s.speakerIds.includes(selectedSpeaker.id))
                  .map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => {
                        setSelectedSpeaker(null);
                        setRateScore(5);
                        setRateComment('');
                        setDetailSession(s);
                      }}
                      className="w-full text-left p-3 rounded-2xl border border-stone-200 hover:border-koha-500 bg-white transition flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-koha-700">
                          {qaExtra.dayLabel} {s.day} • {s.time} • {getHallName(s.hall)}
                        </p>
                        <p className="text-sm font-bold text-slate-900 mt-0.5 truncate">
                          {isTr ? s.titleTr : s.titleEn}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-koha-600 shrink-0" />
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Announcements Modal */}
      {annModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setAnnModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center pt-12 sm:pt-4 px-0 sm:px-4 pb-0 sm:pb-4"
        >
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[82dvh] sm:max-h-[88dvh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <BellRing className="w-5 h-5 text-koha-600 shrink-0" />
                <h3 className="font-bold text-slate-900 truncate">{t(lang, 'annTitle')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setAnnModalOpen(false)}
                className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 transition shrink-0"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <a
                href="https://kohacon27.ktb.gov.tr/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-koha-600 to-bosphorus-600 text-white shadow-sm"
              >
                <div>
                  <p className="text-xs font-extrabold">kohacon27.ktb.gov.tr</p>
                  <p className="text-[11px] text-koha-100">{t(lang, 'officialSite')} • KYGM</p>
                </div>
                <ExternalLink className="w-4 h-4" />
              </a>

              <div className="bg-koha-50 border border-koha-100 rounded-2xl p-3.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-koha-700">{t(lang, 'testNotifTitle')}</p>
                  <p className="text-[11px] text-slate-600">{t(lang, 'testNotifDesc')}</p>
                </div>
                <button
                  type="button"
                  onClick={handleTestNotification}
                  className="shrink-0 px-3 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold transition"
                >
                  {t(lang, 'testBtn')}
                </button>
              </div>

              {isAdmin && (
                <div className="border border-stone-200 rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setAdminAnnOpen((v) => !v)}
                    className="w-full px-3.5 py-2.5 bg-rami-bg flex items-center justify-between text-xs font-bold text-slate-700"
                  >
                    <span>{t(lang, 'adminPostToggle')}</span>
                    {adminAnnOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                  {adminAnnOpen && (
                    <form
                      onSubmit={(e) => void handlePostAnnouncement(e)}
                      className="p-3.5 bg-white space-y-2.5 border-t border-stone-200"
                    >
                      <input
                        type="text"
                        required
                        maxLength={200}
                        value={newAnnTitle}
                        onChange={(e) => setNewAnnTitle(e.target.value)}
                        placeholder="Title / Başlık"
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-600"
                      />
                      <textarea
                        rows={2}
                        required
                        maxLength={2000}
                        value={newAnnBody}
                        onChange={(e) => setNewAnnBody(e.target.value)}
                        placeholder="Message / Duyuru metni"
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-600 resize-none"
                      />
                      <button
                        type="submit"
                        className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                      >
                        {t(lang, 'publishBtn')}
                      </button>
                    </form>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t(lang, 'allAnnouncements')}
                </h4>
                {isAdmin && announcements.length > 0 && (
                  <p className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2 flex items-center gap-1.5">
                    <Send className="w-3 h-3 shrink-0" />
                    <span>{t(lang, 'resendHintAdmin')}</span>
                  </p>
                )}
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    {...(isAdmin
                      ? {
                          role: 'button',
                          tabIndex: 0,
                          'aria-label': `${t(lang, 'resendNotifBtn')}: ${isTr ? a.titleTr : a.titleEn}`,
                          onClick: () => void resendAdminNotification(a),
                          onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              void resendAdminNotification(a);
                            }
                          },
                        }
                      : {})}
                    className={`p-3.5 rounded-2xl border border-stone-200 bg-white space-y-1 ${
                      isAdmin
                        ? 'cursor-pointer hover:border-rose-300 hover:bg-rose-50/30 transition'
                        : ''
                    } ${resendingAnnId === a.id ? 'opacity-60 pointer-events-none' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h5 className="text-sm font-bold text-slate-900">
                        {isTr ? a.titleTr : a.titleEn}
                      </h5>
                      <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                        {a.timeLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {isTr ? a.bodyTr : a.bodyEn}
                    </p>
                    {isAdmin && (
                      <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                        <Send className="w-3 h-3" />
                        {resendingAnnId === a.id ? t(lang, 'resendingNotif') : t(lang, 'resendNotifBtn')}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PWA Install Modal */}
      {pwaModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <img
                src="/kohacon27-header-logo.png"
                alt="KohaCon27 İstanbul"
                className="h-10 w-auto object-contain block dark:hidden"
              />
              <img
                src="/kohacon27-header-logo-dark.png"
                alt="KohaCon27 İstanbul"
                className="h-10 w-auto object-contain hidden dark:block"
              />
              <button
                type="button"
                onClick={() => setPwaModalOpen(false)}
                className="p-2 rounded-xl bg-stone-100 text-slate-600 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">{t(lang, 'pwaTitle')}</h3>
              <p className="text-xs text-slate-600 mt-1">{t(lang, 'pwaDesc')}</p>
            </div>
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-[11px] font-bold leading-relaxed flex items-start gap-2">
              <BellRing className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{t(lang, 'pwaNotifPitch')}</span>
            </div>
            <ul className="text-[11px] text-slate-700 space-y-1 list-disc pl-4">
              <li>{t(lang, 'pwaBenefit1')}</li>
              <li>{t(lang, 'pwaBenefit2')}</li>
              <li>{t(lang, 'pwaBenefit3')}</li>
            </ul>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-koha-50 border border-koha-100 text-koha-700 text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-koha-600" /> {t(lang, 'pwaReady')}
            </div>
            {installPrompt ? (
              <button
                type="button"
                onClick={() => void handleTriggerInstall()}
                className="w-full py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 text-white font-bold text-xs transition"
              >
                {t(lang, 'installNowBtn')}
              </button>
            ) : (
              <div className="space-y-2 text-xs text-slate-700 bg-rami-bg p-3.5 rounded-2xl border border-stone-200">
                {isStandalone && (
                  <p className="font-bold text-koha-700">
                    {isTr
                      ? 'Uygulama bu cihazda kurulu görünüyor. Yeni kırmızı logolu sürüm için eski ikonu kaldırıp tarayıcıdan tekrar yükleyebilirsiniz.'
                      : 'The app is already installed. To switch to the new red-logo version, remove the old icon and install again from your browser.'}
                  </p>
                )}
                <p>
                  <strong>iOS (Safari):</strong> <em>Share</em> →{' '}
                  <em>&quot;Add to Home Screen / Ana Ekrana Ekle&quot;</em>.
                </p>
                <p>
                  <strong>Android (Chrome):</strong> <em>⋮ Menu</em> →{' '}
                  <em>&quot;Install App / Uygulamayı Yükle&quot;</em>.
                </p>
                <p>
                  <strong>{isTr ? 'Masaüstü (Chrome / Edge):' : 'Desktop (Chrome / Edge):'}</strong>{' '}
                  {isTr
                    ? 'Adres çubuğundaki "Yükle" simgesine tıklayın.'
                    : 'Click the "Install" icon in the address bar.'}
                </p>
                <p className="text-[11px] text-slate-500 pt-1">
                  {isTr
                    ? 'İpucu: Daha önce yeşil K2 logolu sürüm indirildiyse ana ekrandaki eski ikonu kaldırıp tekrar yüklemeniz yeni kırmızı simgenin hemen görünmesini sağlar.'
                    : 'Tip: If you previously installed the old green K2 icon, remove it and reinstall to see the new red icon immediately.'}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setPwaModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 text-white font-bold text-xs transition"
            >
              {installPrompt ? (isTr ? 'Daha Sonra' : 'Maybe Later') : t(lang, 'understood')}
            </button>
          </div>
        </div>
      )}

      {/* Admin Quick Send Notification Modal */}
      {isAdmin && sendNotifModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {t(lang, 'sendNotifModalTitle')}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    {t(lang, 'sendNotifModalDesc')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSendNotifModalOpen(false)}
                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-600 shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSendNotifModal(e)} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {t(lang, 'notifTitleTr')} *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={sendNotifTitleTr}
                  onChange={(e) => setSendNotifTitleTr(e.target.value)}
                  placeholder="Örn: Salon F2 oturumu 10 dk içinde başlıyor"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {t(lang, 'notifTitleEn')}
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={sendNotifTitleEn}
                  onChange={(e) => setSendNotifTitleEn(e.target.value)}
                  placeholder="Optional English title"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {t(lang, 'notifBodyTr')} *
                </label>
                <textarea
                  required
                  rows={3}
                  maxLength={600}
                  value={sendNotifBodyTr}
                  onChange={(e) => setSendNotifBodyTr(e.target.value)}
                  placeholder="Katılımcılara gönderilecek duyuru metni..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 resize-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {t(lang, 'notifBodyEn')}
                </label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={sendNotifBodyEn}
                  onChange={(e) => setSendNotifBodyEn(e.target.value)}
                  placeholder="Optional English message"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 resize-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={sendNotifTargetTab}
                  onChange={(e) => setSendNotifTargetTab(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
                >
                  <option value="">{isTr ? 'Hedef Ekran: Duyurular' : 'Target: Alerts (default)'}</option>
                  <option value="schedule">{isTr ? 'Program Sekmesi' : 'Schedule Tab'}</option>
                  <option value="speakers">{isTr ? 'Konuşmacılar Sekmesi' : 'Speakers Tab'}</option>
                  <option value="qa">{isTr ? 'Soru-Cevap Sekmesi' : 'Q&A Tab'}</option>
                  <option value="map">{isTr ? 'Harita & Rehber' : 'Map & Guide'}</option>
                  <option value="qr">{isTr ? 'QR & Yaka Kartı' : 'QR & Badge'}</option>
                  <option value="certificate">{isTr ? 'Sertifika Sekmesi' : 'Certificate Tab'}</option>
                </select>
                {sendNotifTargetTab === 'schedule' && (
                  <select
                    value={sendNotifTargetSessionId}
                    onChange={(e) => setSendNotifTargetSessionId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
                  >
                    <option value="">{isTr ? 'Tüm Program' : 'All Schedule'}</option>
                    {sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.time} — {isTr ? s.titleTr : s.titleEn}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSendNotifModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 font-bold text-xs transition"
                >
                  {t(lang, 'cancelBtn')}
                </button>
                <button
                  type="submit"
                  disabled={sendNotifBusy}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold text-xs transition flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendNotifBusy ? t(lang, 'pushWorking') : t(lang, 'sendNotifSubmit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Inline Session Add / Edit Modal */}
      {isAdmin && sessionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-koha-50 text-koha-700 flex items-center justify-center shrink-0">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {editingSessionId ? t(lang, 'sessionModalEdit') : t(lang, 'sessionModalNew')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSessionModalOpen(false)}
                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-600 shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveSessionModal(e)} className="space-y-3">
              {!editingSessionId && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isTr ? 'Oturum Kodu (opsiyonel)' : 'Session Slug (optional)'}
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={sesId}
                    onChange={(e) => setSesId(e.target.value)}
                    placeholder="otomatik-olusturulur"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isTr ? 'Gün' : 'Day'}
                  </label>
                  <select
                    value={sesDay}
                    onChange={(e) => setSesDay(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-stone-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                  >
                    {DAYS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {isTr ? `${d.dateTr} (${d.labelTr})` : `${d.dateEn} (${d.labelEn})`}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isTr ? 'Saat' : 'Time'} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={sesTime}
                    onChange={(e) => setSesTime(e.target.value)}
                    placeholder="10:00 – 11:00"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isTr ? 'Salon' : 'Hall'}
                </label>
                <select
                  value={sesHall}
                  onChange={(e) => setSesHall(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-stone-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                >
                  {HALL_CHOICES.map((h) => (
                    <option key={h.id} value={h.id}>
                      {isTr ? h.tr : h.en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isTr ? 'Oturum Başlığı (TR)' : 'Session Title (TR)'} *
                </label>
                <input
                  type="text"
                  required
                  maxLength={240}
                  value={sesTitleTr}
                  onChange={(e) => setSesTitleTr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isTr ? 'Oturum Başlığı (EN — opsiyonel)' : 'Session Title (EN — optional)'}
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={sesTitleEn}
                  onChange={(e) => setSesTitleEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isTr ? 'Açıklama (TR)' : 'Description (TR)'}
                </label>
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={sesDescTr}
                  onChange={(e) => setSesDescTr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isTr ? 'Açıklama (EN — opsiyonel)' : 'Description (EN — optional)'}
                </label>
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={sesDescEn}
                  onChange={(e) => setSesDescEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  {isTr ? 'Konuşmacılar' : 'Speakers'} ({sesSpeakerIds.length})
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-xl bg-stone-50 border border-stone-200">
                  {speakers.map((sp) => {
                    const selected = sesSpeakerIds.includes(sp.id);
                    return (
                      <button
                        type="button"
                        key={sp.id}
                        onClick={() =>
                          setSesSpeakerIds((prev) =>
                            prev.includes(sp.id)
                              ? prev.filter((id) => id !== sp.id)
                              : prev.length < 10
                              ? [...prev, sp.id]
                              : prev
                          )
                        }
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                          selected
                            ? 'bg-koha-600 text-white border-koha-600'
                            : 'bg-white text-slate-600 border-stone-200 hover:border-koha-400'
                        }`}
                      >
                        {sp.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sesLive}
                  onChange={(e) => setSesLive(e.target.checked)}
                  className="rounded border-stone-300 text-rose-600 focus:ring-rose-500"
                />
                <span>{isTr ? 'Bu oturumu CANLI olarak işaretle' : 'Mark this session as LIVE'}</span>
              </label>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSessionModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 font-bold text-xs transition"
                >
                  {t(lang, 'cancelBtn')}
                </button>
                <button
                  type="submit"
                  disabled={sesBusy}
                  className="flex-1 py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 disabled:opacity-60 text-white font-bold text-xs transition"
                >
                  {sesBusy ? t(lang, 'pushWorking') : t(lang, 'saveBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Multi-Method Attendee Sign-In Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md md:max-w-3xl rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] md:grid md:grid-cols-12">
            {/* Desktop Left Branded Panel */}
            <div className="hidden md:flex md:col-span-5 bg-gradient-to-br from-koha-700 via-koha-600 to-bosphorus-700 text-white p-6 flex-col justify-between">
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="light-surface bg-white/95 rounded-2xl px-3 py-2 shadow-sm w-fit">
                    <img
                      src="/kohacon27-header-logo.png"
                      alt="KohaCon27 İstanbul"
                      className="h-11 w-auto object-contain"
                    />
                  </div>
                  <p className="text-[11px] text-white/85">{t(lang, 'subtitle')}</p>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                      <CalendarDays className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">
                        {isTr ? 'Kişisel Programım' : 'Personal Schedule'}
                      </p>
                      <p className="text-[11px] text-white/80 leading-snug">
                        {isTr
                          ? 'Oturumları yıldızlayıp tüm cihazlarınızda senkronize edin.'
                          : 'Bookmark sessions and sync them across devices.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                      <QrCode className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">
                        {isTr ? 'Dijital QR Yaka Kartı' : 'Digital QR Badge'}
                      </p>
                      <p className="text-[11px] text-white/80 leading-snug">
                        {isTr
                          ? 'Rami Kütüphanesi girişlerinde hızlı check-in yapın.'
                          : 'Fast check-in and kit pickup at Rami Library.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                      <BellRing className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">
                        {isTr ? 'Canlı Bildirimler' : 'Live Conference Alerts'}
                      </p>
                      <p className="text-[11px] text-white/80 leading-snug">
                        {isTr
                          ? 'Önemli duyurular ve salon güncellemeleri anında gelsin.'
                          : 'Instant announcements and schedule updates.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-white/20 text-[11px] text-white/85 leading-relaxed">
                {isTr
                  ? 'Gmail zorunlu değildir. Kurumsal (.gov.tr, .edu.tr), kişisel e-posta veya misafir girişi ile hemen başlayabilirsiniz.'
                  : 'No Gmail required. Sign in with any work/personal email or continue as a guest right away.'}
              </div>
            </div>

            {/* Right Form Panel */}
            <div className="md:col-span-7 p-5 md:p-6 space-y-4 overflow-y-auto max-h-[92vh]">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-koha-50 text-koha-700 flex items-center justify-center shrink-0">
                  <LogIn className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {t(lang, 'authModalTitle')}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    {t(lang, 'authModalSubtitle')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => completeAuthModal(null)}
                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-600 shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleDirectGoogleSignIn()}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-xs shadow-sm transition flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>{t(lang, 'gmailCardBtn')}</span>
            </button>

            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span className="h-px flex-1 bg-stone-200" />
              <span>{isTr ? 'veya Gmail olmadan giriş yapın' : 'or continue without Gmail'}</span>
              <span className="h-px flex-1 bg-stone-200" />
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-stone-100">
              {(
                [
                  { id: 'email-login', label: t(lang, 'authTabEmailLogin') },
                  { id: 'email-register', label: t(lang, 'authTabEmailRegister') },
                  { id: 'guest', label: t(lang, 'authTabGuest') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setAuthModalTab(tab.id);
                    setAuthError('');
                  }}
                  className={`py-2 px-1 rounded-xl text-[11px] font-bold transition ${
                    authModalTab === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold leading-snug"
              >
                {authError}
              </div>
            )}

            {authModalTab === 'email-login' && (
              <form onSubmit={(e) => void handleEmailAuthSubmit(e)} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isTr ? 'E-posta Adresi' : 'Email Address'}
                  </label>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="ad.soyad@kurum.gov.tr"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-700">
                      {isTr ? 'Şifre' : 'Password'}
                    </label>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void handlePasswordReset()}
                      className="text-[11px] font-bold text-koha-600 hover:text-koha-700"
                    >
                      {isTr ? 'Şifremi Unuttum' : 'Forgot Password?'}
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 disabled:opacity-60 text-white font-bold text-xs transition"
                >
                  {authBusy
                    ? t(lang, 'pushWorking')
                    : isTr
                    ? 'E-posta ile Giriş Yap'
                    : 'Sign In with Email'}
                </button>
              </form>
            )}

            {authModalTab === 'email-register' && (
              <form onSubmit={(e) => void handleEmailAuthSubmit(e)} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isTr ? 'Ad Soyad' : 'Full Name'} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder={isTr ? 'Örn: Ayşe Yılmaz' : 'e.g. Jane Doe'}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isTr ? 'Kurum / Kütüphane (opsiyonel)' : 'Organization / Library (optional)'}
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={authOrg}
                    onChange={(e) => setAuthOrg(e.target.value)}
                    placeholder={isTr ? 'Örn: Rami Kütüphanesi' : 'e.g. Rami Library'}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isTr ? 'E-posta Adresi' : 'Email Address'} *
                  </label>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="ad.soyad@kurum.gov.tr"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isTr ? 'Şifre (en az 6 karakter)' : 'Password (min 6 characters)'} *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 disabled:opacity-60 text-white font-bold text-xs transition"
                >
                  {authBusy
                    ? t(lang, 'pushWorking')
                    : isTr
                    ? 'Hesap Oluştur & Giriş Yap'
                    : 'Create Account & Sign In'}
                </button>
              </form>
            )}

            {authModalTab === 'guest' && (
              <form onSubmit={(e) => void handleGuestAuthSubmit(e)} className="space-y-3">
                <p className="text-[11px] text-slate-600 leading-relaxed bg-stone-50 border border-stone-200 rounded-xl p-2.5">
                  {isTr
                    ? 'E-posta adresi gerekmeden dijital QR yaka kartınızı oluşturabilir, programınızı kaydedebilir ve bildirimleri alabilirsiniz.'
                    : 'Create your digital QR badge, save your schedule, and receive conference alerts without needing an email address.'}
                </p>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isTr ? 'Ad Soyad' : 'Full Name'} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder={isTr ? 'Örn: Mehmet Demir' : 'e.g. Alex Taylor'}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isTr ? 'Kurum / Kütüphane (opsiyonel)' : 'Organization / Library (optional)'}
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={authOrg}
                    onChange={(e) => setAuthOrg(e.target.value)}
                    placeholder={isTr ? 'Örn: Üniversite Kütüphanesi' : 'e.g. City Library'}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-koha-500/30 focus:border-koha-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-2.5 rounded-xl bg-bosphorus-600 hover:bg-bosphorus-700 disabled:opacity-60 text-white font-bold text-xs transition"
                >
                  {authBusy
                    ? t(lang, 'pushWorking')
                    : isTr
                    ? 'Misafir Olarak Devam Et'
                    : 'Continue as Guest'}
                </button>
              </form>
            )}
            </div>
          </div>
        </div>
      )}

      {/* Default-ON Welcome Notification Popup */}
      {authUser && notifWelcomeModalOpen && (
        <div className="fixed inset-0 z-[55] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-6 space-y-4 text-center">
            <div className="flex flex-col items-center gap-2">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-sm">
                <BellRing className="w-7 h-7" />
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider">
                {!notifEnabled
                  ? t(lang, 'notifOffBtn')
                  : pushSubscribed
                  ? isTr
                    ? 'Cihaz Bildirimi: Açık'
                    : 'Device Alerts: On'
                  : isTr
                  ? 'Varsayılan: Açık'
                  : 'Default: On'}
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-extrabold text-slate-900">
                {t(lang, 'notifWelcomeTitle')}
              </h3>
              <div className="p-3.5 rounded-2xl bg-koha-50 border border-koha-200 text-koha-900 text-xs font-bold leading-relaxed">
                {t(lang, 'notifWelcomeNotice')}
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {t(lang, 'notifWelcomeSub')}
              </p>
              {typeof navigator !== 'undefined' &&
                /iPhone|iPad|iPod/i.test(navigator.userAgent) &&
                !('PushManager' in window) && (
                  <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2 leading-snug">
                    {isTr
                      ? 'iPhone / iPad cihazlarda arka plan bildirimleri için Safari Paylaş → "Ana Ekrana Ekle" seçeneğiyle uygulamayı kurmanız yeterlidir.'
                      : 'On iPhone / iPad, add the app to your Home Screen via Safari Share for background alerts.'}
                  </p>
                )}
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={pushBusy}
                onClick={() => void handleConfirmWelcomeNotifications()}
                className="w-full py-2.5 px-4 rounded-xl bg-koha-600 hover:bg-koha-700 disabled:opacity-60 text-white font-bold text-xs shadow-sm transition flex items-center justify-center gap-2"
              >
                <Bell className="w-4 h-4 shrink-0" />
                <span>
                  {pushBusy
                    ? t(lang, 'pushWorking')
                    : 'Notification' in window && Notification.permission === 'granted'
                    ? t(lang, 'notifWelcomeKeepOnBtn')
                    : t(lang, 'notifWelcomeConfirmBtn')}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={() => {
                    showImmediateWelcomeNotification(lang);
                    pushToast(t(lang, 'notifWelcomeNotice'), 'success');
                  }}
                  className="py-2 px-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 font-bold text-[11px] transition"
                >
                  {t(lang, 'notifTestSendBtn')}
                </button>
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={() => void handleMuteNotifications()}
                  className="py-2 px-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] transition"
                >
                  {t(lang, 'notifMuteBtn')}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  localStorage.setItem(`kc27_notif_welcome_${authUser.uid}`, '1');
                  setNotifWelcomeModalOpen(false);
                }}
                className="text-[11px] font-semibold text-slate-400 hover:text-slate-600 pt-1"
              >
                {isTr ? 'Şimdilik Kapat' : 'Close for now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session Detail & Rating Modal */}
      {detailSession && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetailSession(null);
          }}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center pt-12 sm:pt-4 px-0 sm:px-4 pb-0 sm:pb-4"
        >
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[82dvh] sm:max-h-[88dvh] flex flex-col">
            <div className="px-5 py-4 border-b border-stone-200 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span className="px-2 py-0.5 rounded-md bg-stone-100 text-slate-700 text-[10px] font-bold">
                    {qaExtra.dayLabel} {detailSession.day} • {detailSession.time}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-bosphorus-50 text-bosphorus-700 text-[10px] font-bold">
                    {getHallName(detailSession.hall)}
                  </span>
                  {sessionRatings[detailSession.id] && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                      ★ {sessionRatings[detailSession.id].avg} ({sessionRatings[detailSession.id].count})
                    </span>
                  )}
                </div>
                <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                  {isTr ? detailSession.titleTr : detailSession.titleEn}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailSession(null)}
                className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 shrink-0"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {isTr ? detailSession.descTr : detailSession.descEn}
              </p>

              {(detailSession.slidesUrl || detailSession.recordingUrl) && (
                <div className="flex flex-wrap gap-2">
                  {detailSession.slidesUrl && (
                    <a
                      href={detailSession.slidesUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-koha-50 border border-koha-200 text-koha-700 text-xs font-bold hover:bg-koha-100 transition"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {isTr ? 'Sunumu Aç' : 'Open Slides'}
                    </a>
                  )}
                  {detailSession.recordingUrl && (
                    <a
                      href={detailSession.recordingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-100 transition"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      {isTr ? 'Kaydı İzle' : 'Watch Recording'}
                    </a>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    downloadSessionsIcs([detailSession], lang, speakers, `${detailSession.id}.ics`);
                    pushToast(
                      isTr ? 'Oturum takvime (.ics) indirildi.' : 'Downloaded .ics file.',
                      'success'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-800 text-xs font-bold transition"
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-koha-600" />
                  {isTr ? 'Takvime Ekle (.ics)' : 'Add to Calendar (.ics)'}
                </button>
                <a
                  href={getGoogleCalendarUrl(detailSession, lang)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-800 text-xs font-bold transition"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-koha-600" />
                  Google Calendar
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const sid = detailSession.id;
                    setDetailSession(null);
                    setQaSession(sid);
                    setActiveTab('qa');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold transition"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  {t(lang, 'askQa')}
                </button>
              </div>

              <form
                onSubmit={(e) => void handleRateSession(e)}
                className="p-3.5 rounded-2xl bg-rami-bg border border-stone-200 space-y-2.5"
              >
                <p className="text-xs font-extrabold text-slate-900">
                  {isTr ? 'Oturumu Değerlendir' : 'Rate this Session'}
                </p>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRateScore(star)}
                      className={`p-1.5 rounded-lg transition ${
                        star <= rateScore
                          ? 'text-amber-500 bg-amber-50'
                          : 'text-slate-400 hover:text-amber-400'
                      }`}
                      aria-label={`${star} stars`}
                    >
                      <Star className={`w-5 h-5 ${star <= rateScore ? 'fill-current' : ''}`} />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-slate-600 ml-1">{rateScore}/5</span>
                </div>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={rateComment}
                  onChange={(e) => setRateComment(e.target.value)}
                  placeholder={isTr ? 'Kısa geri bildiriminiz (opsiyonel)...' : 'Short feedback (optional)...'}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs resize-none"
                />
                <button
                  type="submit"
                  disabled={rateBusy}
                  className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold transition"
                >
                  {rateBusy
                    ? t(lang, 'pushWorking')
                    : isTr
                    ? 'Puanı Gönder'
                    : 'Submit Rating'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {kioskMode && (
        <KioskView
          sessions={sessions}
          speakers={speakers}
          onExit={() => {
            setKioskMode(false);
            try {
              if (window.location.pathname.replace(/\/+$/, '') === '/kiosk') {
                window.history.replaceState(null, '', '/');
              }
            } catch {
              // ignore history errors
            }
          }}
        />
      )}

      {verifyRouteCode !== null && (
        <div className="fixed inset-0 z-[92] overflow-y-auto bg-rami-bg">
          <VerifyCertificateView
            initialCode={verifyRouteCode}
            onBack={() => {
              setVerifyRouteCode(null);
              try {
                if (window.location.pathname.startsWith('/verify')) {
                  window.history.replaceState(null, '', '/');
                }
              } catch {
                // ignore history errors
              }
            }}
          />
        </div>
      )}

      {certificateOpen && badge && (
        <CertificateModal
          badge={badge}
          lang={lang}
          hasCheckIn={myCheckins.some((c) => c.checkinType === 'check-in')}
          onClose={() => setCertificateOpen(false)}
        />
      )}

      {lunchQrFullOpen && badge && (
        <div
          onClick={() => setLunchQrFullOpen(false)}
          className="light-surface fixed inset-0 z-[95] flex flex-col items-center justify-between px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center overflow-hidden"
          style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
        >
          <div className="w-full flex items-center justify-between gap-2 px-1 shrink-0" onClick={(e) => e.stopPropagation()}>
            <div className="text-left min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-koha-600">
                {isTr ? 'Öğle Yemeği QR Kartı' : 'Daily Lunch QR Pass'}
              </p>
              <h3 className="text-sm font-extrabold text-slate-900 truncate">{badge.name}</h3>
            </div>
            <button
              type="button"
              onClick={() => setLunchQrFullOpen(false)}
              className="p-2.5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-slate-800 shadow-sm shrink-0"
              aria-label={isTr ? 'Kapat' : 'Close'}
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div
            className="flex-1 min-h-0 flex items-center justify-center w-full p-1"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="aspect-square flex items-center justify-center"
              style={{
                width: 'min(92vw, 66dvh)',
                height: 'min(92vw, 66dvh)',
                maxWidth: '100%',
                maxHeight: '100%',
              }}
            >
              <canvas
                ref={lunchQrFullCanvasRef}
                className="block max-w-full max-h-full"
                style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
              />
            </div>
          </div>

          <div className="w-full flex flex-col items-center gap-2 shrink-0 px-1" onClick={(e) => e.stopPropagation()}>
            <p className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] sm:text-[11px] font-semibold leading-snug">
              <Sun className="w-3.5 h-3.5 shrink-0" />
              {isTr
                ? 'Tarayıcı kısıtı nedeniyle parlaklığı cihaz ayarından en yükseğe alın.'
                : 'Due to browser limits, raise screen brightness manually for fastest scan.'}
            </p>
            <p className="text-xs font-mono font-bold text-slate-700">{badge.regId}</p>
          </div>
        </div>
      )}

      {kvkkModalTab && (
        <KvkkModal
          lang={lang}
          user={authUser}
          initialTab={kvkkModalTab}
          onClose={() => setKvkkModalTab(null)}
          onNotify={pushToast}
          onDataDeleted={() => {
            setVcardResetKey((k) => k + 1);
            setPushSubscribed(false);
            setNotifEnabled(false);
            notifEnabledRef.current = false;
            if (authUser) {
              try {
                localStorage.setItem(`kc27_notif_optout_${authUser.uid}`, '1');
                localStorage.removeItem(`kc27_push_sync_${authUser.uid}`);
              } catch {
                // ignore storage errors
              }
            }
            if ('serviceWorker' in navigator && 'PushManager' in window) {
              void getReadyServiceWorker(3000)
                .then((reg) => reg?.pushManager.getSubscription())
                .then((sub) => sub?.unsubscribe())
                .catch(() => {});
            }
          }}
        />
      )}

      {/* Toasts */}
      <div className="fixed top-16 md:top-20 left-1/2 -translate-x-1/2 md:left-auto md:right-6 md:translate-x-0 z-[60] w-[90%] max-w-sm pointer-events-none space-y-2">
        {toasts.map((toast) => {
          const bg =
            toast.tone === 'success'
              ? 'bg-koha-600'
              : toast.tone === 'warning'
              ? 'bg-amber-600'
              : 'bg-slate-900';
          return (
            <div
              key={toast.id}
              className={`${bg} text-white px-4 py-3 rounded-2xl shadow-lg text-xs font-semibold transition-all`}
            >
              {toast.message}
            </div>
          );
        })}
      </div>
    </div>
  );
}
