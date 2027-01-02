import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Clock,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudSun,
  MapPin,
  MessageSquarePlus,
  Moon,
  Pause,
  Play,
  Radio,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import type { SessionItem, SpeakerItem } from '../types';
import { HALLS } from '../data/seedData';

const CYCLE_HALL_IDS = HALLS.filter((h) => h.id !== 'ALL').map((h) => h.id);
const CYCLE_SECONDS = 15;

interface WeatherData {
  tempC: number;
  humidity: number;
  windKmh: number;
  labelTr: string;
  labelEn: string;
  icon: 'sun' | 'partly' | 'cloud' | 'rain' | 'snow';
}

interface KioskViewProps {
  sessions: SessionItem[];
  speakers: SpeakerItem[];
  onExit: () => void;
}

export const KioskView: React.FC<KioskViewProps> = ({ sessions, speakers, onExit }) => {
  const [selectedHall, setSelectedHall] = useState<string>('ALL');
  const [autoCycle, setAutoCycle] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('cycle') === '1';
    } catch {
      return false;
    }
  });
  const [cycleTick, setCycleTick] = useState<number>(0);
  const [nowTime, setNowTime] = useState<string>('');
  const [nowDate, setNowDate] = useState<string>('');
  const [weather, setWeather] = useState<WeatherData | null>(null);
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
  const installQrRef = useRef<HTMLCanvasElement | null>(null);
  const qaQrRef = useRef<HTMLCanvasElement | null>(null);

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
    const loadWeather = () => {
      fetch('/api/public/weather')
        .then((r) => (r.ok ? r.json() : null))
        .then((d: WeatherData | null) => {
          if (d && typeof d.tempC === 'number') setWeather(d);
        })
        .catch(() => {});
    };
    loadWeather();
    const wTimer = window.setInterval(loadWeather, 600_000);
    return () => window.clearInterval(wTimer);
  }, []);

  useEffect(() => {
    if (!autoCycle || CYCLE_HALL_IDS.length === 0) {
      setCycleTick(0);
      return;
    }
    if (!CYCLE_HALL_IDS.includes(selectedHall)) {
      setSelectedHall(CYCLE_HALL_IDS[0]);
    }
    const timer = window.setInterval(() => {
      setCycleTick((prev) => {
        if (prev + 1 >= CYCLE_SECONDS) {
          setSelectedHall((cur) => {
            const idx = CYCLE_HALL_IDS.indexOf(cur);
            return CYCLE_HALL_IDS[(idx + 1) % CYCLE_HALL_IDS.length];
          });
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [autoCycle, selectedHall]);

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

  const baseUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://kohacon27.cloud.run';

  const appInstallUrl = `${baseUrl}/`;

  const qaUrl = useMemo(() => {
    return currentSession
      ? `${baseUrl}/?tab=qa&session=${encodeURIComponent(currentSession.id)}`
      : `${baseUrl}/?tab=qa`;
  }, [baseUrl, currentSession]);

  // Larger App Install QR (270px)
  useEffect(() => {
    if (!installQrRef.current) return;
    QRCode.toCanvas(installQrRef.current, appInstallUrl, {
      width: 270,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#b90000', light: '#ffffff' },
    }).catch(() => {});
  }, [appInstallUrl]);

  // Smaller Q&A QR (180px)
  useEffect(() => {
    if (!qaQrRef.current) return;
    QRCode.toCanvas(qaQrRef.current, qaUrl, {
      width: 180,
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

  const renderWeatherIcon = () => {
    if (!weather) return null;
    const cls = 'w-5 h-5 shrink-0';
    if (weather.icon === 'rain') return <CloudRain className={`${cls} text-sky-400`} />;
    if (weather.icon === 'snow') return <CloudSnow className={`${cls} text-sky-200`} />;
    if (weather.icon === 'cloud') return <Cloud className={`${cls} text-slate-400`} />;
    if (weather.icon === 'partly') return <CloudSun className={`${cls} text-amber-400`} />;
    return <Sun className={`${cls} text-amber-400`} />;
  };

  return (
    <div
      className={`fixed inset-0 z-[90] flex flex-col p-5 sm:p-8 overflow-y-auto transition-colors ${
        kioskDark ? 'bg-slate-950 text-white' : 'light-surface bg-stone-100 text-slate-900'
      }`}
      style={!kioskDark ? { backgroundColor: '#f5f5f4', color: '#0f172a' } : undefined}
    >
      {autoCycle && (
        <div className="fixed top-0 left-0 right-0 h-1.5 bg-koha-600/20 z-[95]">
          <div
            className="h-full bg-koha-600 transition-all duration-1000 ease-linear"
            style={{ width: `${Math.min(100, ((cycleTick + 1) / CYCLE_SECONDS) * 100)}%` }}
          />
        </div>
      )}

      {/* Top Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 border-b pb-4 ${
          kioskDark ? 'border-slate-800' : 'border-stone-300'
        }`}
      >
        <div className="flex items-center gap-4">
          <img
            src={kioskDark ? '/kohacon27-header-logo-dark.png' : '/kohacon27-header-logo.png'}
            alt="KohaCon27 İstanbul"
            className="h-11 sm:h-14 w-auto object-contain"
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

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Weather Pill */}
          {weather && (
            <div
              className={`px-3.5 py-1.5 rounded-xl border flex items-center gap-2 ${
                kioskDark
                  ? 'bg-slate-900 border-slate-700 text-white'
                  : 'bg-white border-stone-300 text-slate-900 shadow-sm'
              }`}
              title={`Nem / Humidity: %${weather.humidity} • Rüzgar / Wind: ${weather.windKmh} km/h`}
            >
              {renderWeatherIcon()}
              <div className="leading-tight">
                <p className="text-sm font-extrabold">
                  {weather.tempC}°C{' '}
                  <span className={`text-xs font-semibold ${kioskDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    İstanbul
                  </span>
                </p>
                <p className={`text-[10px] font-semibold ${kioskDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {weather.labelTr} / {weather.labelEn}
                </p>
              </div>
            </div>
          )}

          <select
            value={selectedHall}
            onChange={(e) => {
              setSelectedHall(e.target.value);
              setCycleTick(0);
            }}
            className={`px-3.5 py-2 rounded-xl border text-sm font-bold ${
              kioskDark
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-stone-300 text-slate-900'
            }`}
            style={
              !kioskDark
                ? { backgroundColor: '#ffffff', color: '#0f172a', borderColor: '#d6d3d1' }
                : undefined
            }
          >
            {HALLS.map((h) => (
              <option key={h.id} value={h.id}>
                {h.tr === h.en ? h.tr : `${h.tr} / ${h.en}`}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setAutoCycle((v) => !v)}
            className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 transition ${
              autoCycle
                ? 'bg-koha-600 text-white border-koha-600'
                : kioskDark
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
                : 'bg-white hover:bg-stone-200 text-slate-800 border-stone-300'
            }`}
            title="15 sn Otomatik Salon Döngüsü / 15s Auto Cycle"
          >
            {autoCycle ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span className="hidden sm:inline">
              {autoCycle ? `15sn (${CYCLE_SECONDS - cycleTick})` : 'Oto Döngü'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleKioskTheme}
            className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 transition ${
              kioskDark
                ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-600'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
            }`}
            title={kioskDark ? 'Aydınlık Mod / Light Mode' : 'Karanlık Mod / Dark Mode'}
            aria-label="Toggle Kiosk Theme"
          >
            {kioskDark ? <Moon className="w-4 h-4 fill-current" /> : <Sun className="w-4 h-4" />}
            <span className="hidden sm:inline">{kioskDark ? 'Gece' : 'Gündüz'}</span>
          </button>

          <div className="px-3.5 py-1.5 rounded-xl bg-koha-600 text-white text-right leading-tight">
            <p className="font-mono text-lg sm:text-xl font-extrabold tracking-wider">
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

      {/* Main Content: Larger Left QR (App Install) | Center (Sessions Spacer) | Smaller Right QR (Live Q&A) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-7 xl:gap-9 py-6 items-center">
        {/* FAR LEFT: LARGER APP INSTALL QR + WHAT IT DOES */}
        <div
          className={`lg:col-span-4 flex flex-col items-center text-center rounded-3xl p-6 space-y-3 shadow-2xl border-2 border-koha-600 order-2 lg:order-1 ${
            kioskDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'
          }`}
        >
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-koha-600 text-white text-xs font-extrabold uppercase tracking-wide">
            <Smartphone className="w-4 h-4" />
            RESMİ UYGULAMA • OFFICIAL APP
          </div>
          <div
            className="p-2 rounded-2xl"
            style={{ backgroundColor: '#ffffff' }}
          >
            <canvas
              ref={installQrRef}
              className="w-[220px] h-[220px] sm:w-[240px] sm:h-[240px] xl:w-[260px] xl:h-[260px] block"
            />
          </div>
          <div className="space-y-1">
            <p
              className={`text-base font-extrabold leading-snug ${
                kioskDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              Uygulamayı yüklemek ve anlık bildirim almak için okutun
            </p>
            <p
              className={`text-xs font-semibold leading-snug ${
                kioskDark ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              Scan to install the app &amp; receive instant alerts
            </p>
          </div>
          <ul
            className={`w-full text-left text-[11px] sm:text-xs rounded-2xl px-4 py-2.5 space-y-1 border ${
              kioskDark
                ? 'bg-slate-800/90 border-slate-700 text-slate-200'
                : 'bg-rose-50/70 border-rose-100 text-slate-700'
            }`}
          >
            <li>
              • <strong className={kioskDark ? 'text-white' : 'text-slate-900'}>Program &amp; Favoriler</strong> / Schedule &amp; bookmarks
            </li>
            <li>
              • <strong className={kioskDark ? 'text-white' : 'text-slate-900'}>Anlık Duyurular</strong> / Live alerts &amp; 10m reminders
            </li>
            <li>
              • <strong className={kioskDark ? 'text-white' : 'text-slate-900'}>QR Yaka Kartı &amp; Kartvizit</strong> / QR badge &amp; vCard
            </li>
            <li>
              • <strong className={kioskDark ? 'text-white' : 'text-slate-900'}>Harita &amp; Rehber</strong> / Venue map, guide &amp; offline
            </li>
          </ul>
          <p
            className={`text-xs font-mono font-extrabold ${
              kioskDark ? 'text-rose-400' : 'text-koha-600'
            }`}
          >
            kohacon27.cloud.run
          </p>
        </div>

        {/* CENTER: CURRENT & NEXT SESSIONS (SEPARATES THE TWO QR CODES) */}
        <div className="lg:col-span-5 space-y-5 order-1 lg:order-2">
          {currentSession ? (
            <div
              className={`p-6 sm:p-8 rounded-3xl border shadow-2xl space-y-4 ${
                kioskDark
                  ? 'bg-slate-900 border-koha-600/70'
                  : 'bg-white border-koha-600/40'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-extrabold uppercase tracking-wider">
                  <Radio className="w-3.5 h-3.5" />
                  {currentSession.isLive
                    ? 'ŞU AN CANLI • LIVE NOW'
                    : 'ÖNE ÇIKAN • CURRENT'}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold ${
                    kioskDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  <Clock className="w-4 h-4 text-koha-600" />
                  Gün/Day {currentSession.day} • {currentSession.time}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold ${
                    kioskDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  <MapPin className="w-4 h-4 text-koha-600" />
                  {getHallLabel(currentSession.hall)}
                </span>
              </div>

              <div className="space-y-1.5">
                <h1
                  className={`text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight ${
                    kioskDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {currentSession.titleTr}
                </h1>
                {currentSession.titleEn &&
                  currentSession.titleEn.trim() !== currentSession.titleTr.trim() && (
                    <p
                      className={`text-base sm:text-xl font-bold leading-snug ${
                        kioskDark ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {currentSession.titleEn}
                    </p>
                  )}
              </div>

              <div className="space-y-1">
                {currentSession.descTr && (
                  <p
                    className={`text-xs sm:text-sm leading-relaxed ${
                      kioskDark ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    {currentSession.descTr}
                  </p>
                )}
                {currentSession.descEn &&
                  currentSession.descEn.trim() !== currentSession.descTr.trim() && (
                    <p
                      className={`text-xs italic leading-relaxed ${
                        kioskDark ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {currentSession.descEn}
                    </p>
                  )}
              </div>

              {getSpeakerNames(currentSession) && (
                <p
                  className={`text-sm sm:text-base font-bold pt-1 ${
                    kioskDark ? 'text-rose-400' : 'text-koha-600'
                  }`}
                >
                  {getSpeakerNames(currentSession)}
                </p>
              )}
            </div>
          ) : (
            <div
              className={`p-8 rounded-3xl text-center space-y-2 ${
                kioskDark
                  ? 'bg-slate-900 text-slate-300'
                  : 'bg-white border border-stone-200 text-slate-700'
              }`}
            >
              <p className="text-lg font-bold">Bu salon için planlanmış oturum bulunamadı.</p>
              <p className={`text-base ${kioskDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No sessions scheduled for this hall.
              </p>
            </div>
          )}

          {nextSession && (
            <div
              className={`p-5 rounded-3xl border space-y-1 ${
                kioskDark
                  ? 'bg-slate-900/70 border-slate-800'
                  : 'bg-white border-stone-200 shadow-sm'
              }`}
            >
              <p
                className={`text-[11px] font-extrabold uppercase tracking-widest ${
                  kioskDark ? 'text-amber-400' : 'text-amber-800'
                }`}
              >
                SIRADAKİ OTURUM • UP NEXT • {nextSession.time} • {getHallLabel(nextSession.hall)}
              </p>
              <h2
                className={`text-base sm:text-xl font-bold ${
                  kioskDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {nextSession.titleTr}
              </h2>
              {nextSession.titleEn &&
                nextSession.titleEn.trim() !== nextSession.titleTr.trim() && (
                  <p
                    className={`text-xs sm:text-sm font-semibold ${
                      kioskDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {nextSession.titleEn}
                  </p>
                )}
            </div>
          )}
        </div>

        {/* FAR RIGHT: SMALLER LIVE Q&A QR */}
        <div
          className={`lg:col-span-3 flex flex-col items-center text-center rounded-3xl p-5 space-y-3 shadow-2xl border order-3 ${
            kioskDark
              ? 'bg-slate-900 text-white border-slate-700'
              : 'bg-white text-slate-900 border-stone-200'
          }`}
        >
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-white text-[10px] font-extrabold uppercase tracking-wide ${
              kioskDark ? 'bg-slate-800 border border-slate-700' : 'bg-slate-900'
            }`}
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            SORU-CEVAP • Q&amp;A
          </div>
          <div
            className="p-2 rounded-2xl"
            style={{ backgroundColor: '#ffffff' }}
          >
            <canvas ref={qaQrRef} className="w-[165px] h-[165px] xl:w-[180px] xl:h-[180px] block" />
          </div>
          <div className="space-y-1">
            <p
              className={`text-xs sm:text-sm font-extrabold leading-snug ${
                kioskDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              Konuşmacıya soru sormak için okutun
            </p>
            <p
              className={`text-[11px] font-semibold leading-snug ${
                kioskDark ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              Scan to ask the speaker
            </p>
          </div>
          <p
            className={`text-[10px] font-mono font-bold ${
              kioskDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {currentSession ? `#${currentSession.id}` : 'Live Q&A'}
          </p>
        </div>
      </div>
    </div>
  );
};
