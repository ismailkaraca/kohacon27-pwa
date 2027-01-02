import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  MapPin,
  MessageSquare,
  Package,
  Pin,
  Plus,
  QrCode,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DAYS, HALLS } from '../data/seedData';
import { QrCameraScanner } from './QrCameraScanner';
import { AdminCommunityTab } from './AdminCommunityTab';
import type {
  AnnouncementItem,
  AttendeeBadge,
  BadgeCategory,
  CheckInLog,
  CheckinType,
  Lang,
  QaQuestion,
  SessionItem,
  SpeakerItem,
  VenueZoneItem,
} from '../types';

type AdminSection =
  | 'overview'
  | 'sessions'
  | 'speakers'
  | 'attendees'
  | 'qa'
  | 'announcements'
  | 'venues'
  | 'community';

interface AdminOverviewData {
  totalFavorites: number;
  favoritesBySession: Record<string, number>;
  pushSubscribersCount?: number;
}

interface AdminDashboardProps {
  lang: Lang;
  adminUser: User;
  sessions: SessionItem[];
  speakers: SpeakerItem[];
  venues: VenueZoneItem[];
  announcements: AnnouncementItem[];
  allBadges: AttendeeBadge[];
  checkIns: CheckInLog[];
  questions: QaQuestion[];
  onBack: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
  onRecordCheckIn: (
    targetBadge: AttendeeBadge | null,
    fallbackRegId: string,
    mode: CheckinType
  ) => Promise<void>;
  onQrDecoded: (rawText: string) => void;
}

const COLOR_OPTIONS = [
  { value: 'bg-koha-600', label: 'Koha Yeşil' },
  { value: 'bg-bosphorus-600', label: 'Boğaz Turkuaz' },
  { value: 'bg-emerald-700', label: 'Zümrüt' },
  { value: 'bg-slate-700', label: 'Koyu Gri' },
  { value: 'bg-amber-600', label: 'Kehribar' },
  { value: 'bg-indigo-600', label: 'İndigo' },
  { value: 'bg-rose-600', label: 'Bordo' },
];

const HALL_CHOICES = HALLS.filter((h) => h.id !== 'ALL');

function slugifyId(input: string, prefix: string): string {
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
  return cleaned || `${prefix}-${Date.now().toString(36)}`;
}

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

function csvCell(val: unknown): string {
  const str = String(val ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, headers: string[], rows: unknown[][]) {
  const content = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join(
    '\r\n'
  );
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function nowTimeLabel(): string {
  return new Date().toTimeString().slice(0, 5);
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  lang,
  adminUser,
  sessions,
  speakers,
  venues,
  announcements,
  allBadges,
  checkIns,
  questions,
  onBack,
  onNotify,
  onRecordCheckIn,
  onQrDecoded,
}) => {
  const isTr = lang === 'tr';
  const [section, setSection] = useState<AdminSection>('overview');
  const [overview, setOverview] = useState<AdminOverviewData>({
    totalFavorites: 0,
    favoritesBySession: {},
    pushSubscribersCount: 0,
  });
  const [overviewLoading, setOverviewLoading] = useState(false);
  const sessionFormRef = useRef<HTMLFormElement | null>(null);

  // Session editor state
  const [sessionFilterDay, setSessionFilterDay] = useState<number>(0);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [sesId, setSesId] = useState('');
  const [sesDay, setSesDay] = useState(1);
  const [sesTime, setSesTime] = useState('10:00 – 11:00');
  const [sesHall, setSesHall] = useState('F1 Main Auditorium');
  const [sesLive, setSesLive] = useState(false);
  const [sesSpeakerIds, setSesSpeakerIds] = useState<string[]>([]);
  const [sesTitleTr, setSesTitleTr] = useState('');
  const [sesTitleEn, setSesTitleEn] = useState('');
  const [sesDescTr, setSesDescTr] = useState('');
  const [sesDescEn, setSesDescEn] = useState('');
  const [sesSlidesUrl, setSesSlidesUrl] = useState('');
  const [sesRecordingUrl, setSesRecordingUrl] = useState('');

  // Speaker editor state
  const [speakerQuery, setSpeakerQuery] = useState('');
  const [editingSpeakerId, setEditingSpeakerId] = useState<string | null>(null);
  const [showSpeakerForm, setShowSpeakerForm] = useState(false);
  const [speakerBusy, setSpeakerBusy] = useState(false);
  const [spkId, setSpkId] = useState('');
  const [spkName, setSpkName] = useState('');
  const [spkInitials, setSpkInitials] = useState('');
  const [spkColor, setSpkColor] = useState('bg-koha-600');
  const [spkOrg, setSpkOrg] = useState('');
  const [spkCountry, setSpkCountry] = useState('TR');
  const [spkFlag, setSpkFlag] = useState('🇹🇷');
  const [spkRoleTr, setSpkRoleTr] = useState('');
  const [spkRoleEn, setSpkRoleEn] = useState('');
  const [spkTags, setSpkTags] = useState('');
  const [spkBioTr, setSpkBioTr] = useState('');
  const [spkBioEn, setSpkBioEn] = useState('');

  // Attendee & Check-in state
  const [attendeeQuery, setAttendeeQuery] = useState('');
  const [attendeeCatFilter, setAttendeeCatFilter] = useState<'ALL' | BadgeCategory>('ALL');
  const [attendeeStatusFilter, setAttendeeStatusFilter] = useState<
    'ALL' | 'CHECKED_IN' | 'NOT_CHECKED_IN' | 'KIT'
  >('ALL');
  const [showScanner, setShowScanner] = useState(false);
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestOrg, setGuestOrg] = useState('');
  const [guestCountry, setGuestCountry] = useState('Türkiye');
  const [guestCategory, setGuestCategory] = useState<BadgeCategory>('Attendee');
  const [editingBadge, setEditingBadge] = useState<AttendeeBadge | null>(null);
  const [editBadgeName, setEditBadgeName] = useState('');
  const [editBadgeOrg, setEditBadgeOrg] = useState('');
  const [editBadgeCountry, setEditBadgeCountry] = useState('');
  const [editBadgeCategory, setEditBadgeCategory] = useState<BadgeCategory>('Attendee');

  // Q&A moderation state
  const [qaFilterSession, setQaFilterSession] = useState<string>('ALL');
  const [qaFilterStatus, setQaFilterStatus] = useState<
    'PENDING' | 'APPROVED' | 'PINNED' | 'ANSWERED' | 'ALL'
  >('PENDING');

  // Announcements state
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [resendingAnnId, setResendingAnnId] = useState<string | null>(null);
  const [annTitleTr, setAnnTitleTr] = useState('');
  const [annTitleEn, setAnnTitleEn] = useState('');
  const [annBodyTr, setAnnBodyTr] = useState('');
  const [annBodyEn, setAnnBodyEn] = useState('');
  const [annTimeLabel, setAnnTimeLabel] = useState('');
  const [annTargetTab, setAnnTargetTab] = useState<string>('');
  const [annTargetSessionId, setAnnTargetSessionId] = useState<string>('');

  // Venues state
  const [editingVenue, setEditingVenue] = useState<VenueZoneItem | null>(null);
  const [venTitleTr, setVenTitleTr] = useState('');
  const [venTitleEn, setVenTitleEn] = useState('');
  const [venBadge, setVenBadge] = useState('');
  const [venDescTr, setVenDescTr] = useState('');
  const [venDescEn, setVenDescEn] = useState('');
  const [venDirTr, setVenDirTr] = useState('');
  const [venDirEn, setVenDirEn] = useState('');
  const [venWifi, setVenWifi] = useState('');
  const [venNextSessionId, setVenNextSessionId] = useState('');

  const getToken = async () => adminUser.getIdToken();

  const invalidatePublicCache = async () => {
    try {
      const token = await getToken();
      await fetch('/api/admin/invalidate-cache', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Cache expires automatically in 15s
    }
  };

  const fetchOverview = async (force = false) => {
    setOverviewLoading(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/overview${force ? '?force=1' : ''}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as AdminOverviewData;
        setOverview(data);
      }
    } catch {
      // ignore transient errors
    } finally {
      setOverviewLoading(false);
    }
  };

  const [attendeeActivity, setAttendeeActivity] = useState<
    Record<string, { createdAt: string | null; lastSignInAt: string | null; provider: string }>
  >({});

  const fetchAttendeeActivity = async (force = false) => {
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/attendee-activity${force ? '?force=1' : ''}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          activity?: Record<
            string,
            { createdAt: string | null; lastSignInAt: string | null; provider: string }
          >;
        };
        if (data.activity) setAttendeeActivity(data.activity);
      }
    } catch {
      // ignore transient errors
    }
  };

  const formatAuthTime = (iso: string | null | undefined) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(isTr ? 'tr-TR' : 'en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatProviderLabel = (provider: string | undefined) => {
    if (provider === 'google.com') return 'Google';
    if (provider === 'password') return isTr ? 'E-posta' : 'Email';
    if (provider === 'anonymous') return isTr ? 'Misafir' : 'Guest';
    return provider || '—';
  };

  const [adminRatings, setAdminRatings] = useState<{
    summary: Record<string, { avg: number; count: number; comments: number }>;
    items: { id: string; sessionId: string; score: number; comment: string; updatedAt: number | null }[];
  }>({ summary: {}, items: [] });

  const fetchAdminRatings = async () => {
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/ratings', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as typeof adminRatings;
        if (data?.summary && Array.isArray(data?.items)) setAdminRatings(data);
      }
    } catch {
      // ignore transient errors
    }
  };

  const parseCsvRows = (text: string): Record<string, string>[] => {
    const lines = text
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return [];
    const sep = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
    const headers = lines[0].split(sep).map((h) => h.replace(/^"|"$/g, '').trim());
    return lines.slice(1).map((line) => {
      const cols = line.split(sep).map((c) => c.replace(/^"|"$/g, '').trim());
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = cols[i] ?? '';
      });
      return obj;
    });
  };

  const handleImportSessionsCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const rawRows = parseCsvRows(text);
      const rows = rawRows.map((r) => ({
        id: r.id || r.ID || '',
        day: Number(r.day || r.Day || r.Gun || 1),
        time: r.time || r.Time || r.Saat || '10:00 – 11:00',
        hall: r.hall || r.Hall || r.Salon || 'F1 Main Auditorium',
        titleTr: r.titleTr || r.TitleTr || r.title || r.Baslik || '',
        titleEn: r.titleEn || r.TitleEn || r.title || '',
        descTr: r.descTr || r.DescTr || r.desc || r.Aciklama || '',
        descEn: r.descEn || r.DescEn || '',
        speakerIds: r.speakerIds || r.speakers || '',
      }));
      const token = await getToken();
      const res = await fetch('/api/admin/sessions/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rows }),
      });
      const data = (await res.json().catch(() => ({}))) as { count?: number; error?: string };
      if (!res.ok) throw new Error(data.error || 'import_failed');
      onNotify(
        isTr
          ? `${data.count ?? 0} oturum CSV'den içe aktarıldı.`
          : `Imported ${data.count ?? 0} sessions from CSV.`,
        'success'
      );
    } catch {
      onNotify(
        isTr ? 'Oturum CSV içe aktarma başarısız.' : 'Session CSV import failed.',
        'warning'
      );
    }
  };

  const handleImportBadgesCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const rawRows = parseCsvRows(text);
      const rows = rawRows.map((r) => ({
        name: r.name || r.Name || r.Ad || r['Ad Soyad'] || '',
        org: r.org || r.Organization || r.Kurum || '',
        country: r.country || r.Country || r.Ulke || 'Türkiye',
        badgeCategory: r.badgeCategory || r.Category || r.Kategori || 'Attendee',
      }));
      const token = await getToken();
      const res = await fetch('/api/admin/badges/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rows }),
      });
      const data = (await res.json().catch(() => ({}))) as { count?: number; error?: string };
      if (!res.ok) throw new Error(data.error || 'import_failed');
      onNotify(
        isTr
          ? `${data.count ?? 0} katılımcı CSV'den içe aktarıldı.`
          : `Imported ${data.count ?? 0} attendees from CSV.`,
        'success'
      );
    } catch {
      onNotify(
        isTr ? 'Katılımcı CSV içe aktarma başarısız.' : 'Attendee CSV import failed.',
        'warning'
      );
    }
  };

  useEffect(() => {
    void fetchOverview();
    void fetchAttendeeActivity();
    void fetchAdminRatings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Computed metrics
  const checkedInRegIds = useMemo(() => {
    const s = new Set<string>();
    checkIns.filter((c) => c.checkinType === 'check-in').forEach((c) => s.add(c.regId));
    return s;
  }, [checkIns]);

  const kitRegIds = useMemo(() => {
    const s = new Set<string>();
    checkIns.filter((c) => c.checkinType === 'kit').forEach((c) => s.add(c.regId));
    return s;
  }, [checkIns]);

  const pendingQuestionsCount = useMemo(
    () => questions.filter((q) => !q.approved).length,
    [questions]
  );

  const liveSessionsCount = useMemo(
    () => sessions.filter((s) => s.isLive).length,
    [sessions]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<BadgeCategory, number> = {
      Attendee: 0,
      Speaker: 0,
      Developer: 0,
      Organizer: 0,
    };
    allBadges.forEach((b) => {
      if (counts[b.badgeCategory] !== undefined) counts[b.badgeCategory] += 1;
    });
    return counts;
  }, [allBadges]);

  const checkInRate =
    allBadges.length > 0
      ? Math.round((checkedInRegIds.size / allBadges.length) * 100)
      : 0;

  const topSessions = useMemo(() => {
    return [...sessions]
      .map((s) => ({
        session: s,
        favs: overview.favoritesBySession[s.id] || 0,
        qCount: questions.filter((q) => q.sessionId === s.id).length,
      }))
      .sort((a, b) => b.favs + b.qCount - (a.favs + a.qCount))
      .slice(0, 6);
  }, [sessions, overview.favoritesBySession, questions]);

  // ---------------------------
  // Session Handlers
  // ---------------------------
  const scrollSessionForm = () => {
    window.setTimeout(() => {
      sessionFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const openNewSessionForm = () => {
    setEditingSessionId(null);
    setSesId('');
    setSesDay(sessionFilterDay > 0 ? sessionFilterDay : 1);
    setSesTime('10:00 – 11:00');
    setSesHall('F1 Main Auditorium');
    setSesLive(false);
    setSesSpeakerIds([]);
    setSesTitleTr('');
    setSesTitleEn('');
    setSesDescTr('');
    setSesDescEn('');
    setSesSlidesUrl('');
    setSesRecordingUrl('');
    setShowSessionForm(true);
    scrollSessionForm();
  };

  const openEditSessionForm = (s: SessionItem) => {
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
    setSesSlidesUrl(s.slidesUrl || '');
    setSesRecordingUrl(s.recordingUrl || '');
    setShowSessionForm(true);
    scrollSessionForm();
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitleTr = sesTitleTr.trim().slice(0, 240);
    const cleanTitleEn = (sesTitleEn.trim() || cleanTitleTr).slice(0, 240);
    const cleanDescTr = sesDescTr.trim().slice(0, 2000);
    const cleanDescEn = (sesDescEn.trim() || cleanDescTr).slice(0, 2000);
    const id = editingSessionId || slugifyId(sesId || cleanTitleEn || cleanTitleTr, 'ses');
    if (!/^[a-zA-Z0-9_-]{1,60}$/.test(id)) {
      onNotify(
        isTr ? 'Oturum kodu sadece harf, rakam, tire ve alt çizgi içerebilir.' : 'Invalid session ID format.',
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
    try {
      if (editingSessionId) {
        await updateDoc(doc(db, 'sessions', id), payload);
        onNotify(isTr ? 'Oturum güncellendi.' : 'Session updated.', 'success');
      } else {
        await setDoc(doc(db, 'sessions', id), payload);
        onNotify(isTr ? 'Yeni oturum eklendi.' : 'Session created.', 'success');
      }
      const token = await getToken();
      await fetch('/api/admin/sessions/resources', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId: id,
          slidesUrl: sesSlidesUrl.trim(),
          recordingUrl: sesRecordingUrl.trim(),
        }),
      }).catch(() => {});
      setShowSessionForm(false);
      await invalidatePublicCache();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `sessions/${id}`);
    }
  };

  const handleToggleLive = async (s: SessionItem) => {
    try {
      await updateDoc(doc(db, 'sessions', s.id), { isLive: !s.isLive });
      await invalidatePublicCache();
      onNotify(
        !s.isLive
          ? isTr
            ? 'Oturum CANLI yapıldı.'
            : 'Session is now LIVE.'
          : isTr
          ? 'Canlı etiketi kapatıldı.'
          : 'Live status cleared.',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `sessions/${s.id}`);
    }
  };

  const handleDeleteSession = async (s: SessionItem) => {
    if (
      !window.confirm(
        isTr
          ? `"${s.titleTr}" oturumunu silmek istediğinize emin misiniz?`
          : `Delete session "${s.titleEn}"?`
      )
    ) {
      return;
    }
    try {
      // Clear venue references first to preserve referential integrity
      const linkedVenues = venues.filter((v) => v.nextSessionId === s.id);
      for (const v of linkedVenues) {
        await updateDoc(doc(db, 'venues', v.id), { nextSessionId: '' });
      }
      await deleteDoc(doc(db, 'sessions', s.id));
      await invalidatePublicCache();
      onNotify(isTr ? 'Oturum silindi.' : 'Session deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `sessions/${s.id}`);
    }
  };

  // ---------------------------
  // Speaker Handlers
  // ---------------------------
  const openNewSpeakerForm = () => {
    setEditingSpeakerId(null);
    setSpkId('');
    setSpkName('');
    setSpkInitials('');
    setSpkColor('bg-koha-600');
    setSpkOrg('');
    setSpkCountry('TR');
    setSpkFlag('🇹🇷');
    setSpkRoleTr('');
    setSpkRoleEn('');
    setSpkTags('');
    setSpkBioTr('');
    setSpkBioEn('');
    setShowSpeakerForm(true);
  };

  const openEditSpeakerForm = (sp: SpeakerItem) => {
    setEditingSpeakerId(sp.id);
    setSpkId(sp.id);
    setSpkName(sp.name);
    setSpkInitials(sp.initials);
    setSpkColor(sp.color);
    setSpkOrg(sp.org);
    setSpkCountry(sp.country);
    setSpkFlag(sp.flag);
    setSpkRoleTr(sp.roleTr);
    setSpkRoleEn(sp.roleEn);
    setSpkTags((sp.tags || []).join(', '));
    setSpkBioTr(sp.bioTr);
    setSpkBioEn(sp.bioEn);
    setShowSpeakerForm(true);
  };

  const handleSaveSpeaker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (speakerBusy) return;
    const id = editingSpeakerId || slugifyId(spkId || spkName, 'spk');
    if (!/^[a-zA-Z0-9_-]{1,60}$/.test(id)) {
      onNotify(
        isTr ? 'Geçersiz konuşmacı kodu.' : 'Invalid speaker ID format.',
        'warning'
      );
      return;
    }
    const initials = (
      spkInitials.trim() ||
      spkName
        .trim()
        .split(/\s+/)
        .map((w) => w[0] || '')
        .join('')
    )
      .toUpperCase()
      .slice(0, 4);
    const uniqueTags = Array.from(
      new Set(
        spkTags
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)
      )
    ).slice(0, 12);

    const payload = {
      id,
      name: spkName.trim().slice(0, 120),
      roleTr: spkRoleTr.trim().slice(0, 160),
      roleEn: (spkRoleEn.trim() || spkRoleTr.trim()).slice(0, 160),
      org: spkOrg.trim().slice(0, 160),
      country: spkCountry.trim().slice(0, 60),
      flag: spkFlag.trim().slice(0, 16) || '🌍',
      initials: initials || 'SP',
      color: spkColor.trim().slice(0, 40) || 'bg-koha-600',
      tags: uniqueTags,
      bioTr: spkBioTr.trim().slice(0, 2500),
      bioEn: (spkBioEn.trim() || spkBioTr.trim()).slice(0, 2500),
    };
    setSpeakerBusy(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/speakers/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || `save_speaker_failed_${res.status}`);
      }
      onNotify(
        editingSpeakerId
          ? isTr
            ? 'Konuşmacı güncellendi.'
            : 'Speaker updated.'
          : isTr
          ? 'Yeni konuşmacı eklendi.'
          : 'Speaker created.',
        'success'
      );
      setShowSpeakerForm(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      onNotify(
        isTr
          ? `Konuşmacı kaydedilemedi${msg ? `: ${msg}` : '.'}`
          : `Failed to save speaker${msg ? `: ${msg}` : '.'}`,
        'warning'
      );
    } finally {
      setSpeakerBusy(false);
    }
  };

  const handleDeleteSpeaker = async (sp: SpeakerItem) => {
    if (speakerBusy) return;
    if (
      !window.confirm(
        isTr
          ? `"${sp.name}" konuşmacısını silmek istediğinize emin misiniz?`
          : `Delete speaker "${sp.name}"?`
      )
    ) {
      return;
    }
    setSpeakerBusy(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/speakers/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ speakerId: sp.id }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || `delete_speaker_failed_${res.status}`);
      }
      onNotify(isTr ? 'Konuşmacı silindi.' : 'Speaker deleted.', 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      onNotify(
        isTr
          ? `Konuşmacı silinemedi${msg ? `: ${msg}` : '.'}`
          : `Failed to delete speaker${msg ? `: ${msg}` : '.'}`,
        'warning'
      );
    } finally {
      setSpeakerBusy(false);
    }
  };

  // ---------------------------
  // Attendee / Badge Handlers
  // ---------------------------
  const handleCreateGuestBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = guestName.trim().slice(0, 120);
    const cleanOrg = guestOrg.trim().slice(0, 160);
    const cleanCountry = guestCountry.trim().slice(0, 80);
    if (!cleanName || !cleanOrg || !cleanCountry) return;

    const uid = `guest_${randomHex(8).toLowerCase()}`;
    const regId = `KC27-IST-${randomHex(4)}`;
    try {
      await setDoc(doc(db, 'badges', uid), {
        uid,
        name: cleanName,
        org: cleanOrg,
        badgeCategory: guestCategory,
        country: cleanCountry,
        regId,
        updatedAt: serverTimestamp(),
      });
      setGuestName('');
      setGuestOrg('');
      setGuestCountry('Türkiye');
      setGuestCategory('Attendee');
      setShowGuestForm(false);
      onNotify(
        isTr ? `Misafir kartı oluşturuldu: ${regId}` : `Guest badge created: ${regId}`,
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `badges/${uid}`);
    }
  };

  const handleSaveEditedBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBadge) return;
    try {
      await updateDoc(doc(db, 'badges', editingBadge.uid), {
        name: editBadgeName.trim().slice(0, 120),
        org: editBadgeOrg.trim().slice(0, 160),
        country: editBadgeCountry.trim().slice(0, 80),
        badgeCategory: editBadgeCategory,
        updatedAt: serverTimestamp(),
      });
      setEditingBadge(null);
      onNotify(isTr ? 'Katılımcı kartı güncellendi.' : 'Badge updated.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `badges/${editingBadge.uid}`);
    }
  };

  const handleDeleteBadge = async (b: AttendeeBadge) => {
    if (
      !window.confirm(
        isTr
          ? `${b.name} (${b.regId}) kaydını silmek istediğinize emin misiniz?`
          : `Delete badge for ${b.name} (${b.regId})?`
      )
    ) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'badges', b.uid));
      onNotify(isTr ? 'Yaka kartı silindi.' : 'Badge deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `badges/${b.uid}`);
    }
  };

  const getCheckInTimestampMs = (c: CheckInLog): number => {
    const raw = c as CheckInLog & { timestamp?: unknown };
    const extract = (val: unknown): number => {
      if (typeof val === 'number') return val;
      if (
        val &&
        typeof val === 'object' &&
        'toMillis' in val &&
        typeof (val as { toMillis: () => number }).toMillis === 'function'
      ) {
        return (val as { toMillis: () => number }).toMillis();
      }
      return 0;
    };
    return extract(raw.createdAt) || extract(raw.timestamp);
  };

  const formatCheckInTimestamp = (c: CheckInLog): string => {
    const raw = c as CheckInLog & { timestamp?: unknown; mealDate?: string };
    const ms = getCheckInTimestampMs(c);
    if (ms > 0) {
      return new Date(ms).toLocaleString(isTr ? 'tr-TR' : 'en-GB', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    if (raw.mealDate && c.timeLabel) return `${raw.mealDate} ${c.timeLabel}`;
    return c.timeLabel || raw.mealDate || '—';
  };

  const handleDeleteCheckIn = async (
    regId: string,
    mode: CheckinType,
    docIdOverride?: string
  ) => {
    const matching = checkIns
      .filter((c) => c.regId === regId && c.checkinType === mode)
      .sort((a, b) => getCheckInTimestampMs(b) - getCheckInTimestampMs(a));
    const docId = docIdOverride || matching[0]?.id || `${regId}_${mode}`;
    try {
      await deleteDoc(doc(db, 'checkins', docId));
      onNotify(
        isTr ? `${regId} (${mode}) kaydı iptal edildi.` : `Removed ${mode} for ${regId}.`,
        'info'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `checkins/${docId}`);
    }
  };

  // ---------------------------
  // Q&A Moderation Handlers
  // ---------------------------
  const handleQaMod = async (
    q: QaQuestion,
    action: 'approve' | 'pin' | 'answer' | 'delete'
  ) => {
    const ref = doc(db, 'questions', q.id);
    try {
      if (action === 'delete') {
        await deleteDoc(ref);
        await invalidatePublicCache();
        onNotify(isTr ? 'Soru silindi.' : 'Question deleted.', 'info');
        return;
      }
      if (action === 'approve') await updateDoc(ref, { approved: !q.approved });
      if (action === 'pin') await updateDoc(ref, { pinned: !q.pinned });
      if (action === 'answer') await updateDoc(ref, { answered: !q.answered });
      await invalidatePublicCache();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `questions/${q.id}`);
    }
  };

  const handleApproveAllPending = async () => {
    const pending = questions.filter((q) => !q.approved);
    if (pending.length === 0) return;
    try {
      for (const q of pending) {
        await updateDoc(doc(db, 'questions', q.id), { approved: true });
      }
      await invalidatePublicCache();
      onNotify(
        isTr
          ? `${pending.length} soru topluca onaylandı.`
          : `Approved ${pending.length} pending questions.`,
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'questions');
    }
  };

  // ---------------------------
  // Announcements Handlers
  // ---------------------------
  const resetAnnForm = () => {
    setEditingAnnId(null);
    setAnnTitleTr('');
    setAnnTitleEn('');
    setAnnBodyTr('');
    setAnnBodyEn('');
    setAnnTimeLabel('');
    setAnnTargetTab('');
    setAnnTargetSessionId('');
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const titleTr = annTitleTr.trim().slice(0, 200);
    const titleEn = (annTitleEn.trim() || titleTr).slice(0, 200);
    const bodyTr = annBodyTr.trim().slice(0, 2000);
    const bodyEn = (annBodyEn.trim() || bodyTr).slice(0, 2000);
    const timeLabel = (annTimeLabel.trim() || nowTimeLabel()).slice(0, 30);
    if (!titleTr || !bodyTr) return;

    try {
      if (editingAnnId) {
        await updateDoc(doc(db, 'announcements', editingAnnId), {
          titleTr,
          titleEn,
          bodyTr,
          bodyEn,
          timeLabel,
        });
        await invalidatePublicCache();
        onNotify(isTr ? 'Duyuru güncellendi.' : 'Announcement updated.', 'success');
      } else {
        const token = await getToken();
        const res = await fetch('/api/admin/send-notification', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            titleTr,
            titleEn,
            bodyTr,
            bodyEn,
            timeLabel,
            targetTab: annTargetTab,
            targetSessionId: annTargetSessionId,
          }),
        });
        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errBody.error || `send_notification_failed_${res.status}`);
        }
        const data = (await res.json()) as {
          sentCount?: number;
          totalSubscribers?: number;
          activeSubscribers?: number;
        };
        onNotify(
          isTr
            ? `Bildirim yayınlandı! (${data.activeSubscribers ?? data.totalSubscribers ?? 0} aktif katılımcı, ${data.sentCount ?? 0} arka plan cihaz bildirimi)`
            : `Notification published! (${data.activeSubscribers ?? data.totalSubscribers ?? 0} active attendees, ${data.sentCount ?? 0} background push devices)`,
          'success'
        );
      }
      resetAnnForm();
    } catch (err) {
      if (editingAnnId) {
        handleFirestoreError(err, OperationType.UPDATE, `announcements/${editingAnnId}`);
      } else {
        const msg = err instanceof Error ? err.message : '';
        onNotify(
          isTr
            ? `Bildirim gönderilemedi${msg ? `: ${msg}` : '.'}`
            : `Failed to send notification${msg ? `: ${msg}` : '.'}`,
          'warning'
        );
      }
    }
  };

  const handleResendAnnouncement = async (a: AnnouncementItem) => {
    if (resendingAnnId) return;
    const title = isTr ? a.titleTr : a.titleEn;
    if (
      !window.confirm(
        isTr
          ? `"${title}" duyurusu tüm katılımcılara tekrar bildirim olarak gönderilsin mi?`
          : `Resend "${title}" as a notification to all attendees?`
      )
    ) {
      return;
    }
    setResendingAnnId(a.id);
    try {
      const token = await getToken();
      const now = new Date();
      const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const res = await fetch('/api/admin/resend-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ announcementId: a.id, timeLabel }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || `resend_failed_${res.status}`);
      }
      const data = (await res.json()) as {
        sentCount?: number;
        totalSubscribers?: number;
        activeSubscribers?: number;
      };
      onNotify(
        isTr
          ? `Bildirim tekrar gönderildi! (${data.activeSubscribers ?? data.totalSubscribers ?? 0} aktif katılımcı, ${data.sentCount ?? 0} arka plan cihaz bildirimi)`
          : `Notification resent! (${data.activeSubscribers ?? data.totalSubscribers ?? 0} active attendees, ${data.sentCount ?? 0} background push devices)`,
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      onNotify(
        isTr
          ? `Bildirim tekrar gönderilemedi${msg ? `: ${msg}` : '.'}`
          : `Failed to resend notification${msg ? `: ${msg}` : '.'}`,
        'warning'
      );
    } finally {
      setResendingAnnId(null);
    }
  };

  const handleDeleteAnnouncement = async (a: AnnouncementItem) => {
    if (
      !window.confirm(
        isTr ? `"${a.titleTr}" duyurusunu silinsin mi?` : `Delete announcement "${a.titleEn}"?`
      )
    ) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'announcements', a.id));
      await invalidatePublicCache();
      onNotify(isTr ? 'Duyuru silindi.' : 'Announcement deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `announcements/${a.id}`);
    }
  };

  // ---------------------------
  // Venue Handlers
  // ---------------------------
  const openEditVenue = (v: VenueZoneItem) => {
    setEditingVenue(v);
    setVenTitleTr(v.titleTr);
    setVenTitleEn(v.titleEn);
    setVenBadge(v.badge);
    setVenDescTr(v.descTr);
    setVenDescEn(v.descEn);
    setVenDirTr(v.dirTr);
    setVenDirEn(v.dirEn);
    setVenWifi(v.wifi);
    setVenNextSessionId(v.nextSessionId || '');
  };

  const handleSaveVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVenue) return;
    try {
      await updateDoc(doc(db, 'venues', editingVenue.id), {
        zoneKey: editingVenue.zoneKey,
        titleTr: venTitleTr.trim().slice(0, 160),
        titleEn: venTitleEn.trim().slice(0, 160),
        badge: venBadge.trim().slice(0, 100),
        descTr: venDescTr.trim().slice(0, 1500),
        descEn: venDescEn.trim().slice(0, 1500),
        dirTr: venDirTr.trim().slice(0, 600),
        dirEn: venDirEn.trim().slice(0, 600),
        wifi: venWifi.trim().slice(0, 160),
        nextSessionId: venNextSessionId,
      });
      setEditingVenue(null);
      await invalidatePublicCache();
      onNotify(isTr ? 'Mekan bilgisi güncellendi.' : 'Venue zone updated.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `venues/${editingVenue.id}`);
    }
  };

  // Filtered lists
  const visibleSessions = useMemo(
    () =>
      sessions.filter(
        (s) => sessionFilterDay === 0 || s.day === sessionFilterDay
      ),
    [sessions, sessionFilterDay]
  );

  const visibleSpeakers = useMemo(() => {
    const q = speakerQuery.trim().toLowerCase();
    if (!q) return speakers;
    return speakers.filter(
      (sp) =>
        sp.name.toLowerCase().includes(q) ||
        sp.org.toLowerCase().includes(q) ||
        sp.country.toLowerCase().includes(q)
    );
  }, [speakers, speakerQuery]);

  const visibleAttendees = useMemo(() => {
    const q = attendeeQuery.trim().toLowerCase();
    return allBadges
      .filter((b) => attendeeCatFilter === 'ALL' || b.badgeCategory === attendeeCatFilter)
      .filter((b) => {
        if (attendeeStatusFilter === 'CHECKED_IN') return checkedInRegIds.has(b.regId);
        if (attendeeStatusFilter === 'NOT_CHECKED_IN') return !checkedInRegIds.has(b.regId);
        if (attendeeStatusFilter === 'KIT') return kitRegIds.has(b.regId);
        return true;
      })
      .filter(
        (b) =>
          !q ||
          b.name.toLowerCase().includes(q) ||
          b.org.toLowerCase().includes(q) ||
          b.country.toLowerCase().includes(q) ||
          b.regId.toLowerCase().includes(q)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [
    allBadges,
    attendeeQuery,
    attendeeCatFilter,
    attendeeStatusFilter,
    checkedInRegIds,
    kitRegIds,
  ]);

  const visibleQa = useMemo(() => {
    return questions
      .filter((q) => qaFilterSession === 'ALL' || q.sessionId === qaFilterSession)
      .filter((q) => {
        if (qaFilterStatus === 'PENDING') return !q.approved;
        if (qaFilterStatus === 'APPROVED') return q.approved;
        if (qaFilterStatus === 'PINNED') return q.pinned;
        if (qaFilterStatus === 'ANSWERED') return q.answered;
        return true;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.votes - a.votes;
      });
  }, [questions, qaFilterSession, qaFilterStatus]);

  const navTabs: { id: AdminSection; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: isTr ? 'Genel Bakış' : 'Overview', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'sessions', label: isTr ? 'Program' : 'Schedule', icon: <CalendarDays className="w-4 h-4" />, badge: sessions.length },
    { id: 'speakers', label: isTr ? 'Konuşmacılar' : 'Speakers', icon: <Users className="w-4 h-4" />, badge: speakers.length },
    { id: 'attendees', label: isTr ? 'Katılımcılar' : 'Attendees', icon: <QrCode className="w-4 h-4" />, badge: allBadges.length },
    { id: 'qa', label: isTr ? 'Soru-Cevap' : 'Q&A Queue', icon: <MessageSquare className="w-4 h-4" />, badge: pendingQuestionsCount || undefined },
    { id: 'announcements', label: isTr ? 'Duyurular' : 'Announcements', icon: <Bell className="w-4 h-4" />, badge: announcements.length },
    { id: 'venues', label: isTr ? 'Mekan & Kroki' : 'Venues', icon: <MapPin className="w-4 h-4" />, badge: venues.length },
    { id: 'community', label: isTr ? 'Sponsorlar & Galeri' : 'Sponsors & Gallery', icon: <Package className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-5 pb-10">
      {/* Admin Top Header Card */}
      <div className="bg-slate-900 text-white rounded-3xl p-5 md:p-6 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-koha-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg md:text-xl font-extrabold leading-tight">
              {isTr ? 'KohaCon27 Yönetim Paneli' : 'KohaCon27 Admin Console'}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {adminUser.email} •{' '}
              {isTr ? 'Organizatör Yetkisi Aktif' : 'Organizer Access Active'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchOverview(true)}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${overviewLoading ? 'animate-spin' : ''}`} />
            {isTr ? 'İstatistik Yenile' : 'Refresh Stats'}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-3.5 py-2 rounded-xl bg-white text-slate-900 hover:bg-stone-100 text-xs font-bold flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isTr ? 'Katılımcı Görünümü' : 'Attendee View'}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Section Navigation */}
      <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {navTabs.map((tab) => {
          const active = section === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => setSection(tab.id)}
              className={`shrink-0 px-3.5 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-2 transition ${
                active
                  ? 'bg-koha-600 text-white border-koha-600 shadow-sm'
                  : 'bg-white text-slate-700 border-stone-200 hover:border-koha-500'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                    tab.id === 'qa' && pendingQuestionsCount > 0 && !active
                      ? 'bg-rose-600 text-white'
                      : active
                      ? 'bg-white/20 text-white'
                      : 'bg-stone-100 text-slate-600'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop Sidebar + Active Workspace */}
      <div className="lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
        <aside className="hidden lg:flex lg:flex-col lg:col-span-3 lg:sticky lg:top-20 bg-white rounded-3xl border border-stone-200 p-3 shadow-sm space-y-1">
          {navTabs.map((tab) => {
            const active = section === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setSection(tab.id)}
                className={`w-full px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between transition ${
                  active
                    ? 'bg-koha-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-stone-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {tab.icon}
                  <span className="truncate">{tab.label}</span>
                </span>
                {tab.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                      tab.id === 'qa' && pendingQuestionsCount > 0 && !active
                        ? 'bg-rose-600 text-white'
                        : active
                        ? 'bg-white/20 text-white'
                        : 'bg-stone-100 text-slate-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
          <div className="pt-2 mt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={onBack}
              className="w-full px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-stone-100 hover:text-slate-900 flex items-center gap-2 transition"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {isTr ? 'Katılımcı Görünümü' : 'Attendee View'}
              </span>
            </button>
          </div>
        </aside>

        <div className="lg:col-span-9 min-w-0 space-y-5">
      {/* 1. OVERVIEW */}
      {section === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {isTr ? 'Kayıtlı Katılımcı' : 'Registered Badges'}
              </p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{allBadges.length}</p>
              <p className="text-[11px] text-slate-500 mt-1">
                {categoryCounts.Speaker} {isTr ? 'Konuşmacı' : 'Spk'} • {categoryCounts.Developer} Dev • {categoryCounts.Organizer} Org
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {isTr ? 'Kapı Girişi / Oran' : 'Check-ins / Rate'}
              </p>
              <p className="text-2xl font-extrabold text-koha-700 mt-1">
                {checkedInRegIds.size}{' '}
                <span className="text-sm font-bold text-slate-500">(%{checkInRate})</span>
              </p>
              <p className="text-[11px] text-bosphorus-700 font-semibold mt-1">
                {kitRegIds.size} {isTr ? 'Hackfest kiti teslim edildi' : 'Hackfest kits delivered'}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {isTr ? 'Program & Favoriler' : 'Sessions & Bookmarks'}
              </p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">
                {sessions.length}{' '}
                <span className="text-sm font-bold text-rose-600">
                  ({liveSessionsCount} {isTr ? 'canlı' : 'live'})
                </span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {overview.totalFavorites} {isTr ? 'Programım kaydı' : 'saved bookmarks'} • {speakers.length} {isTr ? 'konuşmacı' : 'speakers'}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {isTr ? 'Soru-Cevap Kuyruğu' : 'Q&A Moderation'}
              </p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1">
                {pendingQuestionsCount}{' '}
                <span className="text-sm font-bold text-slate-500">/ {questions.length}</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {pendingQuestionsCount > 0
                  ? isTr
                    ? 'Onay bekleyen soru var'
                    : 'Questions awaiting review'
                  : isTr
                  ? 'Tüm sorular incelendi'
                  : 'All questions reviewed'}{' '}
                • 🔔 {overview.pushSubscribersCount ?? 0} {isTr ? 'abone' : 'subs'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Top Sessions */}
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                {isTr ? 'En Çok İlgi Gören Oturumlar' : 'Most Engaged Sessions'}
              </h3>
              <div className="divide-y divide-stone-100">
                {topSessions.map(({ session, favs, qCount }) => (
                  <div key={session.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {isTr ? session.titleTr : session.titleEn}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Day {session.day} • {session.time} • {session.hall}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 text-[10px] font-bold">
                        ★ {favs}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-bosphorus-50 text-bosphorus-700 text-[10px] font-bold">
                        💬 {qCount}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* CSV Exports & Quick Actions */}
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                {isTr ? 'Raporlar & Dışa Aktarma (CSV)' : 'Reports & CSV Exports'}
              </h3>
              <p className="text-xs text-slate-500">
                {isTr
                  ? 'Excel uyumlu UTF-8 CSV dosyalarını tek tıkla indirebilirsiniz.'
                  : 'Download Excel-friendly UTF-8 CSV snapshots with one click.'}
              </p>
              <div className="grid grid-cols-1 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'kohacon27-katilimcilar.csv',
                      [
                        'Reg ID',
                        'Name',
                        'Organization',
                        'Category',
                        'Country',
                        'Checked In',
                        'Kit',
                        isTr ? 'İlk Giriş' : 'First Sign-In',
                        isTr ? 'Son Giriş' : 'Last Sign-In',
                        isTr ? 'Yöntem' : 'Method',
                      ],
                      allBadges.map((b) => {
                        const act = attendeeActivity[b.uid];
                        return [
                          b.regId,
                          b.name,
                          b.org,
                          b.badgeCategory,
                          b.country,
                          checkedInRegIds.has(b.regId) ? 'YES' : 'NO',
                          kitRegIds.has(b.regId) ? 'YES' : 'NO',
                          formatAuthTime(act?.createdAt),
                          formatAuthTime(act?.lastSignInAt),
                          formatProviderLabel(act?.provider),
                        ];
                      })
                    )
                  }
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 hover:border-koha-500 bg-rami-bg text-xs font-bold text-slate-800 flex items-center justify-between transition"
                >
                  <span>
                    {isTr ? 'Katılımcılar & Yaka Kartları' : 'Attendees & Badges'} ({allBadges.length})
                  </span>
                  <Download className="w-4 h-4 text-koha-600" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'kohacon27-checkins.csv',
                      ['Reg ID', 'Name', 'Organization', 'Type', 'Time'],
                      checkIns.map((c) => [
                        c.regId,
                        c.attendeeName,
                        c.attendeeOrg,
                        c.checkinType,
                        formatCheckInTimestamp(c),
                      ])
                    )
                  }
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 hover:border-bosphorus-600 bg-rami-bg text-xs font-bold text-slate-800 flex items-center justify-between transition"
                >
                  <span>
                    {isTr ? 'Check-in & Hackfest Kit Kayıtları' : 'Check-in & Kit Logs'} ({checkIns.length})
                  </span>
                  <Download className="w-4 h-4 text-bosphorus-600" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'kohacon27-sorular.csv',
                      ['Session ID', 'Author', 'Question', 'Votes', 'Approved', 'Pinned', 'Answered'],
                      questions.map((q) => [
                        q.sessionId,
                        q.authorName,
                        q.text,
                        q.votes,
                        q.approved ? 'YES' : 'NO',
                        q.pinned ? 'YES' : 'NO',
                        q.answered ? 'YES' : 'NO',
                      ])
                    )
                  }
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 hover:border-amber-500 bg-rami-bg text-xs font-bold text-slate-800 flex items-center justify-between transition"
                >
                  <span>
                    {isTr ? 'Soru-Cevap Arşivi' : 'Q&A Archive'} ({questions.length})
                  </span>
                  <Download className="w-4 h-4 text-amber-600" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'kohacon27-degerlendirmeler.csv',
                      ['Session ID', 'Score', 'Comment', 'Time'],
                      adminRatings.items.map((it) => [
                        it.sessionId,
                        it.score,
                        it.comment,
                        it.updatedAt ? new Date(it.updatedAt).toLocaleString(isTr ? 'tr-TR' : 'en-GB') : '',
                      ])
                    )
                  }
                  className="w-full px-4 py-3 rounded-xl border border-stone-200 hover:border-koha-500 bg-rami-bg text-xs font-bold text-slate-800 flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                    {isTr ? 'Oturum Değerlendirmeleri' : 'Session Ratings'} ({adminRatings.items.length})
                  </span>
                  <Download className="w-4 h-4 text-koha-600" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. SESSIONS CRUD */}
      {section === 'sessions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSessionFilterDay(0)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                  sessionFilterDay === 0
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-stone-200'
                }`}
              >
                {isTr ? 'Tüm Günler' : 'All Days'}
              </button>
              {DAYS.map((d) => (
                <button
                  type="button"
                  key={d.id}
                  onClick={() => setSessionFilterDay(d.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border shrink-0 ${
                    sessionFilterDay === d.id
                      ? 'bg-koha-600 text-white border-koha-600'
                      : 'bg-white text-slate-600 border-stone-200'
                  }`}
                >
                  {isTr ? d.dateTr : d.dateEn}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <label className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-stone-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-koha-600" />
                {isTr ? 'CSV İçe Aktar' : 'Import CSV'}
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => void handleImportSessionsCsv(e)}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={openNewSessionForm}
                className="px-4 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                {isTr ? 'Yeni Oturum' : 'Add Session'}
              </button>
            </div>
          </div>

          {showSessionForm && (
            <form
              ref={sessionFormRef}
              onSubmit={(e) => void handleSaveSession(e)}
              className="bg-white rounded-2xl border border-koha-200 p-5 shadow-sm space-y-3 scroll-mt-20"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  {editingSessionId
                    ? isTr
                      ? `Oturum Düzenle (${editingSessionId})`
                      : `Edit Session (${editingSessionId})`
                    : isTr
                    ? 'Yeni Oturum Oluştur'
                    : 'Create Session'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSessionForm(false)}
                  className="p-1.5 rounded-lg bg-stone-100 text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                {!editingSessionId && (
                  <input
                    type="text"
                    value={sesId}
                    onChange={(e) => setSesId(e.target.value)}
                    placeholder="ID slug (ör. ses-9)"
                    className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                )}
                <select
                  value={sesDay}
                  onChange={(e) => setSesDay(Number(e.target.value))}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
                >
                  {DAYS.map((d) => (
                    <option key={d.id} value={d.id}>
                      Day {d.id} — {isTr ? d.dateTr : d.dateEn}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={sesTime}
                  onChange={(e) => setSesTime(e.target.value)}
                  placeholder="09:30 – 10:45"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <select
                  value={sesHall}
                  onChange={(e) => setSesHall(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
                >
                  {HALL_CHOICES.map((h) => (
                    <option key={h.id} value={h.id}>
                      {isTr ? h.tr : h.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  maxLength={240}
                  value={sesTitleTr}
                  onChange={(e) => setSesTitleTr(e.target.value)}
                  placeholder="Başlık (TR)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  maxLength={240}
                  value={sesTitleEn}
                  onChange={(e) => setSesTitleEn(e.target.value)}
                  placeholder="Title (EN — boşsa TR kullanılır)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={sesDescTr}
                  onChange={(e) => setSesDescTr(e.target.value)}
                  placeholder="Açıklama (TR)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={sesDescEn}
                  onChange={(e) => setSesDescEn(e.target.value)}
                  placeholder="Description (EN)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="url"
                  maxLength={500}
                  value={sesSlidesUrl}
                  onChange={(e) => setSesSlidesUrl(e.target.value)}
                  placeholder={isTr ? 'Sunum / Slayt Linki (https://...)' : 'Slides URL (https://...)'}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="url"
                  maxLength={500}
                  value={sesRecordingUrl}
                  onChange={(e) => setSesRecordingUrl(e.target.value)}
                  placeholder={isTr ? 'Video Kayıt Linki (https://...)' : 'Recording URL (https://...)'}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-500">
                  {isTr ? 'Konuşmacılar (en fazla 10)' : 'Speakers (max 10)'}
                </p>
                <div className="flex flex-wrap gap-1.5">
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
                              : [...prev, sp.id].slice(0, 10)
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                          selected
                            ? 'bg-bosphorus-600 text-white border-bosphorus-600'
                            : 'bg-rami-bg text-slate-600 border-stone-200'
                        }`}
                      >
                        {sp.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sesLive}
                    onChange={(e) => setSesLive(e.target.checked)}
                    className="rounded border-stone-300 text-rose-600"
                  />
                  <span>{isTr ? 'CANLI oturum olarak işaretle' : 'Mark as LIVE session'}</span>
                </label>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold"
                >
                  {isTr ? 'Kaydet' : 'Save Session'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100 overflow-hidden shadow-sm">
            {visibleSessions.map((s) => (
              <div
                key={s.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-stone-100 text-[10px] font-bold text-slate-700">
                      Day {s.day} • {s.time}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-bosphorus-50 text-[10px] font-semibold text-bosphorus-700">
                      {s.hall}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-[10px] font-bold text-amber-700">
                      ★ {overview.favoritesBySession[s.id] || 0}
                    </span>
                    {s.isLive && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 text-[10px] font-extrabold border border-rose-200">
                        ● CANLI
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {isTr ? s.titleTr : s.titleEn}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleToggleLive(s)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 border ${
                      s.isLive
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-slate-700 border-stone-200 hover:border-rose-400'
                    }`}
                  >
                    <Radio className="w-3.5 h-3.5" />
                    {s.isLive ? (isTr ? 'Durdur' : 'Stop') : isTr ? 'Canlı' : 'Live'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditSessionForm(s)}
                    className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700"
                    aria-label="Edit"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteSession(s)}
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700"
                    aria-label="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. SPEAKERS CRUD */}
      {section === 'speakers' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={speakerQuery}
                onChange={(e) => setSpeakerQuery(e.target.value)}
                placeholder={isTr ? 'Konuşmacı ara...' : 'Search speakers...'}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-stone-200 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={openNewSpeakerForm}
              className="px-4 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {isTr ? 'Yeni Konuşmacı' : 'Add Speaker'}
            </button>
          </div>

          {showSpeakerForm && (
            <form
              onSubmit={(e) => void handleSaveSpeaker(e)}
              className="bg-white rounded-2xl border border-koha-200 p-5 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  {editingSpeakerId
                    ? isTr
                      ? `Konuşmacı Düzenle (${editingSpeakerId})`
                      : `Edit Speaker (${editingSpeakerId})`
                    : isTr
                    ? 'Yeni Konuşmacı Ekle'
                    : 'Add Speaker'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSpeakerForm(false)}
                  className="p-1.5 rounded-lg bg-stone-100 text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                {!editingSpeakerId && (
                  <input
                    type="text"
                    value={spkId}
                    onChange={(e) => setSpkId(e.target.value)}
                    placeholder="ID slug (ör. spk-6)"
                    className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                  />
                )}
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={spkName}
                  onChange={(e) => setSpkName(e.target.value)}
                  placeholder={isTr ? 'Ad Soyad' : 'Full Name'}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  maxLength={4}
                  value={spkInitials}
                  onChange={(e) => setSpkInitials(e.target.value)}
                  placeholder={isTr ? 'Baş harf (ör. AD)' : 'Initials'}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <select
                  value={spkColor}
                  onChange={(e) => setSpkColor(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
                >
                  {COLOR_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={spkOrg}
                  onChange={(e) => setSpkOrg(e.target.value)}
                  placeholder={isTr ? 'Kurum' : 'Organization'}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  maxLength={60}
                  value={spkCountry}
                  onChange={(e) => setSpkCountry(e.target.value)}
                  placeholder={isTr ? 'Ülke (ör. TR)' : 'Country'}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  maxLength={16}
                  value={spkFlag}
                  onChange={(e) => setSpkFlag(e.target.value)}
                  placeholder="Flag emoji (🇹🇷)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  maxLength={160}
                  value={spkRoleTr}
                  onChange={(e) => setSpkRoleTr(e.target.value)}
                  placeholder="Unvan (TR)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  maxLength={160}
                  value={spkRoleEn}
                  onChange={(e) => setSpkRoleEn(e.target.value)}
                  placeholder="Role / Title (EN)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <textarea
                  rows={2}
                  maxLength={2500}
                  value={spkBioTr}
                  onChange={(e) => setSpkBioTr(e.target.value)}
                  placeholder="Biyografi (TR)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <textarea
                  rows={2}
                  maxLength={2500}
                  value={spkBioEn}
                  onChange={(e) => setSpkBioEn(e.target.value)}
                  placeholder="Biography (EN)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <input
                  type="text"
                  value={spkTags}
                  onChange={(e) => setSpkTags(e.target.value)}
                  placeholder={isTr ? 'Etiketler (virgülle: MARC21, RDA, API)' : 'Tags (comma-separated)'}
                  className="flex-1 px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold"
                >
                  {isTr ? 'Kaydet' : 'Save Speaker'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {visibleSpeakers.map((sp) => {
              const linkedCount = sessions.filter((s) => s.speakerIds.includes(sp.id)).length;
              return (
                <div
                  key={sp.id}
                  className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl ${sp.color} text-white font-extrabold flex items-center justify-center shrink-0`}
                    >
                      {sp.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {sp.name} {sp.flag}
                      </p>
                      <p className="text-xs text-koha-700 truncate">
                        {isTr ? sp.roleTr : sp.roleEn}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {sp.org} • {linkedCount} {isTr ? 'oturum' : 'sessions'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditSpeakerForm(sp)}
                      className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSpeaker(sp)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. ATTENDEES, BADGES & CHECK-IN */}
      {section === 'attendees' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={attendeeQuery}
                onChange={(e) => setAttendeeQuery(e.target.value)}
                placeholder={isTr ? 'İsim, kurum, ülke veya KC27-IST-...' : 'Search name, org, Reg ID...'}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-stone-200 text-xs"
              />
            </div>
            <select
              value={attendeeCatFilter}
              onChange={(e) => setAttendeeCatFilter(e.target.value as 'ALL' | BadgeCategory)}
              className="px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold"
            >
              <option value="ALL">{isTr ? 'Tüm Kategoriler' : 'All Categories'}</option>
              <option value="Attendee">Attendee</option>
              <option value="Speaker">Speaker</option>
              <option value="Developer">Developer</option>
              <option value="Organizer">Organizer</option>
            </select>
            <select
              value={attendeeStatusFilter}
              onChange={(e) =>
                setAttendeeStatusFilter(
                  e.target.value as 'ALL' | 'CHECKED_IN' | 'NOT_CHECKED_IN' | 'KIT'
                )
              }
              className="px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold"
            >
              <option value="ALL">{isTr ? 'Tüm Durumlar' : 'All Statuses'}</option>
              <option value="CHECKED_IN">{isTr ? 'Giriş Yapan' : 'Checked In'}</option>
              <option value="NOT_CHECKED_IN">{isTr ? 'Giriş Yapmayan' : 'Not Checked In'}</option>
              <option value="KIT">{isTr ? 'Kit Alan' : 'Kit Collected'}</option>
            </select>
            <button
              type="button"
              onClick={() => setShowScanner((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <QrCode className="w-3.5 h-3.5" />
              {showScanner ? (isTr ? 'Tarayıcıyı Gizle' : 'Hide Scanner') : isTr ? 'Kamera Tarayıcı' : 'Camera Scanner'}
            </button>
            <button
              type="button"
              onClick={() => setShowGuestForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {isTr ? 'Misafir Kartı Aç' : 'New Guest Badge'}
            </button>
            <label className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-stone-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-koha-600" />
              {isTr ? 'CSV İçe Aktar' : 'Import CSV'}
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => void handleImportBadgesCsv(e)}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'kohacon27-katilimcilar.csv',
                  [
                    'Reg ID',
                    'Name',
                    'Organization',
                    'Category',
                    'Country',
                    'Checked In',
                    'Kit',
                    isTr ? 'İlk Giriş' : 'First Sign-In',
                    isTr ? 'Son Giriş' : 'Last Sign-In',
                    isTr ? 'Yöntem' : 'Method',
                  ],
                  visibleAttendees.map((b) => {
                    const act = attendeeActivity[b.uid];
                    return [
                      b.regId,
                      b.name,
                      b.org,
                      b.badgeCategory,
                      b.country,
                      checkedInRegIds.has(b.regId) ? 'YES' : 'NO',
                      kitRegIds.has(b.regId) ? 'YES' : 'NO',
                      formatAuthTime(act?.createdAt),
                      formatAuthTime(act?.lastSignInAt),
                      formatProviderLabel(act?.provider),
                    ];
                  })
                )
              }
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-stone-200 text-slate-800 text-xs font-bold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-koha-600" />
              {isTr ? 'Dışa Aktar (CSV)' : 'Export CSV'}
            </button>
          </div>

          {showScanner && (
            <div className="bg-slate-900 rounded-2xl p-4 text-white max-w-md">
              <QrCameraScanner lang={lang} onDecoded={onQrDecoded} />
            </div>
          )}

          {showGuestForm && (
            <form
              onSubmit={(e) => void handleCreateGuestBadge(e)}
              className="bg-white rounded-2xl border border-koha-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-center"
            >
              <input
                type="text"
                required
                maxLength={120}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder={isTr ? 'Ad Soyad' : 'Full Name'}
                className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
              />
              <input
                type="text"
                required
                maxLength={160}
                value={guestOrg}
                onChange={(e) => setGuestOrg(e.target.value)}
                placeholder={isTr ? 'Kurum' : 'Organization'}
                className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
              />
              <input
                type="text"
                required
                maxLength={80}
                value={guestCountry}
                onChange={(e) => setGuestCountry(e.target.value)}
                placeholder={isTr ? 'Ülke' : 'Country'}
                className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
              />
              <select
                value={guestCategory}
                onChange={(e) => setGuestCategory(e.target.value as BadgeCategory)}
                className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
              >
                <option value="Attendee">Attendee</option>
                <option value="Speaker">Speaker</option>
                <option value="Developer">Developer</option>
                <option value="Organizer">Organizer</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold"
              >
                {isTr ? 'Kart Oluştur' : 'Create Badge'}
              </button>
            </form>
          )}

          {editingBadge && (
            <form
              onSubmit={(e) => void handleSaveEditedBadge(e)}
              className="bg-amber-50 rounded-2xl border border-amber-200 p-4 grid grid-cols-1 sm:grid-cols-6 gap-2 items-center"
            >
              <span className="text-xs font-mono font-bold text-amber-900">
                {editingBadge.regId}
              </span>
              <input
                type="text"
                required
                maxLength={120}
                value={editBadgeName}
                onChange={(e) => setEditBadgeName(e.target.value)}
                className="px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs"
              />
              <input
                type="text"
                required
                maxLength={160}
                value={editBadgeOrg}
                onChange={(e) => setEditBadgeOrg(e.target.value)}
                className="px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs"
              />
              <input
                type="text"
                required
                maxLength={80}
                value={editBadgeCountry}
                onChange={(e) => setEditBadgeCountry(e.target.value)}
                className="px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs"
              />
              <select
                value={editBadgeCategory}
                onChange={(e) => setEditBadgeCategory(e.target.value as BadgeCategory)}
                className="px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs"
              >
                <option value="Attendee">Attendee</option>
                <option value="Speaker">Speaker</option>
                <option value="Developer">Developer</option>
                <option value="Organizer">Organizer</option>
              </select>
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  className="flex-1 px-3 py-2 rounded-xl bg-koha-600 text-white text-xs font-bold"
                >
                  {isTr ? 'Kaydet' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBadge(null)}
                  className="p-2 rounded-xl bg-white border border-amber-300 text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100 overflow-hidden shadow-sm">
            {visibleAttendees.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">
                {isTr ? 'Filtreye uygun katılımcı bulunamadı.' : 'No attendees match your filter.'}
              </p>
            ) : (
              visibleAttendees.map((b) => {
                const attendeeCheckIns = checkIns
                  .filter((c) => c.regId === b.regId && c.checkinType === 'check-in')
                  .sort((a, x) => getCheckInTimestampMs(x) - getCheckInTimestampMs(a));
                const attendeeKits = checkIns
                  .filter((c) => c.regId === b.regId && c.checkinType === 'kit')
                  .sort((a, x) => getCheckInTimestampMs(x) - getCheckInTimestampMs(a));
                const latestCheckIn = attendeeCheckIns[0] || null;
                const latestKit = attendeeKits[0] || null;
                const isCheckedIn = attendeeCheckIns.length > 0;
                const hasKit = attendeeKits.length > 0;
                return (
                  <div
                    key={b.uid}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-bold text-slate-900">{b.name}</p>
                        <span className="px-2 py-0.5 rounded-md bg-stone-100 text-[10px] font-bold text-slate-600">
                          {b.badgeCategory}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-bosphorus-700 bg-bosphorus-50 px-2 py-0.5 rounded-md">
                          {b.regId}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {b.org} • {b.country}
                      </p>
                      {(latestCheckIn || latestKit) && (
                        <p className="text-[10px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          {latestCheckIn && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-koha-50 text-koha-700 font-semibold">
                              🍽️ {formatCheckInTimestamp(latestCheckIn)}
                              {attendeeCheckIns.length > 1 ? ` (×${attendeeCheckIns.length})` : ''}
                            </span>
                          )}
                          {latestKit && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-bosphorus-50 text-bosphorus-700 font-semibold">
                              📦 {formatCheckInTimestamp(latestKit)}
                            </span>
                          )}
                        </p>
                      )}
                      {attendeeActivity[b.uid] && (
                        <p className="text-[10px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>
                            {isTr ? 'İlk giriş' : 'First sign-in'}:{' '}
                            <strong className="font-semibold text-slate-600">
                              {formatAuthTime(attendeeActivity[b.uid].createdAt)}
                            </strong>
                          </span>
                          <span>
                            {isTr ? 'Son giriş' : 'Last sign-in'}:{' '}
                            <strong className="font-semibold text-slate-600">
                              {formatAuthTime(attendeeActivity[b.uid].lastSignInAt)}
                            </strong>
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-stone-100 text-slate-600 font-semibold">
                            {formatProviderLabel(attendeeActivity[b.uid].provider)}
                          </span>
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          isCheckedIn
                            ? void handleDeleteCheckIn(b.regId, 'check-in', latestCheckIn?.id)
                            : void onRecordCheckIn(b, b.regId, 'check-in')
                        }
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 transition ${
                          isCheckedIn
                            ? 'bg-koha-600 text-white'
                            : 'bg-koha-50 text-koha-700 hover:bg-koha-100'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isCheckedIn
                          ? attendeeCheckIns.length > 1
                            ? isTr
                              ? `Giriş ×${attendeeCheckIns.length} (İptal)`
                              : `In ×${attendeeCheckIns.length} (Undo)`
                            : isTr
                            ? 'Giriş ✓ (İptal)'
                            : 'In ✓'
                          : isTr
                          ? 'Giriş Yap'
                          : 'Check-in'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          hasKit
                            ? void handleDeleteCheckIn(b.regId, 'kit', latestKit?.id)
                            : void onRecordCheckIn(b, b.regId, 'kit')
                        }
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 transition ${
                          hasKit
                            ? 'bg-bosphorus-600 text-white'
                            : 'bg-bosphorus-50 text-bosphorus-700 hover:bg-bosphorus-100'
                        }`}
                      >
                        <Package className="w-3.5 h-3.5" />
                        {hasKit ? (isTr ? 'Kit ✓ (İptal)' : 'Kit ✓') : isTr ? 'Kit Ver' : 'Give Kit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBadge(b);
                          setEditBadgeName(b.name);
                          setEditBadgeOrg(b.org);
                          setEditBadgeCountry(b.country);
                          setEditBadgeCategory(b.badgeCategory);
                        }}
                        className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteBadge(b)}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 5. Q&A MODERATION QUEUE */}
      {section === 'qa' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['PENDING', isTr ? `Bekleyen (${pendingQuestionsCount})` : `Pending (${pendingQuestionsCount})`],
                  ['APPROVED', isTr ? 'Yayında' : 'Approved'],
                  ['PINNED', isTr ? 'Sabitlenen' : 'Pinned'],
                  ['ANSWERED', isTr ? 'Yanıtlanan' : 'Answered'],
                  ['ALL', isTr ? 'Tümü' : 'All'],
                ] as const
              ).map(([code, lbl]) => (
                <button
                  type="button"
                  key={code}
                  onClick={() => setQaFilterStatus(code)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                    qaFilterStatus === code
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-stone-200'
                  }`}
                >
                  {lbl}
                </button>
              ))}
              <select
                value={qaFilterSession}
                onChange={(e) => setQaFilterSession(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold max-w-[220px]"
              >
                <option value="ALL">{isTr ? 'Tüm Oturumlar' : 'All Sessions'}</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    Day {s.day} — {isTr ? s.titleTr : s.titleEn}
                  </option>
                ))}
              </select>
            </div>
            {pendingQuestionsCount > 0 && (
              <button
                type="button"
                onClick={() => void handleApproveAllPending()}
                className="px-3.5 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                {isTr ? 'Tüm Bekleyenleri Onayla' : 'Approve All Pending'}
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {visibleQa.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-xs text-slate-500">
                {isTr ? 'Bu filtrede soru bulunamadı.' : 'No questions match this filter.'}
              </div>
            ) : (
              visibleQa.map((q) => {
                const sObj = sessions.find((s) => s.id === q.sessionId);
                return (
                  <div
                    key={q.id}
                    className={`bg-white rounded-2xl border p-4 shadow-sm space-y-2 ${
                      !q.approved ? 'border-amber-300 bg-amber-50/40' : 'border-stone-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-bold text-slate-900">{q.authorName}</span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500 truncate max-w-[260px]">
                          {sObj ? (isTr ? sObj.titleTr : sObj.titleEn) : q.sessionId}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-stone-100 font-bold text-slate-700">
                          ▲ {q.votes}
                        </span>
                        {!q.approved && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-200 text-amber-900 font-bold">
                            {isTr ? 'Onay Bekliyor' : 'Pending'}
                          </span>
                        )}
                        {q.pinned && (
                          <span className="px-2 py-0.5 rounded-md bg-bosphorus-100 text-bosphorus-700 font-bold">
                            📌 {isTr ? 'Sabit' : 'Pinned'}
                          </span>
                        )}
                        {q.answered && (
                          <span className="px-2 py-0.5 rounded-md bg-koha-100 text-koha-700 font-bold">
                            ✓ {isTr ? 'Yanıtlandı' : 'Answered'}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleQaMod(q, 'approve')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                            q.approved
                              ? 'bg-stone-100 text-slate-700'
                              : 'bg-koha-600 text-white'
                          }`}
                        >
                          {q.approved ? (isTr ? 'Gizle' : 'Hide') : isTr ? 'Onayla' : 'Approve'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleQaMod(q, 'pin')}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-bosphorus-50 text-bosphorus-700 flex items-center gap-1"
                        >
                          <Pin className="w-3 h-3" />
                          {q.pinned ? (isTr ? 'Kaldır' : 'Unpin') : isTr ? 'Sabitle' : 'Pin'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleQaMod(q, 'answer')}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-700"
                        >
                          {q.answered ? (isTr ? 'Geri Al' : 'Unmark') : isTr ? 'Yanıtlandı' : 'Answered'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleQaMod(q, 'delete')}
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-slate-800">{q.text}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 6. ANNOUNCEMENTS CRUD */}
      {section === 'announcements' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={(e) => void handleSaveAnnouncement(e)}
            className="xl:col-span-5 xl:sticky xl:top-20 bg-white rounded-2xl border border-koha-200 p-5 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {editingAnnId
                    ? isTr
                      ? 'Duyuru Düzenle'
                      : 'Edit Announcement'
                    : isTr
                    ? 'Yeni Bildirim & Duyuru Yayınla (TR / EN)'
                    : 'Broadcast New Alert & Announcement (TR / EN)'}
                </h3>
                {!editingAnnId && (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    🔔 {overview.pushSubscribersCount ?? 0}{' '}
                    {isTr
                      ? 'kayıtlı cihaza anlık bildirim ve tüm açık ekranlara canlı uyarı gönderilir.'
                      : 'subscribed devices will receive a push alert and live in-app banner.'}
                  </p>
                )}
              </div>
              {editingAnnId && (
                <button
                  type="button"
                  onClick={resetAnnForm}
                  className="text-xs font-bold text-slate-500 hover:text-slate-700"
                >
                  {isTr ? 'İptal' : 'Cancel'}
                </button>
              )}
            </div>
            {!editingAnnId && (
              <div className="flex flex-wrap gap-1.5">
                {[
                  {
                    label: isTr ? '10 dk Uyarısı' : '10m Warning',
                    trT: 'Oturum 10 Dakika İçinde Başlıyor',
                    enT: 'Session Starts in 10 Minutes',
                    trB: 'Bir sonraki oturum başlamak üzere. Lütfen ilgili salonda yerinizi alın.',
                    enB: 'The next session is about to begin. Please take your seats in the hall.',
                    tab: 'schedule',
                  },
                  {
                    label: isTr ? 'Kahve Molası' : 'Coffee Break',
                    trT: 'Kahve Molası Başladı',
                    enT: 'Coffee Break Started',
                    trB: 'Rami Orta Avlu alanında çay ve kahve ikramlarımız hazırdır.',
                    enB: 'Coffee and tea are now served in the Central Courtyard.',
                    tab: 'map',
                  },
                  {
                    label: isTr ? 'Öğle Yemeği' : 'Lunch',
                    trT: 'Öğle Yemeği Saati',
                    enT: 'Lunch Time',
                    trB: 'Konferans öğle yemeği ikramı Doğu Avlu alanında 14:00’e kadar devam etmektedir.',
                    enB: 'Conference lunch is served in the East Courtyard until 14:00.',
                    tab: 'map',
                  },
                  {
                    label: 'Hackfest',
                    trT: 'Hackfest Masaları Açıldı',
                    enT: 'Hackfest Tables Open',
                    trB: 'Batı Kanadı Hackfest Laboratuvarı çalışmalara hazırdır. Keyifli kodlamalar!',
                    enB: 'The West Wing Hackfest Lab is now open. Happy coding!',
                    tab: 'map',
                  },
                ].map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      setAnnTitleTr(tpl.trT);
                      setAnnTitleEn(tpl.enT);
                      setAnnBodyTr(tpl.trB);
                      setAnnBodyEn(tpl.enB);
                      setAnnTargetTab(tpl.tab);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-koha-50 hover:text-koha-700 border border-stone-200 text-[10px] font-bold text-slate-700 transition"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            )}
            <div className="grid grid-cols-1 gap-2.5">
              <input
                type="text"
                required
                maxLength={200}
                value={annTitleTr}
                onChange={(e) => setAnnTitleTr(e.target.value)}
                placeholder="Başlık (TR)"
                className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
              />
              <input
                type="text"
                maxLength={200}
                value={annTitleEn}
                onChange={(e) => setAnnTitleEn(e.target.value)}
                placeholder="Title (EN — boşsa TR kullanılır)"
                className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
              />
              <textarea
                rows={3}
                required
                maxLength={2000}
                value={annBodyTr}
                onChange={(e) => setAnnBodyTr(e.target.value)}
                placeholder="Duyuru Metni (TR)"
                className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
              />
              <textarea
                rows={2}
                maxLength={2000}
                value={annBodyEn}
                onChange={(e) => setAnnBodyEn(e.target.value)}
                placeholder="Message (EN — optional)"
                className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
              />
              {!editingAnnId && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={annTargetTab}
                    onChange={(e) => setAnnTargetTab(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
                  >
                    <option value="">{isTr ? 'Hedef Ekran: Duyurular (varsayılan)' : 'Target Tab: Alerts (default)'}</option>
                    <option value="schedule">{isTr ? 'Program Sekmesi' : 'Schedule Tab'}</option>
                    <option value="speakers">{isTr ? 'Konuşmacılar Sekmesi' : 'Speakers Tab'}</option>
                    <option value="qa">{isTr ? 'Soru-Cevap Sekmesi' : 'Q&A Tab'}</option>
                    <option value="map">{isTr ? 'Harita & Rehber Sekmesi' : 'Map & Guide Tab'}</option>
                    <option value="qr">{isTr ? 'QR & Yaka Kartı' : 'QR & Badge Tab'}</option>
                    <option value="certificate">{isTr ? 'Sertifika Sekmesi' : 'Certificate Tab'}</option>
                  </select>
                  {annTargetTab === 'schedule' && (
                    <select
                      value={annTargetSessionId}
                      onChange={(e) => setAnnTargetSessionId(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
                    >
                      <option value="">{isTr ? 'Tüm Program (oturum seçilmedi)' : 'All Schedule (optional session)'}</option>
                      {sessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.time} — {isTr ? s.titleTr : s.titleEn}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                maxLength={30}
                value={annTimeLabel}
                onChange={(e) => setAnnTimeLabel(e.target.value)}
                placeholder={isTr ? 'Saat (boşsa şu anki saat)' : 'Time label (default: now)'}
                className="w-48 px-3 py-2 rounded-xl border border-stone-200 text-xs"
              />
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold"
              >
                {editingAnnId
                  ? isTr
                    ? 'Güncelle'
                    : 'Update'
                  : isTr
                  ? 'Yayınla'
                  : 'Publish'}
              </button>
            </div>
          </form>

          <div className="xl:col-span-7 bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100 shadow-sm overflow-hidden">
            {announcements.length > 0 && (
              <div className="px-4 py-2.5 bg-rose-50/60 text-[11px] font-semibold text-rose-700 flex items-center gap-1.5">
                <Send className="w-3 h-3 shrink-0" />
                <span>
                  {isTr
                    ? 'Geçmiş Duyurular — Tekrar bildirim göndermek için duyurunun üzerine tıklayın'
                    : 'Past Announcements — Click an announcement to resend it as a notification'}
                </span>
              </div>
            )}
            {announcements.map((a) => (
              <div
                key={a.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-rose-50/30 transition"
              >
                <button
                  type="button"
                  disabled={resendingAnnId === a.id}
                  onClick={() => void handleResendAnnouncement(a)}
                  title={isTr ? 'Tekrar bildirim gönder' : 'Resend notification'}
                  className="space-y-1 min-w-0 flex-1 text-left cursor-pointer disabled:opacity-60"
                >
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-stone-100 text-[10px] font-bold text-slate-600">
                      {a.timeLabel}
                    </span>
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {isTr ? a.titleTr : a.titleEn}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600">{isTr ? a.bodyTr : a.bodyEn}</p>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={resendingAnnId === a.id}
                    onClick={() => void handleResendAnnouncement(a)}
                    className="px-2.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold flex items-center gap-1 disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {resendingAnnId === a.id
                        ? isTr
                          ? 'Gönderiliyor...'
                          : 'Sending...'
                        : isTr
                        ? 'Tekrar Gönder'
                        : 'Resend'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAnnId(a.id);
                      setAnnTitleTr(a.titleTr);
                      setAnnTitleEn(a.titleEn);
                      setAnnBodyTr(a.bodyTr);
                      setAnnBodyEn(a.bodyEn);
                      setAnnTimeLabel(a.timeLabel);
                    }}
                    className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAnnouncement(a)}
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. SPONSORS & PHOTO WALL */}
      {section === 'community' && (
        <AdminCommunityTab lang={lang} getToken={getToken} onNotify={onNotify} />
      )}

      {/* 7. VENUES EDITOR */}
      {section === 'venues' && (
        <div className="space-y-4">
          {editingVenue && (
            <form
              onSubmit={(e) => void handleSaveVenue(e)}
              className="bg-white rounded-2xl border border-koha-200 p-5 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  {editingVenue.zoneKey} — {isTr ? 'Mekan Düzenle' : 'Edit Venue Zone'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingVenue(null)}
                  className="p-1.5 rounded-lg bg-stone-100 text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  maxLength={160}
                  value={venTitleTr}
                  onChange={(e) => setVenTitleTr(e.target.value)}
                  placeholder="Başlık (TR)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  maxLength={160}
                  value={venTitleEn}
                  onChange={(e) => setVenTitleEn(e.target.value)}
                  placeholder="Title (EN)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  maxLength={100}
                  value={venBadge}
                  onChange={(e) => setVenBadge(e.target.value)}
                  placeholder={isTr ? 'Rozet (ör. 500 Kişi • Doğu Kanadı)' : 'Capacity / Wing badge'}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <textarea
                  rows={2}
                  maxLength={1500}
                  value={venDescTr}
                  onChange={(e) => setVenDescTr(e.target.value)}
                  placeholder="Açıklama (TR)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <textarea
                  rows={2}
                  maxLength={1500}
                  value={venDescEn}
                  onChange={(e) => setVenDescEn(e.target.value)}
                  placeholder="Description (EN)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  maxLength={600}
                  value={venDirTr}
                  onChange={(e) => setVenDirTr(e.target.value)}
                  placeholder="Yön Tarifi (TR)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  maxLength={600}
                  value={venDirEn}
                  onChange={(e) => setVenDirEn(e.target.value)}
                  placeholder="Directions (EN)"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
                <input
                  type="text"
                  maxLength={160}
                  value={venWifi}
                  onChange={(e) => setVenWifi(e.target.value)}
                  placeholder="Wi-Fi / Erişim Bilgisi"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs"
                />
                <select
                  value={venNextSessionId}
                  onChange={(e) => setVenNextSessionId(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
                >
                  <option value="">{isTr ? 'Sıradaki oturum yok' : 'No linked next session'}</option>
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      Day {s.day} • {isTr ? s.titleTr : s.titleEn}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-koha-600 hover:bg-koha-700 text-white text-xs font-bold"
                >
                  {isTr ? 'Mekanı Kaydet' : 'Save Venue'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {venues.map((v) => {
              const nextSes = v.nextSessionId
                ? sessions.find((s) => s.id === v.nextSessionId)
                : null;
              return (
                <div
                  key={v.id}
                  className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-koha-50 text-koha-700 text-[10px] font-bold">
                      {v.badge}
                    </span>
                    <p className="text-sm font-bold text-slate-900">
                      {isTr ? v.titleTr : v.titleEn}
                    </p>
                    <p className="text-xs text-slate-500">📶 {v.wifi}</p>
                    {nextSes && (
                      <p className="text-[11px] font-semibold text-bosphorus-700 truncate">
                        → {isTr ? nextSes.titleTr : nextSes.titleEn}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditVenue(v)}
                    className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
};
