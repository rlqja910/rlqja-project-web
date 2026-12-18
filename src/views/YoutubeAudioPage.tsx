import { useEffect, useState, type FormEvent } from 'react';
import {
  Disc3,
  ClipboardPaste,
  X,
  Download,
  CheckCircle2,
  AlertCircle,
  Music,
  Sparkles,
  Plus,
  History,
  Volume2,
  RotateCcw,
  Smartphone,
  ExternalLink,
  Share,
} from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PreviewInfo {
  videoId: string;
  title: string;
  authorName: string;
  thumbnailUrl: string;
}

interface SavedTrack {
  id: string;
  videoId?: string;
  url?: string;
  title: string;
  filename: string;
  thumbnailUrl: string;
  savedAt: string;
}

const extractYoutubeId = (raw: string): string | null => {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProto);
    const host = parsed.hostname.toLowerCase();

    if (host === 'youtu.be' || host === 'www.youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      return id && id.length >= 6 ? id : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com'
    ) {
      const v = parsed.searchParams.get('v');
      if (v && v.length >= 6) return v;

      const shortsMatch = parsed.pathname.match(/^\/(shorts|embed|live)\/([^/?#]+)/);
      if (shortsMatch?.[2]) return shortsMatch[2];
    }
  } catch {
    return null;
  }
  return null;
};

const formatNowTime = () =>
  new Intl.DateTimeFormat('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date());

export function YoutubeAudioPage() {
  const [url, setUrl] = useState('');
  const [preview, setPreview] = useState<PreviewInfo | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [status, setStatus] = useState<'idle' | 'working' | 'done'>('idle');
  const [stepIdx, setStepIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [doneFile, setDoneFile] = useState<string | null>(null);
  const [inputFlash, setInputFlash] = useState(false);
  const [refillNotice, setRefillNotice] = useState<string | null>(null);

  // PWA 홈화면 추가 배너 상태 (이미 앱으로 열었거나 설치 완료 시 숨김)
  const [isStandalone, setIsStandalone] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
      localStorage.getItem('downmusic_installed') === '1'
    );
  });
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [showManualGuide, setShowManualGuide] = useState(false);

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isKakaoInApp = /KAKAOTALK/i.test(ua);
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      try {
        localStorage.setItem('downmusic_installed', '1');
      } catch {
        // ignore
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsStandalone(true);
        try {
          localStorage.setItem('downmusic_installed', '1');
        } catch {
          // ignore
        }
      }
      setDeferredPrompt(null);
    } else {
      setShowManualGuide((prev) => !prev);
    }
  };

  const handleOpenExternalFromKakao = () => {
    const target = encodeURIComponent(window.location.href);
    window.location.href = `kakaotalk://web/openExternal?url=${target}`;
  };
  const [recentTracks, setRecentTracks] = useState<SavedTrack[]>(() => {
    try {
      const raw = localStorage.getItem('yt_mp3_recent');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // 변환 진행 단계 안내 애니메이션
  useEffect(() => {
    if (status !== 'working') {
      setStepIdx(0);
      return;
    }
    const t1 = window.setTimeout(() => setStepIdx(1), 3500);
    const t2 = window.setTimeout(() => setStepIdx(2), 11000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [status]);

  // 주소 입력/붙여넣기 즉시 썸네일 + 제목 자동 미리보기
  useEffect(() => {
    const videoId = extractYoutubeId(url);
    if (!videoId) {
      setPreview(null);
      setLoadingPreview(false);
      return;
    }

    let cancelled = false;
    setLoadingPreview(true);
    setError(null);

    const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const fallbackThumb = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`
        );
        if (!res.ok) throw new Error('oEmbed failed');
        const data = await res.json();
        if (!cancelled) {
          setPreview({
            videoId,
            title: data.title || '유튜브 노래',
            authorName: data.author_name || '',
            thumbnailUrl: data.thumbnail_url || fallbackThumb,
          });
        }
      } catch {
        if (!cancelled) {
          setPreview({
            videoId,
            title: '유튜브 영상이 확인되었어요',
            authorName: '',
            thumbnailUrl: fallbackThumb,
          });
        }
      } finally {
        if (!cancelled) {
          setLoadingPreview(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [url]);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text.trim());
        setError(null);
        setDoneFile(null);
        setStatus('idle');
      } else {
        setError('복사된 주소가 없어요. 유튜브에서 링크 복사를 먼저 눌러 주세요.');
      }
    } catch {
      setError('입력칸을 길게 눌러 직접 붙여넣기 해 주세요.');
    }
  };

  const handleClear = () => {
    setUrl('');
    setPreview(null);
    setError(null);
    setDoneFile(null);
    setRefillNotice(null);
    setStatus('idle');
  };

  const handleRefillTrack = (track: SavedTrack) => {
    const vid =
      track.videoId ||
      (track.id.includes('-') ? track.id.slice(0, track.id.lastIndexOf('-')) : '');
    const targetUrl =
      track.url || (vid ? `https://www.youtube.com/watch?v=${vid}` : '');
    if (!targetUrl) return;

    setUrl(targetUrl);
    setError(null);
    setDoneFile(null);
    setStatus('idle');
    setInputFlash(true);
    setRefillNotice(`"${track.title}" 링크를 채워뒀어요! 아래 버튼만 누르면 다시 받아요.`);

    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => setInputFlash(false), 1200);
    window.setTimeout(() => setRefillNotice(null), 4000);
  };

  const handleConvertAndDownload = async (e: FormEvent) => {
    e.preventDefault();
    const videoId = extractYoutubeId(url);
    if (!url.trim()) {
      setError('먼저 유튜브 주소를 넣어 주세요.');
      return;
    }
    if (!videoId) {
      setError('유튜브 주소(youtube.com 또는 youtu.be)만 넣을 수 있어요.');
      return;
    }

    const cleanUrl = `https://www.youtube.com/watch?v=${videoId}`;
    setStatus('working');
    setError(null);
    setDoneFile(null);

    try {
      const res = await fetch(
        `/api/yt-audio/download?url=${encodeURIComponent(cleanUrl)}&ext=mp3`
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setError(errData?.error || '변환에 실패했어요. 잠시 후 다시 시도해 주세요.');
        setStatus('idle');
        return;
      }

      const blob = await res.blob();
      let filename = `${(preview?.title || '유튜브_음악').replace(/[\\/:*?"<>|]+/g, ' ').trim()}.mp3`;

      const disp = res.headers.get('Content-Disposition') || '';
      const utf8Match = disp.match(/filename\*=UTF-8''([^;]+)/i);
      if (utf8Match?.[1]) {
        try {
          filename = decodeURIComponent(utf8Match[1]);
        } catch {
          // keep fallback
        }
      }

      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10000);

      setDoneFile(filename);
      setStatus('done');

      // 최근 저장한 곡 기록 (중복 방지, 최대 6곡)
      const newTrack: SavedTrack = {
        id: `${videoId}-${Date.now()}`,
        videoId,
        url: cleanUrl,
        title: preview?.title || filename.replace(/\.mp3$/i, ''),
        filename,
        thumbnailUrl: preview?.thumbnailUrl || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        savedAt: formatNowTime(),
      };
      setRecentTracks((prev) => {
        const next = [newTrack, ...prev.filter((t) => t.filename !== filename)].slice(0, 6);
        try {
          localStorage.setItem('yt_mp3_recent', JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    } catch {
      setError('인터넷 연결을 확인한 뒤 다시 눌러 주세요.');
      setStatus('idle');
    }
  };

  const progressLabels = [
    '유튜브에서 소리를 가져오고 있어요...',
    'USB 스피커용 MP3로 깔끔하게 다듬는 중...',
    '거의 다 됐어요! 곧 저장됩니다...',
  ];

  return (
    <div
      className="relative min-h-[100dvh] w-full overflow-x-hidden bg-gradient-to-b from-[#FFF9F5] via-[#FFF4EE] to-[#F7F3FF] text-[#1C1917] flex flex-col items-center px-4 py-7 sm:px-6 sm:py-12 selection:bg-rose-200 selection:text-rose-950"
      style={{
        fontFamily:
          '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
      }}
    >
      {/* Inline Keyframes for Silky LP Spin & Equalizer */}
      <style>{`
        @keyframes lpSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes eqBounce {
          0%, 100% { transform: scaleY(0.35); }
          50% { transform: scaleY(1); }
        }
        @keyframes softFadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-lp-slow { animation: lpSpin 8s linear infinite; }
        .animate-lp-fast { animation: lpSpin 1.8s linear infinite; }
        .animate-fade-up { animation: softFadeUp 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
      `}</style>

      {/* Soft Watercolor Ambient Blobs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-16 h-72 w-72 sm:h-96 sm:w-96 rounded-full bg-[#FFD6CC]/60 blur-[90px]" />
        <div className="absolute top-1/3 -right-20 h-72 w-72 sm:h-96 sm:w-96 rounded-full bg-[#FFE4C4]/55 blur-[95px]" />
        <div className="absolute -bottom-24 left-1/4 h-72 w-72 sm:h-96 sm:w-96 rounded-full bg-[#E9D8FD]/55 blur-[100px]" />
      </div>

      <main className="relative z-10 w-full max-w-md flex flex-col gap-5">
        {/* 1-Click Home Screen Install Banner (설치 안 된 모바일 브라우저에서만 자동 표시) */}
        {!isStandalone && !bannerDismissed && (deferredPrompt || isMobile) && (
          <div className="animate-fade-up rounded-[24px] bg-white/92 backdrop-blur-xl border border-rose-200/80 shadow-[0_12px_30px_rgba(244,63,94,0.12)] p-3.5 sm:p-4">
            {isKakaoInApp ? (
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/down-music-192.png"
                      alt="다운음악"
                      className="h-11 w-11 rounded-2xl shadow-sm shrink-0"
                    />
                    <div>
                      <div className="text-sm font-extrabold text-stone-900">
                        홈화면에 &apos;다운음악&apos; 넣기
                      </div>
                      <p className="text-xs font-medium text-stone-500">
                        카톡 안에서는 설치가 안 돼요. 인터넷으로 열어주세요!
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBannerDismissed(true)}
                    aria-label="닫기"
                    className="p-1 text-stone-400 hover:text-stone-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleOpenExternalFromKakao}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 py-2.5 text-sm font-extrabold text-stone-950 active:scale-[0.99] transition"
                >
                  <ExternalLink className="h-4 w-4" />
                  인터넷 브라우저로 바로 열기
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src="/down-music-192.png"
                      alt="다운음악"
                      className="h-11 w-11 rounded-2xl shadow-sm shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-stone-900 truncate">
                        홈화면에 &apos;다운음악&apos; 추가하기
                      </div>
                      <p className="text-xs font-medium text-stone-500 truncate">
                        앱처럼 버튼 한 번으로 바로 열려요
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBannerDismissed(true)}
                    aria-label="닫기"
                    className="p-1 text-stone-400 hover:text-stone-600 shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {deferredPrompt ? (
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 py-2.5 text-sm font-extrabold text-white active:scale-[0.99] transition"
                  >
                    <Smartphone className="h-4 w-4 text-rose-400" />
                    홈화면에 바로 설치하기
                  </button>
                ) : isIos ? (
                  <div className="rounded-xl bg-rose-50/80 border border-rose-100 px-3 py-2.5 text-xs font-semibold text-stone-700 leading-relaxed flex items-center gap-2">
                    <Share className="h-4 w-4 text-rose-500 shrink-0" />
                    <span>
                      아래 <strong className="text-rose-600">공유 버튼</strong> 누른 뒤{' '}
                      <strong className="text-rose-600">&apos;홈 화면에 추가&apos;</strong>를 눌러주세요!
                    </span>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleInstallClick}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 py-2.5 text-sm font-extrabold text-white active:scale-[0.99] transition"
                    >
                      <Smartphone className="h-4 w-4 text-rose-400" />
                      홈화면 추가 방법 보기
                    </button>
                    {showManualGuide && (
                      <p className="rounded-xl bg-stone-100 px-3 py-2 text-xs font-semibold text-stone-700 leading-relaxed">
                        화면 오른쪽 위(또는 아래) <strong>메뉴(⋮ / ≡)</strong> →{' '}
                        <strong className="text-rose-600">&apos;홈 화면에 추가&apos;</strong>를 누르시면 됩니다!
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Luxury Boutique Header */}
        <header className="text-center pt-1">
          <div className="inline-flex items-center gap-2.5 rounded-full bg-white/85 backdrop-blur-md border border-rose-200/70 px-4 py-1.5 shadow-[0_6px_20px_rgba(244,63,94,0.08)]">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-[#FF5E7E] to-[#FF8A5B] text-white shadow-sm">
              <Disc3
                className={`h-4 w-4 ${status === 'working' ? 'animate-lp-fast' : 'animate-lp-slow'}`}
              />
            </span>
            <span className="text-xs sm:text-[13px] font-bold tracking-tight text-rose-600">
              다운음악 · 유튜브 MP3 저장소
            </span>
          </div>

          <h1 className="mt-4 text-[30px] sm:text-[36px] font-extrabold tracking-tight leading-[1.22] text-[#1C1917]">
            듣고 싶은 노래,
            <br />
            <span className="bg-gradient-to-r from-[#F43F5E] via-[#FB7185] to-[#F97316] bg-clip-text text-transparent">
              MP3로 바로 담아가세요
            </span>
          </h1>

          <p className="mt-2 text-sm sm:text-[15px] font-medium text-stone-500">
            유튜브 주소만 넣으면 USB 스피커에서 바로 나오는 MP3 완성!
          </p>
        </header>

        {/* Main Pure-White Soft Card */}
        <section className="rounded-[32px] bg-white/92 backdrop-blur-xl border border-white shadow-[0_20px_60px_rgba(244,63,94,0.10),0_4px_16px_rgba(28,25,23,0.04)] p-5 sm:p-7">
          <form onSubmit={handleConvertAndDownload} className="space-y-4">
            {/* Step 1: URL Input */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <label
                  htmlFor="yt-url"
                  className="inline-flex items-center gap-1.5 text-[15px] font-bold text-stone-800"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-100 text-xs font-extrabold text-rose-600">
                    1
                  </span>
                  유튜브 주소 넣기
                </label>

                {!url ? (
                  <button
                    type="button"
                    onClick={handlePaste}
                    className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200/80 px-3.5 py-1.5 text-xs sm:text-[13px] font-bold text-rose-600 shadow-xs hover:bg-rose-100 active:scale-95 transition"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    복사한 주소 붙여넣기
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-500 hover:bg-stone-200 active:scale-95 transition"
                  >
                    <X className="h-3.5 w-3.5" />
                    비우기
                  </button>
                )}
              </div>

              <div className="relative flex items-center">
                <input
                  id="yt-url"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  placeholder="여기에 유튜브 링크를 붙여넣으세요"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setDoneFile(null);
                    setStatus('idle');
                    if (error) setError(null);
                  }}
                  className={`w-full rounded-2xl border-2 py-4 pl-4 pr-11 text-[16px] font-medium text-stone-900 placeholder-stone-400 outline-none transition duration-300 ${
                    inputFlash
                      ? 'border-rose-400 bg-rose-50/70 ring-4 ring-rose-200/80'
                      : 'border-stone-200/90 bg-[#FAF8F6] focus:border-rose-400 focus:bg-white focus:ring-4 focus:ring-rose-100'
                  }`}
                />
                {url && (
                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label="입력 지우기"
                    className="absolute right-2.5 rounded-full p-2 text-stone-400 hover:bg-stone-200/70 hover:text-stone-700 transition"
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>
              {refillNotice && (
                <p className="animate-fade-up mt-2 text-xs font-bold text-rose-600 flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{refillNotice}</span>
                </p>
              )}
            </div>

            {/* Instant Album-Cover Preview */}
            {loadingPreview && (
              <div className="animate-fade-up flex items-center justify-center gap-2.5 rounded-2xl border border-rose-100 bg-rose-50/50 py-5 text-sm font-semibold text-rose-500">
                <Disc3 className="h-5 w-5 animate-lp-fast" />
                어떤 노래인지 불러오는 중...
              </div>
            )}

            {!loadingPreview && preview && (
              <div className="animate-fade-up overflow-hidden rounded-[24px] border border-stone-200/80 bg-[#FFFCFA] shadow-[0_8px_24px_rgba(28,25,23,0.06)]">
                <div className="relative aspect-video w-full overflow-hidden bg-stone-200">
                  <img
                    src={preview.thumbnailUrl}
                    alt={preview.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur px-3 py-1 text-xs font-bold text-emerald-700 shadow-sm">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    이 노래 맞나요?
                  </span>
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/65 backdrop-blur px-2.5 py-1 text-[11px] font-bold text-white">
                    <Volume2 className="h-3.5 w-3.5 text-rose-300" />
                    고음질 MP3
                  </span>
                </div>

                <div className="p-4">
                  <p className="text-[16px] font-extrabold text-stone-900 leading-snug line-clamp-2">
                    {preview.title}
                  </p>
                  {preview.authorName && (
                    <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-stone-500 truncate">
                      <Music className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                      {preview.authorName}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Step 2: Big Tactile CTA Button */}
            <button
              type="submit"
              disabled={status === 'working'}
              className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-[#FF4D6D] via-[#FF6573] to-[#FF875B] px-5 py-4.5 text-[17px] sm:text-lg font-extrabold text-white shadow-[0_14px_30px_rgba(255,77,109,0.34)] hover:brightness-105 active:scale-[0.98] disabled:opacity-80 disabled:cursor-not-allowed transition"
            >
              <span className="relative z-10 flex items-center justify-center gap-2.5">
                {status === 'working' ? (
                  <>
                    {/* Animated Equalizer Bars */}
                    <span className="flex items-end gap-0.5 h-4" aria-hidden="true">
                      <span
                        className="w-1 h-full rounded-full bg-white origin-bottom"
                        style={{ animation: 'eqBounce 0.7s ease-in-out infinite' }}
                      />
                      <span
                        className="w-1 h-full rounded-full bg-white origin-bottom"
                        style={{ animation: 'eqBounce 0.7s ease-in-out 0.18s infinite' }}
                      />
                      <span
                        className="w-1 h-full rounded-full bg-white origin-bottom"
                        style={{ animation: 'eqBounce 0.7s ease-in-out 0.36s infinite' }}
                      />
                    </span>
                    MP3 만드는 중...
                  </>
                ) : (
                  <>
                    <Download className="h-5 w-5 transition-transform group-hover:translate-y-0.5" />
                    {preview ? '이 노래 MP3로 바로 받기' : 'MP3 파일로 바로 받기'}
                  </>
                )}
              </span>
            </button>
          </form>

          {/* Working Progress Banner */}
          {status === 'working' && (
            <div className="animate-fade-up mt-4 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-3.5 text-center">
              <p className="text-sm font-bold text-amber-900">
                {progressLabels[stepIdx]}
              </p>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-amber-200/70">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FF4D6D] to-[#FF875B] transition-all duration-1000"
                  style={{ width: stepIdx === 0 ? '35%' : stepIdx === 1 ? '72%' : '92%' }}
                />
              </div>
              <p className="mt-1.5 text-[11px] font-medium text-amber-700/80">
                화면을 끄지 말고 잠깐만 기다려 주세요 (보통 15~25초)
              </p>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="animate-fade-up mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800 leading-relaxed">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {/* Celebration Done Banner */}
          {doneFile && (
            <div className="animate-fade-up mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-[15px] font-extrabold text-emerald-900 flex items-center gap-1">
                    저장 완료!
                    <Sparkles className="h-4 w-4 text-amber-500" />
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-emerald-800/90 break-all">
                    {doneFile}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                    다운로드 폴더에서 USB로 바로 복사하시면 됩니다!
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClear}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-emerald-200 py-2.5 text-sm font-bold text-emerald-700 shadow-xs hover:bg-emerald-100/50 active:scale-[0.99] transition"
              >
                <Plus className="h-4 w-4" />
                다음 노래 바로 받기
              </button>
            </div>
          )}
        </section>

        {/* Recently Saved List (So Mom never forgets which songs she already saved!) */}
        {recentTracks.length > 0 && (
          <section className="animate-fade-up rounded-[28px] bg-white/80 backdrop-blur-md border border-white/90 shadow-[0_10px_30px_rgba(28,25,23,0.04)] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-stone-800">
                <History className="h-4 w-4 text-rose-500" />
                방금 받은 노래 ({recentTracks.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  setRecentTracks([]);
                  localStorage.removeItem('yt_mp3_recent');
                }}
                className="text-xs font-semibold text-stone-400 hover:text-stone-600 transition"
              >
                목록 지우기
              </button>
            </div>
            <ul className="space-y-2.5">
              {recentTracks.map((track) => (
                <li
                  key={track.id}
                  className="flex items-center gap-3 rounded-2xl bg-[#FAF8F6] border border-stone-100 p-2.5 hover:border-rose-200/80 hover:bg-rose-50/30 transition"
                >
                  <img
                    src={track.thumbnailUrl}
                    alt={track.title}
                    className="h-11 w-16 shrink-0 rounded-xl object-cover bg-stone-200"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-[13px] font-bold text-stone-800 truncate">
                      {track.title}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-emerald-600">
                      MP3 저장됨 · {track.savedAt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRefillTrack(track)}
                    className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-white border border-rose-200/90 px-2.5 py-2 text-xs font-bold text-rose-600 shadow-xs hover:bg-rose-50 active:scale-95 transition"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    다시 받기
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Friendly 3-Step Mini Guide */}
        <section className="rounded-[24px] bg-white/70 backdrop-blur-md border border-white/80 px-4 py-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { step: '1단계', title: '링크 복사', desc: '유튜브 공유 버튼' },
              { step: '2단계', title: '붙여넣기', desc: '노래 자동 확인' },
              { step: '3단계', title: 'MP3 받기', desc: 'USB 바로 재생' },
            ].map((item) => (
              <div key={item.step} className="px-1">
                <span className="inline-block rounded-full bg-rose-100/90 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-600">
                  {item.step}
                </span>
                <div className="mt-1.5 text-xs sm:text-[13px] font-extrabold text-stone-800">
                  {item.title}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-stone-500">
                  {item.desc}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
