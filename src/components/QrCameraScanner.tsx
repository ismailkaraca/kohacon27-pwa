import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, ScanLine } from 'lucide-react';
import type { Lang } from '../types';
import { t } from '../i18n';

interface Props {
  lang: Lang;
  onDecoded: (rawText: string) => void;
}

export const QrCameraScanner: React.FC<Props> = ({ lang, onDecoded }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanRef = useRef<number>(0);

  const [active, setActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActive(false);
  };

  const tick = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });
        if (code && code.data) {
          const now = Date.now();
          if (now - lastScanRef.current > 2000) {
            lastScanRef.current = now;
            onDecoded(code.data);
          }
        }
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  };

  const startCamera = async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg(t(lang, 'cameraError'));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
        rafRef.current = requestAnimationFrame(tick);
      });
    } catch {
      setErrorMsg(t(lang, 'cameraError'));
      stopCamera();
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="space-y-3">
      <div className="relative h-48 rounded-2xl bg-slate-800/90 border-2 border-dashed border-koha-500/70 overflow-hidden flex flex-col items-center justify-center text-center">
        {active ? (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            <div className="pointer-events-none absolute inset-6 border-2 border-koha-500 rounded-xl shadow-[0_0_0_9999px_rgba(15,23,42,0.4)]" />
          </>
        ) : (
          <div className="p-4 flex flex-col items-center">
            <ScanLine className="w-9 h-9 text-koha-500 mb-2" />
            <p className="text-xs font-semibold text-slate-200">{t(lang, 'cameraHint')}</p>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {errorMsg && (
        <p className="text-[11px] text-amber-300 bg-amber-950/50 border border-amber-500/40 rounded-xl px-3 py-2">
          {errorMsg}
        </p>
      )}

      <button
        type="button"
        onClick={active ? stopCamera : () => void startCamera()}
        className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
          active
            ? 'bg-rose-600 hover:bg-rose-500 text-white'
            : 'bg-koha-600 hover:bg-koha-500 text-white'
        }`}
      >
        {active ? (
          <>
            <CameraOff className="w-4 h-4" />
            {t(lang, 'stopCamera')}
          </>
        ) : (
          <>
            <Camera className="w-4 h-4" />
            {t(lang, 'startCamera')}
          </>
        )}
      </button>
    </div>
  );
};
