import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Contact, Download, Eye, EyeOff, Maximize2, Save, Share2, ShieldCheck, Sun, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AttendeeBadge, Lang } from '../types';

interface VCardState {
  org: string;
  department: string;
  title: string;
  phone: string;
  email: string;
  website: string;
  shareDepartment: boolean;
  sharePhone: boolean;
  shareEmail: boolean;
  shareWebsite: boolean;
}

interface VCardSectionProps {
  user: User;
  badge: AttendeeBadge;
  lang: Lang;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
  onOpenKvkk?: (tab?: 'notice' | 'consent') => void;
}

interface CountryCode {
  iso: string;
  flag: string;
  dial: string;
  name: string;
  /** '#' represents a digit; all other characters are auto-inserted separators for UI display only. */
  pattern: string;
  example: string;
}

const COUNTRY_CODES: CountryCode[] = [
  { iso: 'TR', flag: '🇹🇷', dial: '+90', name: 'Türkiye', pattern: '(###) ###-##-##', example: '(542) 567-89-06' },
  { iso: 'US', flag: '🇺🇸', dial: '+1', name: 'USA / Canada', pattern: '(###) ###-####', example: '(555) 123-4567' },
  { iso: 'GB', flag: '🇬🇧', dial: '+44', name: 'UK', pattern: '#### ######', example: '7911 123456' },
  { iso: 'DE', flag: '🇩🇪', dial: '+49', name: 'Germany', pattern: '### #### ####', example: '151 2345 6789' },
  { iso: 'FR', flag: '🇫🇷', dial: '+33', name: 'France', pattern: '# ## ## ## ##', example: '6 12 34 56 78' },
  { iso: 'NL', flag: '🇳🇱', dial: '+31', name: 'Netherlands', pattern: '# #### ####', example: '6 1234 5678' },
  { iso: 'ES', flag: '🇪🇸', dial: '+34', name: 'Spain', pattern: '### ### ###', example: '612 345 678' },
  { iso: 'IT', flag: '🇮🇹', dial: '+39', name: 'Italy', pattern: '### ### ####', example: '312 345 6789' },
  { iso: 'PL', flag: '🇵🇱', dial: '+48', name: 'Poland', pattern: '### ### ###', example: '501 234 567' },
  { iso: 'SE', flag: '🇸🇪', dial: '+46', name: 'Sweden', pattern: '##-### ## ##', example: '70-123 45 67' },
  { iso: 'NO', flag: '🇳🇴', dial: '+47', name: 'Norway', pattern: '### ## ###', example: '412 34 567' },
  { iso: 'FI', flag: '🇫🇮', dial: '+358', name: 'Finland', pattern: '## ### ####', example: '40 123 4567' },
  { iso: 'DK', flag: '🇩🇰', dial: '+45', name: 'Denmark', pattern: '## ## ## ##', example: '20 12 34 56' },
  { iso: 'CH', flag: '🇨🇭', dial: '+41', name: 'Switzerland', pattern: '## ### ## ##', example: '79 123 45 67' },
  { iso: 'AT', flag: '🇦🇹', dial: '+43', name: 'Austria', pattern: '### #######', example: '664 1234567' },
  { iso: 'BE', flag: '🇧🇪', dial: '+32', name: 'Belgium', pattern: '### ## ## ##', example: '470 12 34 56' },
  { iso: 'PT', flag: '🇵🇹', dial: '+351', name: 'Portugal', pattern: '### ### ###', example: '912 345 678' },
  { iso: 'IE', flag: '🇮🇪', dial: '+353', name: 'Ireland', pattern: '## ### ####', example: '85 123 4567' },
  { iso: 'CZ', flag: '🇨🇿', dial: '+420', name: 'Czechia', pattern: '### ### ###', example: '601 123 456' },
  { iso: 'GR', flag: '🇬🇷', dial: '+30', name: 'Greece', pattern: '### ### ####', example: '691 234 5678' },
  { iso: 'BG', flag: '🇧🇬', dial: '+359', name: 'Bulgaria', pattern: '## ### ####', example: '88 123 4567' },
  { iso: 'RO', flag: '🇷🇴', dial: '+40', name: 'Romania', pattern: '### ### ###', example: '712 345 678' },
  { iso: 'HU', flag: '🇭🇺', dial: '+36', name: 'Hungary', pattern: '## ### ####', example: '20 123 4567' },
  { iso: 'AZ', flag: '🇦🇿', dial: '+994', name: 'Azerbaijan', pattern: '(##) ###-##-##', example: '(50) 123-45-67' },
  { iso: 'GE', flag: '🇬🇪', dial: '+995', name: 'Georgia', pattern: '### ##-##-##', example: '599 12-34-56' },
  { iso: 'UA', flag: '🇺🇦', dial: '+380', name: 'Ukraine', pattern: '(##) ###-##-##', example: '(50) 123-45-67' },
  { iso: 'RU', flag: '🇷🇺', dial: '+7', name: 'Russia / KZ', pattern: '(###) ###-##-##', example: '(912) 345-67-89' },
  { iso: 'NZ', flag: '🇳🇿', dial: '+64', name: 'New Zealand', pattern: '## ### ####', example: '21 123 4567' },
  { iso: 'AU', flag: '🇦🇺', dial: '+61', name: 'Australia', pattern: '### ### ###', example: '412 345 678' },
  { iso: 'JP', flag: '🇯🇵', dial: '+81', name: 'Japan', pattern: '##-####-####', example: '90-1234-5678' },
  { iso: 'KR', flag: '🇰🇷', dial: '+82', name: 'South Korea', pattern: '##-####-####', example: '10-1234-5678' },
  { iso: 'CN', flag: '🇨🇳', dial: '+86', name: 'China', pattern: '### #### ####', example: '138 1234 5678' },
  { iso: 'IN', flag: '🇮🇳', dial: '+91', name: 'India', pattern: '##### #####', example: '98765 43210' },
  { iso: 'PK', flag: '🇵🇰', dial: '+92', name: 'Pakistan', pattern: '### #######', example: '300 1234567' },
  { iso: 'SG', flag: '🇸🇬', dial: '+65', name: 'Singapore', pattern: '#### ####', example: '8123 4567' },
  { iso: 'MY', flag: '🇲🇾', dial: '+60', name: 'Malaysia', pattern: '##-### ####', example: '12-345 6789' },
  { iso: 'ID', flag: '🇮🇩', dial: '+62', name: 'Indonesia', pattern: '###-####-####', example: '812-3456-7890' },
  { iso: 'PH', flag: '🇵🇭', dial: '+63', name: 'Philippines', pattern: '### ### ####', example: '917 123 4567' },
  { iso: 'AE', flag: '🇦🇪', dial: '+971', name: 'UAE', pattern: '## ### ####', example: '50 123 4567' },
  { iso: 'SA', flag: '🇸🇦', dial: '+966', name: 'Saudi Arabia', pattern: '## ### ####', example: '50 123 4567' },
  { iso: 'QA', flag: '🇶🇦', dial: '+974', name: 'Qatar', pattern: '#### ####', example: '3312 3456' },
  { iso: 'EG', flag: '🇪🇬', dial: '+20', name: 'Egypt', pattern: '## #### ####', example: '10 1234 5678' },
  { iso: 'MA', flag: '🇲🇦', dial: '+212', name: 'Morocco', pattern: '###-######', example: '612-345678' },
  { iso: 'ZA', flag: '🇿🇦', dial: '+27', name: 'South Africa', pattern: '## ### ####', example: '82 123 4567' },
  { iso: 'KE', flag: '🇰🇪', dial: '+254', name: 'Kenya', pattern: '### ######', example: '712 345678' },
  { iso: 'NG', flag: '🇳🇬', dial: '+234', name: 'Nigeria', pattern: '### ### ####', example: '802 123 4567' },
  { iso: 'BR', flag: '🇧🇷', dial: '+55', name: 'Brazil', pattern: '(##) #####-####', example: '(11) 98765-4321' },
  { iso: 'AR', flag: '🇦🇷', dial: '+54', name: 'Argentina', pattern: '## ####-####', example: '11 1234-5678' },
  { iso: 'MX', flag: '🇲🇽', dial: '+52', name: 'Mexico', pattern: '## #### ####', example: '55 1234 5678' },
  { iso: 'CL', flag: '🇨🇱', dial: '+56', name: 'Chile', pattern: '# #### ####', example: '9 1234 5678' },
  { iso: 'CO', flag: '🇨🇴', dial: '+57', name: 'Colombia', pattern: '### ### ####', example: '300 123 4567' },
];

const SORTED_DIALS = [...COUNTRY_CODES].sort((a, b) => b.dial.length - a.dial.length);

function getCountryByDial(dial: string): CountryCode {
  return COUNTRY_CODES.find((c) => c.dial === dial) || COUNTRY_CODES[0];
}

/**
 * Formats national digits visually for the UI using the selected country's pattern.
 * Example (+90): "5425678906" -> "(542) 567-89-06"
 * Never used in vCard / QR / storage; those always receive clean E.164 via composePhone().
 */
function formatPhoneDisplay(dial: string, raw: string): string {
  let digits = raw.replace(/[^\d]/g, '');
  const dialDigits = dial.replace(/[^\d]/g, '');
  if (raw.trim().startsWith('+') && digits.startsWith(dialDigits)) {
    digits = digits.slice(dialDigits.length);
  }
  digits = digits.replace(/^0+/, '');
  if (!digits) return '';

  const pattern = getCountryByDial(dial).pattern;
  const maxPatternDigits = (pattern.match(/#/g) || []).length;
  let out = '';
  let di = 0;

  for (let pi = 0; pi < pattern.length && di < digits.length; pi++) {
    const ch = pattern[pi];
    if (ch === '#') {
      out += digits[di++];
    } else {
      out += ch;
    }
  }
  // If user enters extra digits beyond the common mobile pattern, append them spaced cleanly
  if (di < digits.length) {
    const extra = digits.slice(di, maxPatternDigits + 4);
    if (extra) out += ` ${extra}`;
  }
  return out;
}

function splitPhone(raw: string): { dial: string; local: string } {
  const cleaned = raw.trim();
  if (!cleaned) return { dial: '+90', local: '' };
  if (cleaned.startsWith('+')) {
    const compact = cleaned.replace(/[^\d+]/g, '');
    const match = SORTED_DIALS.find((c) => compact.startsWith(c.dial));
    if (match) {
      return {
        dial: match.dial,
        local: formatPhoneDisplay(match.dial, compact.slice(match.dial.length)),
      };
    }
  }
  return { dial: '+90', local: formatPhoneDisplay('+90', cleaned) };
}

/** Produces clean E.164 format (e.g. "+905425678906") for QR, .vcf, and storage. */
function composePhone(dial: string, local: string): string {
  const raw = local.trim();
  if (!raw) return '';
  if (raw.startsWith('+')) {
    const digitsOnly = raw.replace(/[^\d]/g, '');
    return digitsOnly ? `+${digitsOnly}` : '';
  }
  const digits = raw.replace(/[^\d]/g, '').replace(/^0+/, '');
  if (!digits) return '';
  return `${dial}${digits}`;
}

function escapeVCard(v: string): string {
  return v.replace(/\\/g, '\\\\').replace(/\r?\n/g, ' ').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

function splitName(fullName: string): { first: string; last: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { first: parts[0] || '', last: '' };
  const last = parts[parts.length - 1];
  const first = parts.slice(0, -1).join(' ');
  return { first, last };
}

export const VCardSection: React.FC<VCardSectionProps> = ({
  user,
  badge,
  lang,
  onNotify,
  onOpenKvkk,
}) => {
  const isTr = lang === 'tr';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [phoneCode, setPhoneCode] = useState<string>('+90');
  const [data, setData] = useState<VCardState>({
    org: '',
    department: '',
    title: '',
    phone: '',
    email: '',
    website: '',
    shareDepartment: true,
    sharePhone: true,
    shareEmail: true,
    shareWebsite: true,
  });

  useEffect(() => {
    let active = true;
    user
      .getIdToken()
      .then((token) =>
        fetch('/api/badge/vcard', { headers: { Authorization: `Bearer ${token}` } })
      )
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { vcard?: Partial<VCardState> | null } | null) => {
        if (!active || !d?.vcard) return;
        const v = d.vcard;
        const parsedPhone = splitPhone(String(v.phone || ''));
        setPhoneCode(parsedPhone.dial);
        setData({
          org: String(v.org || ''),
          department: String(v.department || ''),
          title: String(v.title || ''),
          phone: parsedPhone.local,
          email: String(v.email || ''),
          website: String(v.website || ''),
          shareDepartment: v.shareDepartment !== false,
          sharePhone: v.sharePhone !== false,
          shareEmail: v.shareEmail !== false,
          shareWebsite: v.shareWebsite !== false,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const effectiveOrg = data.org.trim();
  const effectiveDept = data.shareDepartment ? data.department.trim() : '';
  const fullPhone = useMemo(() => composePhone(phoneCode, data.phone), [phoneCode, data.phone]);

  // RFC 2426 vCard 3.0 formatted with N:Last;First;;; and ORG:Org;Dept
  const vcardText = useMemo(() => {
    const { first, last } = splitName(badge.name);
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${escapeVCard(last)};${escapeVCard(first)};;;`,
      `FN:${escapeVCard(badge.name.trim())}`,
    ];
    if (effectiveOrg || effectiveDept) {
      lines.push(
        effectiveDept
          ? `ORG:${escapeVCard(effectiveOrg)};${escapeVCard(effectiveDept)}`
          : `ORG:${escapeVCard(effectiveOrg)}`
      );
    }
    if (data.title.trim()) lines.push(`TITLE:${escapeVCard(data.title.trim())}`);
    if (data.sharePhone && fullPhone) {
      lines.push(`TEL;TYPE=CELL,VOICE:${fullPhone}`);
    }
    if (data.shareEmail && data.email.trim()) {
      lines.push(`EMAIL;TYPE=INTERNET:${data.email.trim()}`);
    }
    if (data.shareWebsite && data.website.trim()) {
      const url = /^https?:\/\//i.test(data.website.trim())
        ? data.website.trim()
        : `https://${data.website.trim()}`;
      lines.push(`URL:${url}`);
    }
    lines.push(`NOTE:KohaCon27 Istanbul (${badge.regId})`);
    lines.push('END:VCARD');
    return `${lines.join('\r\n')}\r\n`;
  }, [badge.name, badge.regId, effectiveOrg, effectiveDept, fullPhone, data]);

  const includedFields = useMemo(() => {
    const items: string[] = [];
    if (effectiveOrg) items.push(isTr ? 'Kurum' : 'Org');
    if (effectiveDept) items.push(isTr ? 'Departman' : 'Dept');
    if (data.title.trim()) items.push(isTr ? 'Unvan' : 'Title');
    if (data.sharePhone && fullPhone) items.push(isTr ? 'Telefon' : 'Phone');
    if (data.shareEmail && data.email.trim()) items.push(isTr ? 'E-posta' : 'Email');
    if (data.shareWebsite && data.website.trim()) items.push(isTr ? 'Web' : 'Web');
    return items;
  }, [effectiveOrg, effectiveDept, data.title, data.sharePhone, fullPhone, data.shareEmail, data.email, data.shareWebsite, data.website, isTr]);

  // Render inline QR
  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, vcardText, {
      width: 220,
      margin: 3,
      errorCorrectionLevel: 'M',
      color: { dark: '#000000', light: '#ffffff' },
    }).catch(() => {});
  }, [vcardText]);

  // Render fullscreen QR + keep screen awake (Wake Lock API)
  useEffect(() => {
    if (!fullscreenOpen) return;
    if (fullCanvasRef.current) {
      const c = fullCanvasRef.current;
      QRCode.toCanvas(c, vcardText, {
        width: 720,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#000000', light: '#ffffff' },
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
  }, [fullscreenOpen, vcardText]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasAnyData = Boolean(
      data.org.trim() ||
        data.department.trim() ||
        data.title.trim() ||
        data.phone.trim() ||
        data.email.trim() ||
        data.website.trim()
    );
    if (hasAnyData && !kvkkAccepted) {
      onNotify(
        isTr
          ? 'Bilgilerinizi kaydetmek için lütfen KVKK açık rıza kutusunu işaretleyin.'
          : 'Please check the KVKK explicit consent box before saving personal details.',
        'warning'
      );
      return;
    }
    setBusy(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/badge/vcard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...data, org: effectiveOrg, phone: fullPhone }),
      });
      if (!res.ok) throw new Error('save_failed');
      if (hasAnyData && kvkkAccepted) {
        void fetch('/api/privacy/consent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ vcardSharing: true }),
        }).catch(() => {});
      }
      onNotify(
        isTr
          ? 'Kartvizit bilgileriniz kaydedildi.'
          : 'Business card settings saved.',
        'success'
      );
    } catch {
      onNotify(
        isTr ? 'Kartvizit kaydedilemedi.' : 'Could not save business card.',
        'warning'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadVcf = () => {
    const blob = new Blob([vcardText], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${badge.regId}.vcf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleShareWhatsApp = async () => {
    const summaryLines = [
      `*${badge.name}*`,
      effectiveOrg ? `${effectiveOrg}` : '',
      effectiveDept ? `${effectiveDept}` : '',
      data.title.trim() ? `${data.title.trim()}` : '',
      data.sharePhone && fullPhone ? `📞 ${fullPhone}` : '',
      data.shareEmail && data.email.trim() ? `✉️ ${data.email.trim()}` : '',
      data.shareWebsite && data.website.trim() ? `🔗 ${data.website.trim()}` : '',
      `KohaCon27 İstanbul (${badge.regId})`,
    ].filter(Boolean);
    const shareText = summaryLines.join('\n');

    try {
      const qrDataUrl = await QRCode.toDataURL(vcardText, {
        width: 512,
        margin: 4,
        errorCorrectionLevel: 'M',
        color: { dark: '#000000', light: '#ffffff' },
      });
      const blob = await (await fetch(qrDataUrl)).blob();
      const file = new File([blob], `${badge.regId}-vcard-qr.png`, { type: 'image/png' });

      // Prefer native share sheet on mobile so user can send the actual QR image to WhatsApp
      const navShare = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (navigator.share && navShare.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${badge.name} — KohaCon27`,
          text: shareText,
        });
        return;
      }

      // Desktop / fallback: download PNG QR and open WhatsApp Web with formatted contact info
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${badge.regId}-vcard-qr.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      window.open(
        `https://wa.me/?text=${encodeURIComponent(shareText)}`,
        '_blank',
        'noopener,noreferrer'
      );
      onNotify(
        isTr
          ? 'QR görseli indirildi ve WhatsApp açıldı.'
          : 'QR image downloaded and WhatsApp opened.',
        'success'
      );
    } catch {
      // Fallback: open WhatsApp with text only if user cancelled share or error occurred
      window.open(
        `https://wa.me/?text=${encodeURIComponent(shareText)}`,
        '_blank',
        'noopener,noreferrer'
      );
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-5 flex flex-col items-center text-center space-y-3">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-koha-50 text-koha-700 text-[10px] font-bold">
          <Contact className="w-3.5 h-3.5" />
          <span>{isTr ? 'Dijital Kartvizit (vCard QR)' : 'Digital Business Card (vCard)'}</span>
        </div>

        <button
          type="button"
          onClick={() => setFullscreenOpen(true)}
          className="group relative p-3 rounded-2xl bg-white border-2 border-stone-200 hover:border-koha-500 shadow-inner transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-koha-500"
          aria-label={isTr ? 'QR kodu tam ekran aç' : 'Open QR code fullscreen'}
        >
          <canvas ref={canvasRef} className="w-[195px] h-[195px]" />
          <span className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 text-white text-[10px] font-bold group-hover:bg-koha-600 transition">
            <Maximize2 className="w-3 h-3" />
            {isTr ? 'Tam ekran için QR’a dokunun' : 'Tap QR for fullscreen'}
          </span>
        </button>

        <div className="space-y-0.5">
          <p className="text-xs font-extrabold text-slate-900">{badge.name}</p>
          {effectiveOrg && <p className="text-[11px] font-semibold text-slate-600">{effectiveOrg}</p>}
          <p className="text-[11px] text-slate-500 max-w-xs leading-snug pt-0.5">
            {isTr
              ? 'Telefon kamerasıyla okutulduğunda “Yeni Kişi Oluştur” ekranı açılır.'
              : 'Scanning with a phone camera opens “Create New Contact” directly.'}
          </p>
          <p className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5 inline-flex items-center gap-1 mt-1">
            {includedFields.length > 0
              ? `${isTr ? 'QR/VCF içeriği:' : 'In QR/VCF:'} ${includedFields.join(' • ')}`
              : isTr
              ? 'QR/VCF içeriği: Yalnızca ad ve kayıt no'
              : 'In QR/VCF: Name & reg ID only'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 w-full">
          <button
            type="button"
            onClick={() => void handleShareWhatsApp()}
            className="flex-1 min-w-[150px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
          >
            <Share2 className="w-3.5 h-3.5" />
            {isTr ? 'WhatsApp’ta Paylaş' : 'Share on WhatsApp'}
          </button>
          <button
            type="button"
            onClick={handleDownloadVcf}
            className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5 text-koha-600" />
            .vcf
          </button>
        </div>
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="lg:col-span-7 space-y-3">
        <div>
          <h4 className="text-sm font-extrabold text-slate-900">
            {isTr ? 'İletişim & Gizlilik Ayarları' : 'Contact & Privacy Settings'}
          </h4>
          <p className="text-[11px] text-slate-500">
            {isTr
              ? 'Varsayılan olarak hiçbir bilgi dolu değildir. Girdiğiniz alanlar QR ve .vcf dosyasına otomatik eklenir; isterseniz “Gizli” yapabilirsiniz.'
              : 'No data is pre-filled by default. Fields you enter are automatically included in QR & .vcf; toggle to hide anytime.'}
          </p>
        </div>

        <input
          type="text"
          maxLength={160}
          value={data.org}
          onChange={(e) => setData((p) => ({ ...p, org: e.target.value }))}
          placeholder={isTr ? 'Kurum / Şirket' : 'Organization / Company'}
          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs"
        />

        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={160}
              value={data.department}
              onChange={(e) =>
                setData((p) => ({ ...p, department: e.target.value }))
              }
              placeholder={isTr ? 'Departman / Birim (ör. Kütüphane, BT)' : 'Department / Unit'}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs"
            />
            <button
              type="button"
              onClick={() => setData((p) => ({ ...p, shareDepartment: !p.shareDepartment }))}
              className={`px-3 py-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 shrink-0 transition ${
                data.shareDepartment
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-stone-100 text-slate-500 border-stone-200'
              }`}
            >
              {data.shareDepartment ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {data.shareDepartment ? (isTr ? 'Açık' : 'Shown') : isTr ? 'Gizli' : 'Hidden'}
            </button>
          </div>
          {data.department.trim() && !data.shareDepartment && (
            <p className="text-[10px] font-semibold text-amber-700 pl-1">
              {isTr
                ? 'Departman girildi ama şu an QR/VCF’te gizli — göstermek için “Gizli” düğmesine basın.'
                : 'Department entered but currently hidden from QR/VCF — tap “Hidden” to show.'}
            </p>
          )}
        </div>

        <input
          type="text"
          maxLength={120}
          value={data.title}
          onChange={(e) => setData((p) => ({ ...p, title: e.target.value }))}
          placeholder={isTr ? 'Unvan / Görev (ör. Kütüphaneci, Geliştirici)' : 'Title / Role'}
          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs"
        />

        <div className="space-y-1">
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <select
              value={phoneCode}
              onChange={(e) => {
                const nextDial = e.target.value;
                setPhoneCode(nextDial);
                setData((p) => {
                  const formatted = formatPhoneDisplay(nextDial, p.phone);
                  return {
                    ...p,
                    phone: formatted,
                    sharePhone: formatted.trim().length > 0 ? true : p.sharePhone,
                  };
                });
              }}
              aria-label={isTr ? 'Ülke kodu' : 'Country code'}
              className="px-2.5 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold shrink-0 max-w-[132px]"
            >
              {COUNTRY_CODES.map((c) => (
                <option key={c.iso} value={c.dial}>
                  {c.flag} {c.dial} ({c.iso})
                </option>
              ))}
            </select>
            <input
              type="tel"
              inputMode="tel"
              maxLength={32}
              value={data.phone}
              onChange={(e) => {
                const rawVal = e.target.value;
                setData((p) => {
                  const prevDigits = p.phone.replace(/[^\d]/g, '');
                  const nextDigitsRaw = rawVal.replace(/[^\d]/g, '');
                  let nextInput = rawVal;
                  // Make deleting across auto-inserted separators (), -, or spaces feel effortless
                  if (
                    rawVal.length < p.phone.length &&
                    nextDigitsRaw === prevDigits &&
                    prevDigits.length > 0
                  ) {
                    nextInput = prevDigits.slice(0, -1);
                  }
                  const formatted = formatPhoneDisplay(phoneCode, nextInput);
                  return {
                    ...p,
                    phone: formatted,
                    sharePhone: formatted.trim().length > 0 ? true : false,
                  };
                });
              }}
              placeholder={getCountryByDial(phoneCode).example}
              className="flex-1 min-w-[135px] px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs font-mono tracking-wide"
            />
            <button
              type="button"
              onClick={() => setData((p) => ({ ...p, sharePhone: !p.sharePhone }))}
              className={`px-3 py-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 shrink-0 transition ${
                data.sharePhone
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-stone-100 text-slate-500 border-stone-200'
              }`}
            >
              {data.sharePhone ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {data.sharePhone ? (isTr ? 'Açık' : 'Shown') : isTr ? 'Gizli' : 'Hidden'}
            </button>
          </div>
          {fullPhone && data.sharePhone && (
            <p className="text-[10px] text-slate-500 pl-1 font-mono">
              {isTr ? 'QR & .vcf kaydı:' : 'Saved in QR & .vcf:'}{' '}
              <span className="font-bold text-slate-700">{fullPhone}</span>
            </p>
          )}
          {data.phone.trim() && !data.sharePhone && (
            <p className="text-[10px] font-semibold text-amber-700 pl-1">
              {isTr
                ? 'Telefon girildi ama şu an QR/VCF’te gizli — göstermek için “Gizli” düğmesine basın.'
                : 'Phone entered but currently hidden from QR/VCF — tap “Hidden” to show.'}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <input
              type="email"
              maxLength={160}
              value={data.email}
              onChange={(e) => {
                const val = e.target.value;
                setData((p) => ({
                  ...p,
                  email: val,
                  shareEmail: val.trim().length > 0 ? true : false,
                }));
              }}
              placeholder={isTr ? 'E-posta adresi' : 'Email address'}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs"
            />
            <button
              type="button"
              onClick={() => setData((p) => ({ ...p, shareEmail: !p.shareEmail }))}
              className={`px-3 py-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 shrink-0 transition ${
                data.shareEmail
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-stone-100 text-slate-500 border-stone-200'
              }`}
            >
              {data.shareEmail ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {data.shareEmail ? (isTr ? 'Açık' : 'Shown') : isTr ? 'Gizli' : 'Hidden'}
            </button>
          </div>
          {data.email.trim() && !data.shareEmail && (
            <p className="text-[10px] font-semibold text-amber-700 pl-1">
              {isTr
                ? 'E-posta girildi ama şu an QR/VCF’te gizli — göstermek için “Gizli” düğmesine basın.'
                : 'Email entered but currently hidden from QR/VCF — tap “Hidden” to show.'}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={240}
              value={data.website}
              onChange={(e) => {
                const val = e.target.value;
                setData((p) => ({
                  ...p,
                  website: val,
                  shareWebsite: val.trim().length > 0 ? true : false,
                }));
              }}
              placeholder="LinkedIn / GitHub / Web (https://...)"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs"
            />
            <button
              type="button"
              onClick={() => setData((p) => ({ ...p, shareWebsite: !p.shareWebsite }))}
              className={`px-3 py-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 shrink-0 transition ${
                data.shareWebsite
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-stone-100 text-slate-500 border-stone-200'
              }`}
            >
              {data.shareWebsite ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {data.shareWebsite ? (isTr ? 'Açık' : 'Shown') : isTr ? 'Gizli' : 'Hidden'}
            </button>
          </div>
          {data.website.trim() && !data.shareWebsite && (
            <p className="text-[10px] font-semibold text-amber-700 pl-1">
              {isTr
                ? 'Web sitesi girildi ama şu an QR/VCF’te gizli — göstermek için “Gizli” düğmesine basın.'
                : 'Website entered but currently hidden from QR/VCF — tap “Hidden” to show.'}
            </p>
          )}
        </div>

        <label className="flex items-start gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50/70 text-[11px] text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={kvkkAccepted}
            onChange={(e) => setKvkkAccepted(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-koha-600 shrink-0"
          />
          <span className="leading-snug">
            {isTr
              ? 'Girdiğim ve paylaşımını açtığım bilgilerin Kartvizit QR kodumda yer alması ve Google Cloud (europe-west2, Londra) altyapısında saklanması için '
              : 'I explicitly consent to the fields I enter and enable being stored on Google Cloud (europe-west2, London) for my vCard QR under the '}
            {onOpenKvkk ? (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenKvkk('notice');
                }}
                className="font-bold text-koha-700 underline hover:text-koha-800"
              >
                {isTr ? 'KVKK Aydınlatma Metni & Açık Rıza' : 'KVKK Privacy Notice & Consent'}
              </button>
            ) : (
              <span className="font-bold text-slate-800">
                {isTr ? 'KVKK Aydınlatma Metni' : 'KVKK Privacy Notice'}
              </span>
            )}
            {isTr ? ' kapsamında açık rıza veriyorum.' : '.'}
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={busy}
            className="flex-1 min-w-[160px] py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <Save className="w-3.5 h-3.5" />
            {busy
              ? isTr
                ? 'Kaydediliyor...'
                : 'Saving...'
              : isTr
              ? 'Kartviziti Kaydet'
              : 'Save Business Card'}
          </button>
          {onOpenKvkk && (
            <button
              type="button"
              onClick={() => onOpenKvkk('notice')}
              className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-koha-600" />
              {isTr ? 'KVKK & Veri Silme' : 'KVKK & Erasure'}
            </button>
          )}
        </div>
      </form>

      {/* FULLSCREEN EDGE-TO-EDGE PURE-WHITE QR MODAL */}
      {fullscreenOpen && (
        <div
          onClick={() => setFullscreenOpen(false)}
          className="fixed inset-0 z-[95] flex flex-col items-center justify-between px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center overflow-hidden"
          style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
        >
          <div className="w-full flex items-center justify-between gap-2 px-1 shrink-0" onClick={(e) => e.stopPropagation()}>
            <div className="text-left min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 truncate">{badge.name}</h3>
              {effectiveOrg && <p className="text-[11px] font-semibold text-slate-600 truncate">{effectiveOrg}</p>}
            </div>
            <button
              type="button"
              onClick={() => setFullscreenOpen(false)}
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
                ref={fullCanvasRef}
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
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleShareWhatsApp()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Share2 className="w-4 h-4" />
                {isTr ? 'WhatsApp’ta Paylaş' : 'Share on WhatsApp'}
              </button>
              <button
                type="button"
                onClick={() => setFullscreenOpen(false)}
                className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-800 text-xs font-bold"
              >
                {isTr ? 'Kapat' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
