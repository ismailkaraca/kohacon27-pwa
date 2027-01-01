import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Contact, Download, Eye, EyeOff, Maximize2, Save, Share2, ShieldCheck, Sun, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AttendeeBadge, Lang } from '../types';

interface VCardState {
  org: string;
  title: string;
  phone: string;
  email: string;
  website: string;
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
  const [data, setData] = useState<VCardState>({
    org: '',
    title: '',
    phone: '',
    email: '',
    website: '',
    sharePhone: false,
    shareEmail: false,
    shareWebsite: false,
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
        setData({
          org: String(v.org || ''),
          title: String(v.title || ''),
          phone: String(v.phone || ''),
          email: String(v.email || ''),
          website: String(v.website || ''),
          sharePhone: Boolean(v.sharePhone),
          shareEmail: Boolean(v.shareEmail),
          shareWebsite: Boolean(v.shareWebsite),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const effectiveOrg = data.org.trim();

  // RFC 2426 vCard 3.0 formatted with N:Last;First;;; so iOS/Android camera offers "Create New Contact"
  const vcardText = useMemo(() => {
    const { first, last } = splitName(badge.name);
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${escapeVCard(last)};${escapeVCard(first)};;;`,
      `FN:${escapeVCard(badge.name.trim())}`,
    ];
    if (effectiveOrg) lines.push(`ORG:${escapeVCard(effectiveOrg)}`);
    if (data.title.trim()) lines.push(`TITLE:${escapeVCard(data.title.trim())}`);
    if (data.sharePhone && data.phone.trim()) {
      lines.push(`TEL;TYPE=CELL,VOICE:${data.phone.trim().replace(/\s+/g, '')}`);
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
    return lines.join('\r\n');
  }, [badge.name, badge.regId, effectiveOrg, data]);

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
      QRCode.toCanvas(fullCanvasRef.current, vcardText, {
        width: 380,
        margin: 3,
        errorCorrectionLevel: 'M',
        color: { dark: '#000000', light: '#ffffff' },
      }).catch(() => {});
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
        body: JSON.stringify({ ...data, org: effectiveOrg }),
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
      data.title.trim() ? `${data.title.trim()}` : '',
      data.sharePhone && data.phone.trim() ? `📞 ${data.phone.trim()}` : '',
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
              ? 'Giriş yaka kartı QR kodunuz kişisel veri içermez. Kartvizit QR kodunda kurum, ad ve işaretlediğiniz alanlar paylaşılır.'
              : 'Your check-in badge QR stays PII-free. Your vCard QR shares your name, organization, and toggled fields.'}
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

        <input
          type="text"
          maxLength={120}
          value={data.title}
          onChange={(e) => setData((p) => ({ ...p, title: e.target.value }))}
          placeholder={isTr ? 'Unvan / Görev (ör. Kütüphaneci, Geliştirici)' : 'Title / Role'}
          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs"
        />

        <div className="flex items-center gap-2">
          <input
            type="tel"
            maxLength={40}
            value={data.phone}
            onChange={(e) => setData((p) => ({ ...p, phone: e.target.value }))}
            placeholder={isTr ? 'Telefon (+90 5xx ...)' : 'Phone (+90 5xx ...)'}
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs"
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

        <div className="flex items-center gap-2">
          <input
            type="email"
            maxLength={160}
            value={data.email}
            onChange={(e) => setData((p) => ({ ...p, email: e.target.value }))}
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

        <div className="flex items-center gap-2">
          <input
            type="text"
            maxLength={240}
            value={data.website}
            onChange={(e) => setData((p) => ({ ...p, website: e.target.value }))}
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

      {/* FULLSCREEN PURE-WHITE QR MODAL */}
      {fullscreenOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setFullscreenOpen(false);
          }}
          className="fixed inset-0 z-[95] flex flex-col items-center justify-center p-6 text-center"
          style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
        >
          <button
            type="button"
            onClick={() => setFullscreenOpen(false)}
            className="absolute top-5 right-5 p-3 rounded-2xl bg-stone-100 hover:bg-stone-200 text-slate-800 shadow-sm"
            aria-label={isTr ? 'Kapat' : 'Close'}
          >
            <X className="w-6 h-6" />
          </button>

          <div className="space-y-4 max-w-md w-full flex flex-col items-center">
            <img
              src="/kohacon27-header-logo.png"
              alt="KohaCon27 İstanbul"
              className="h-10 w-auto object-contain"
            />
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">{badge.name}</h3>
              {effectiveOrg && <p className="text-sm font-semibold text-slate-600">{effectiveOrg}</p>}
              {data.title.trim() && <p className="text-xs text-slate-500">{data.title.trim()}</p>}
            </div>

            <div className="p-3 rounded-3xl bg-white border-2 border-slate-200 shadow-md">
              <canvas
                ref={fullCanvasRef}
                className="w-[min(80vw,52dvh)] h-[min(80vw,52dvh)] max-w-[360px] max-h-[360px]"
              />
            </div>

            <p className="text-xs font-bold text-slate-700">
              {isTr
                ? 'Kamerayla okutunca “Yeni Kişi Oluştur” seçeneği açılır.'
                : 'Scan with camera to open “Create New Contact”.'}
            </p>

            <p className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
              <Sun className="w-3.5 h-3.5 shrink-0" />
              {isTr
                ? 'Ekran açık tutuldu — daha hızlı okutma için parlaklığı en yükseğe alın.'
                : 'Screen kept awake — turn brightness up for fastest scanning.'}
            </p>

            <button
              type="button"
              onClick={() => void handleShareWhatsApp()}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Share2 className="w-4 h-4" />
              {isTr ? 'WhatsApp’ta Paylaş' : 'Share on WhatsApp'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
