import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Contact, Download, Eye, EyeOff, Save } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AttendeeBadge, Lang } from '../types';

interface VCardState {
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
}

function escapeVCard(v: string): string {
  return v.replace(/\\/g, '\\\\').replace(/\r?\n/g, ' ').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

export const VCardSection: React.FC<VCardSectionProps> = ({ user, badge, lang, onNotify }) => {
  const isTr = lang === 'tr';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<VCardState>({
    title: '',
    phone: '',
    email: user.email || '',
    website: '',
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
        setData({
          title: String(v.title || ''),
          phone: String(v.phone || ''),
          email: String(v.email || user.email || ''),
          website: String(v.website || ''),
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

  const vcardText = useMemo(() => {
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${escapeVCard(badge.name)}`,
      `N:${escapeVCard(badge.name)};;;;`,
      `ORG:${escapeVCard(badge.org)}`,
    ];
    if (data.title.trim()) lines.push(`TITLE:${escapeVCard(data.title.trim())}`);
    if (data.sharePhone && data.phone.trim()) {
      lines.push(`TEL;TYPE=CELL:${data.phone.trim().replace(/\s+/g, '')}`);
    }
    if (data.shareEmail && data.email.trim()) {
      lines.push(`EMAIL:${data.email.trim()}`);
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
  }, [badge, data]);

  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, vcardText, {
      width: 210,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    }).catch(() => {});
  }, [vcardText]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/badge/vcard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('save_failed');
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

  return (
    <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-5 flex flex-col items-center text-center space-y-3">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-koha-50 text-koha-700 text-[10px] font-bold">
          <Contact className="w-3.5 h-3.5" />
          <span>{isTr ? 'Dijital Kartvizit (vCard QR)' : 'Digital Business Card (vCard)'}</span>
        </div>
        <div className="p-3 rounded-2xl bg-white border border-stone-200 shadow-inner">
          <canvas ref={canvasRef} className="w-[190px] h-[190px]" />
        </div>
        <p className="text-[11px] text-slate-500 max-w-xs leading-snug">
          {isTr
            ? 'Bu QR kodu telefon kamerasıyla okutan kişi sizi tek dokunuşla rehberine ekleyebilir.'
            : 'Anyone who scans this QR code can save your selected contact details directly to their phone.'}
        </p>
        <button
          type="button"
          onClick={handleDownloadVcf}
          className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition"
        >
          <Download className="w-3.5 h-3.5 text-koha-600" />
          {isTr ? 'Rehber Dosyası (.vcf) İndir' : 'Download Contact (.vcf)'}
        </button>
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="lg:col-span-7 space-y-3">
        <div>
          <h4 className="text-sm font-extrabold text-slate-900">
            {isTr ? 'İletişim & Gizlilik Ayarları' : 'Contact & Privacy Settings'}
          </h4>
          <p className="text-[11px] text-slate-500">
            {isTr
              ? 'Giriş yaka kartı QR kodunuz kişisel veri içermez. Kartvizit QR kodunda yalnızca işaretlediğiniz alanlar paylaşılır.'
              : 'Your check-in badge QR stays PII-free. Only fields you toggle ON appear in this vCard QR.'}
          </p>
        </div>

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

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 rounded-xl bg-koha-600 hover:bg-koha-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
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
      </form>
    </div>
  );
};
