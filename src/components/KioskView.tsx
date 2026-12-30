import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Clock, MapPin, MessageSquarePlus, Radio, X } from 'lucide-react';
import type { Lang, SessionItem, SpeakerItem } from '../types';
import { HALLS } from '../data/seedData';

interface KioskViewProps {
  sessions: SessionItem[];
  speakers: SpeakerItem[];
  lang: Lang;
  onExit: () => void;
}

export const KioskView: React.FC<KioskViewProps> = ({ sessions, speakers, lang, onExit }) => {
  const isTr = lang === 'tr';
  const [selectedHall, setSelectedHall] = useState<string>('ALL');
  const [nowText, setNowText] = useState<string>('');
  const qrRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const tick = () => {
      setNowText(
        new Date().toLocaleTimeString(isTr ? 'tr-TR' : 'en-GB', {
          timeZone: 'Europe/Istanbul',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [isTr]);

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
    const base = typeof window !== 'undefined' ? window.location.origin : 'https://kohacon27.cloud.run';
    return currentSession
      ? `${base}/?tab=qa&session=${encodeURIComponent(currentSession.id)}`
      : `${base}/?tab=qa`;
  }, [currentSession]);

  useEffect(() => {
    if (!qrRef.current) return;
    QRCode.toCanvas(qrRef.current, qaUrl, {
      width: 240,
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

  return (
    <div className="fixed inset-0 z-[80] bg-slate-950 text-white flex flex-col p-6 sm:p-10 overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <img
          src="/kohacon27-header-logo-dark.png"
          alt="KohaCon27 İstanbul"
          className="h-12 sm:h-16 w-auto object-contain"
        />
        <div className="flex items-center gap-3">
          <select
            value={selectedHall}
            onChange={(e) => setSelectedHall(e.target.value)}
            className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-bold text-white"
          >
            {HALLS.map((h) => (
              <option key={h.id} value={h.id}>
                {isTr ? h.tr : h.en}
              </option>
            ))}
          </select>
          <span className="px-4 py-2 rounded-xl bg-koha-600 font-mono text-lg sm:text-2xl font-extrabold tracking-wider">
            {nowText}
          </span>
          <button
            type="button"
            onClick={onExit}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            aria-label="Exit Kiosk Mode"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 py-8 items-center">
        <div className="lg:col-span-8 space-y-6">
          {currentSession ? (
            <div className="p-7 sm:p-10 rounded-3xl bg-slate-900 border border-koha-600/60 shadow-2xl space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-600 text-xs font-extrabold uppercase tracking-wider">
                  <Radio className="w-3.5 h-3.5" />
                  {currentSession.isLive
                    ? isTr
                      ? 'Şu An Canlı'
                      : 'Live Now'
                    : isTr
                    ? 'Öne Çıkan Oturum'
                    : 'Current Session'}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-300">
                  <Clock className="w-4 h-4 text-koha-500" />
                  Day {currentSession.day} • {currentSession.time}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-300">
                  <MapPin className="w-4 h-4 text-koha-500" />
                  {currentSession.hall}
                </span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">
                {isTr ? currentSession.titleTr : currentSession.titleEn}
              </h1>
              <p className="text-base sm:text-xl text-slate-300 leading-relaxed">
                {isTr ? currentSession.descTr : currentSession.descEn}
              </p>
              {getSpeakerNames(currentSession) && (
                <p className="text-lg font-bold text-rose-400 pt-2">
                  {getSpeakerNames(currentSession)}
                </p>
              )}
            </div>
          ) : (
            <div className="p-10 rounded-3xl bg-slate-900 text-center text-slate-400 text-xl">
              {isTr ? 'Bu salon için planlanmış oturum bulunamadı.' : 'No sessions scheduled for this hall.'}
            </div>
          )}

          {nextSession && (
            <div className="p-6 rounded-3xl bg-slate-900/70 border border-slate-800 space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-widest text-amber-400">
                {isTr ? 'Sıradaki Oturum' : 'Up Next'} • {nextSession.time} • {nextSession.hall}
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                {isTr ? nextSession.titleTr : nextSession.titleEn}
              </h2>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 flex flex-col items-center text-center bg-white text-slate-900 rounded-3xl p-8 space-y-4 shadow-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-koha-50 text-koha-700 text-xs font-extrabold uppercase">
            <MessageSquarePlus className="w-4 h-4" />
            {isTr ? 'Canlı Soru-Cevap' : 'Live Q&A'}
          </div>
          <canvas ref={qrRef} className="w-[220px] h-[220px]" />
          <p className="text-base font-extrabold leading-snug">
            {isTr
              ? 'Konuşmacıya soru sormak için QR kodu okutun'
              : 'Scan to submit questions for the speaker'}
          </p>
          <p className="text-xs font-mono text-slate-500">kohacon27.cloud.run</p>
        </div>
      </div>
    </div>
  );
};
