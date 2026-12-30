import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Clock, MapPin, MessageSquarePlus, Moon, Radio, Sun, X } from 'lucide-react';
import type { SessionItem, SpeakerItem } from '../types';
import { HALLS } from '../data/seedData';

interface KioskViewProps {
  sessions: SessionItem[];
  speakers: SpeakerItem[];
  onExit: () => void;
}

export const KioskView: React.FC<KioskViewProps> = ({ sessions, speakers, onExit }) => {
  const [selectedHall, setSelectedHall] = useState<string>('ALL');
  const [nowTime, setNowTime] = useState<string>('');
  const [nowDate, setNowDate] = useState<string>('');
  const [kioskDark, setKioskDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('kc27_kiosk_theme');
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // ignore
    }
    return true;
  });
  const qrRef = useRef<HTMLCanvasElement | null>(null);

  const toggleKioskTheme = () => {
    setKioskDark((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('kc27_kiosk_theme', next ? 'dark' : 'light');
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setNowTime(
        now.toLocaleTimeString('tr-TR', {
          timeZone: 'Europe/Istanbul',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
      setNowDate(
        now.toLocaleDateString('tr-TR', {
          timeZone: 'Europe/Istanbul',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      );
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, []);

  const hallSessions = useMemo(
    () =>
      selectedHall === 'ALL' ? sessions : sessions.filter((s) => s.hall === selectedHall),
    [sessions, selectedHall]
  );

  const currentSession = useMemo(
    () => hallSessions.find((s) => s.isLive) || hallSessions[0] || null,
    [hallSessions]
  );

  const nextSession = useMemo(() => {
    if (!currentSession) return null;
    const idx = hallSessions.findIndex((s) => s.id === currentSession.id);
    return hallSessions[idx + 1] || null;
  }, [hallSessions, currentSession]);

  const qaUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined' ? window.location.origin : 'https://kohacon27.cloud.run';
    return currentSession
      ? `${base}/?tab=qa&session=${encodeURIComponent(currentSession.id)}`
      : `${base}/?tab=qa`;
  }, [currentSession]);

  useEffect(() => {
    if (!qrRef.current) return;
    QRCode.toCanvas(qrRef.current, qaUrl, {
      width: 260,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    }).catch(() => {});
  }, [qaUrl]);

  const getSpeakerNames = (s: SessionItem) =>
    s.speakerIds
      .map((id) => speakers.find((sp) => sp.id === id)?.name)
      .filter(Boolean)
      .join(', ');

  const getHallLabel = (hallId: string) => {
    const h = HALLS.find((item) => item.id === hallId);
    if (!h) return hallId;
    return h.tr === h.en ? h.tr : `${h.tr} / ${h.en}`;
  };

  return (
    <div
      className={`fixed inset-0 z-[90] flex flex-col p-6 sm:p-10 overflow-y-auto transition-colors ${
        kioskDark ? 'bg-slate-950 text-white' : 'bg-stone-100 text-slate-900'
      }`}
    >
      {/* Top Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 border-b pb-5 ${
          kioskDark ? 'border-slate-800' : 'border-stone-300'
        }`}
      >
        <div className="flex items-center gap-4">
          <img
            src={kioskDark ? '/kohacon27-header-logo-dark.png' : '/kohacon27-header-logo.png'}
            alt="KohaCon27 İstanbul"
            className="h-12 sm:h-16 w-auto object-contain"
          />
          <div
            className={`hidden xl:block border-l pl-4 ${
              kioskDark ? 'border-slate-800' : 'border-stone-300'
            }`}
          >
            <p className={`text-sm font-extrabold ${kioskDark ? 'text-white' : 'text-slate-900'}`}>
              Rami Kütüphanesi / Rami Library
            </p>
            <p className={`text-xs ${kioskDark ? 'text-slate-400' : 'text-slate-500'}`}>
              23–27 Ağustos / August 2027 • İstanbul
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <select
            value={selectedHall}
            onChange={(e) => setSelectedHall(e.target.value)}
            className={`px-4 py-2 rounded-xl border text-sm font-bold ${
              kioskDark
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-stone-300 text-slate-900'
            }`}
          >
            {HALLS.map((h) => (
              <option key={h.id} value={h.id}>
                {h.tr === h.en ? h.tr : `${h.tr} / ${h.en}`}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={toggleKioskTheme}
            className={`px-3.5 py-2 rounded-xl border text-sm font-bold flex items-center gap-1.5 transition ${
              kioskDark
                ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-600'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-300'
            }`}
            title={kioskDark ? 'Aydınlık Mod / Light Mode' : 'Karanlık Mod / Dark Mode'}
            aria-label="Toggle Kiosk Theme"
          >
            {kioskDark ? <Moon className="w-4 h-4 fill-current" /> : <Sun className="w-4 h-4" />}
            <span className="hidden sm:inline">{kioskDark ? 'Gece' : 'Gündüz'}</span>
          </button>

          <div className="px-4 py-2 rounded-xl bg-koha-600 text-white text-right leading-tight">
            <p className="font-mono text-lg sm:text-2xl font-extrabold tracking-wider">
              {nowTime}
            </p>
            <p className="text-[10px] font-semibold text-white/85">{nowDate}</p>
          </div>

          <button
            type="button"
            onClick={onExit}
            className={`p-2.5 rounded-xl transition ${
              kioskDark
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                : 'bg-white hover:bg-stone-200 text-slate-700 border border-stone-300'
            }`}
            title="Çıkış / Exit"
            aria-label="Exit Kiosk Mode"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 py-8 items-center">
        <div className="lg:col-span-8 space-y-6">
          {currentSession ? (
            <div
              className={`p-7 sm:p-10 rounded-3xl border shadow-2xl space-y-5 ${
                kioskDark
                  ? 'bg-slate-900 border-koha-600/70'
                  : 'bg-white border-koha-600/40'
              }`}
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-600 text-white text-xs font-extrabold uppercase tracking-wider">
                  <Radio className="w-3.5 h-3.5" />
                  {currentSession.isLive
                    ? 'ŞU AN CANLI • LIVE NOW'
                    : 'ÖNE ÇIKAN OTURUM • CURRENT SESSION'}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                    kioskDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  <Clock className="w-4 h-4 text-koha-600" />
                  Gün/Day {currentSession.day} • {currentSession.time}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                    kioskDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  <MapPin className="w-4 h-4 text-koha-600" />
                  {getHallLabel(currentSession.hall)}
                </span>
              </div>

              <div className="space-y-2">
                <h1
                  className={`text-3xl sm:text-5xl font-extrabold leading-tight ${
                    kioskDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {currentSession.titleTr}
                </h1>
                {currentSession.titleEn &&
                  currentSession.titleEn.trim() !== currentSession.titleTr.trim() && (
                    <p
                      className={`text-xl sm:text-3xl font-bold leading-snug ${
                        kioskDark ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {currentSession.titleEn}
                    </p>
                  )}
              </div>

              <div className="space-y-1.5 pt-1">
                {currentSession.descTr && (
                  <p
                    className={`text-sm sm:text-lg leading-relaxed ${
                      kioskDark ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    {currentSession.descTr}
                  </p>
                )}
                {currentSession.descEn &&
                  currentSession.descEn.trim() !== currentSession.descTr.trim() && (
                    <p
                      className={`text-sm sm:text-base italic leading-relaxed ${
                        kioskDark ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {currentSession.descEn}
                    </p>
                  )}
              </div>

              {getSpeakerNames(currentSession) && (
                <p
                  className={`text-base sm:text-xl font-bold pt-2 ${
                    kioskDark ? 'text-rose-400' : 'text-koha-600'
                  }`}
                >
                  {getSpeakerNames(currentSession)}
                </p>
              )}
            </div>
          ) : (
            <div
              className={`p-10 rounded-3xl text-center space-y-2 ${
                kioskDark
                  ? 'bg-slate-900 text-slate-300'
                  : 'bg-white border border-stone-200 text-slate-700'
              }`}
            >
              <p className="text-xl font-bold">Bu salon için planlanmış oturum bulunamadı.</p>
              <p className={`text-lg ${kioskDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No sessions scheduled for this hall.
              </p>
            </div>
          )}

          {nextSession && (
            <div
              className={`p-6 rounded-3xl border space-y-2 ${
                kioskDark
                  ? 'bg-slate-900/70 border-slate-800'
                  : 'bg-white border-stone-200 shadow-sm'
              }`}
            >
              <p
                className={`text-xs font-extrabold uppercase tracking-widest ${
                  kioskDark ? 'text-amber-400' : 'text-amber-700'
                }`}
              >
                SIRADAKİ OTURUM • UP NEXT • {nextSession.time} • {getHallLabel(nextSession.hall)}
              </p>
              <h2
                className={`text-xl sm:text-2xl font-bold ${
                  kioskDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {nextSession.titleTr}
              </h2>
              {nextSession.titleEn &&
                nextSession.titleEn.trim() !== nextSession.titleTr.trim() && (
                  <p
                    className={`text-base sm:text-lg font-semibold ${
                      kioskDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {nextSession.titleEn}
                  </p>
                )}
            </div>
          )}
        </div>

        {/* Right QR Panel */}
        <div
          className={`lg:col-span-4 flex flex-col items-center text-center rounded-3xl p-8 space-y-4 shadow-2xl border ${
            kioskDark
              ? 'bg-white text-slate-900 border-transparent'
              : 'bg-white text-slate-900 border-stone-200'
          }`}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-koha-50 text-koha-700 text-xs font-extrabold uppercase">
            <MessageSquarePlus className="w-4 h-4" />
            CANLI SORU-CEVAP • LIVE Q&A
          </div>
          <canvas ref={qrRef} className="w-[230px] h-[230px]" />
          <div className="space-y-1">
            <p className="text-base font-extrabold leading-snug text-slate-900">
              Konuşmacıya soru sormak için QR kodu okutun
            </p>
            <p className="text-sm font-semibold leading-snug text-slate-500">
              Scan the QR code to ask a question
            </p>
          </div>
          <p className="text-xs font-mono text-slate-500 pt-1">kohacon27.cloud.run</p>
        </div>
      </div>
    </div>
  );
};
