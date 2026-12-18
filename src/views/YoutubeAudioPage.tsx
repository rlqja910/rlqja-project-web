import { useState, type FormEvent } from 'react';
import {
  Headphones,
  Link2,
  ClipboardPaste,
  X,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Music2,
  Clock,
  HardDrive,
} from 'lucide-react';

interface VideoInfo {
  id: string;
  title: string;
  uploader: string;
  duration: number;
  thumbnail: string;
  filesize: number;
  abr: number;
}

const formatDuration = (sec: number) => {
  if (!sec || sec <= 0) return '0:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
};

const formatSize = (bytes: number) => {
  if (!bytes || bytes <= 0) return '자동 최적화';
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `약 ${mb.toFixed(1)} MB` : `약 ${Math.round(bytes / 1024)} KB`;
};

const isYoutubeLike = (raw: string) =>
  /^(https?:\/\/)?(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\/.+/i.test(raw.trim());

export function YoutubeAudioPage() {
  const [url, setUrl] = useState('');
  const [ext, setExt] = useState<'mp4' | 'm4a'>('mp4');
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text.trim());
        setError(null);
        setDoneMessage(null);
      }
    } catch {
      setError('클립보드 접근 권한이 없어 직접 붙여넣어 주세요.');
    }
  };

  const handleClear = () => {
    setUrl('');
    setInfo(null);
    setError(null);
    setDoneMessage(null);
  };

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError('유튜브 링크를 입력해 주세요.');
      return;
    }
    if (!isYoutubeLike(trimmed)) {
      setError('올바른 유튜브 링크(youtube.com 또는 youtu.be)만 지원합니다.');
      return;
    }

    setLoadingInfo(true);
    setError(null);
    setDoneMessage(null);
    setInfo(null);

    try {
      const res = await fetch(`/api/yt-audio/info?url=${encodeURIComponent(trimmed)}`);
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success) {
        setError(data?.error || '영상 정보를 불러오지 못했습니다. 링크를 다시 확인해 주세요.');
        return;
      }

      setInfo({
        id: data.id,
        title: data.title,
        uploader: data.uploader,
        duration: data.duration,
        thumbnail: data.thumbnail,
        filesize: data.filesize,
        abr: data.abr,
      });
    } catch {
      setError('서버와 통신하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setLoadingInfo(false);
    }
  };

  const handleDownload = async () => {
    const trimmed = url.trim();
    if (!trimmed || downloading) return;

    setDownloading(true);
    setError(null);
    setDoneMessage(null);

    try {
      const res = await fetch(
        `/api/yt-audio/download?url=${encodeURIComponent(trimmed)}&ext=${ext}`
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setError(errData?.error || '오디오 변환 중 오류가 발생했습니다.');
        return;
      }

      const blob = await res.blob();
      let filename = `${(info?.title || 'youtube_audio').replace(/[\\/:*?"<>|]+/g, ' ').trim()}.${ext}`;

      const disp = res.headers.get('Content-Disposition') || '';
      const utf8Match = disp.match(/filename\*=UTF-8''([^;]+)/i);
      if (utf8Match?.[1]) {
        try {
          filename = decodeURIComponent(utf8Match[1]);
        } catch {
          // keep fallback filename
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

      setDoneMessage(`다운로드 완료! (${filename})`);
    } catch {
      setError('다운로드 중 네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#07070b] text-zinc-100 flex flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12 selection:bg-rose-500/30 selection:text-rose-200"
      style={{
        fontFamily:
          '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
      }}
    >
      {/* Ambient Studio Glow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-36 left-1/2 h-[340px] w-[340px] sm:h-[520px] sm:w-[520px] -translate-x-1/2 rounded-full bg-rose-500/18 blur-[120px]" />
        <div className="absolute bottom-[-120px] right-[-60px] h-[300px] w-[300px] rounded-full bg-violet-600/15 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
      </div>

      <main className="relative z-10 w-full max-w-md sm:max-w-lg">
        {/* Header */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/25 bg-rose-500/10 px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold tracking-wider text-rose-300">
            <Headphones className="h-3.5 w-3.5" />
            AUDIO ONLY · MP4 CONVERTER
          </div>

          <h1 className="mt-4 text-[28px] sm:text-4xl font-extrabold tracking-tight leading-[1.2] text-white">
            유튜브 소리만
            <br />
            <span className="bg-gradient-to-r from-rose-400 via-fuchsia-300 to-indigo-300 bg-clip-text text-transparent">
              MP4로 바로 변환
            </span>
          </h1>

          <p className="mt-2.5 text-sm sm:text-[15px] text-zinc-400">
            영상 없이 오디오 트랙만 깔끔하게 뽑아 즉시 저장하세요.
          </p>
        </div>

        {/* Main Card */}
        <section className="rounded-3xl border border-white/10 bg-zinc-900/70 backdrop-blur-2xl p-5 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <form onSubmit={handleAnalyze} className="space-y-4">
            {/* URL Input */}
            <div>
              <label htmlFor="yt-url" className="block text-xs font-medium text-zinc-400 mb-2">
                유튜브 링크
              </label>
              <div className="relative flex items-center">
                <Link2 className="pointer-events-none absolute left-3.5 h-4 w-4 text-zinc-500" />
                <input
                  id="yt-url"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  placeholder="https://youtu.be/..."
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full rounded-2xl border border-white/10 bg-black/45 py-3.5 pl-10 pr-24 text-sm sm:text-[15px] text-white placeholder-zinc-600 outline-none transition focus:border-rose-400/60 focus:ring-2 focus:ring-rose-500/20"
                />
                <div className="absolute right-2 flex items-center gap-1">
                  {url ? (
                    <button
                      type="button"
                      onClick={handleClear}
                      aria-label="입력 지우기"
                      className="rounded-xl p-2 text-zinc-400 hover:bg-white/10 hover:text-white transition"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePaste}
                      className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.06] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/15 active:scale-95 transition"
                    >
                      <ClipboardPaste className="h-3.5 w-3.5" />
                      붙여넣기
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Format Selector */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setExt('mp4')}
                className={`rounded-2xl border px-3.5 py-2.5 text-left transition active:scale-[0.98] ${
                  ext === 'mp4'
                    ? 'border-rose-400/60 bg-rose-500/15 text-white shadow-[0_0_20px_rgba(244,63,94,0.15)]'
                    : 'border-white/8 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm font-bold">MP4 (소리만)</span>
                  {ext === 'mp4' && <span className="h-2 w-2 rounded-full bg-rose-400" />}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">AAC 오디오 · 범용 호환</div>
              </button>

              <button
                type="button"
                onClick={() => setExt('m4a')}
                className={`rounded-2xl border px-3.5 py-2.5 text-left transition active:scale-[0.98] ${
                  ext === 'm4a'
                    ? 'border-violet-400/60 bg-violet-500/15 text-white shadow-[0_0_20px_rgba(139,92,246,0.15)]'
                    : 'border-white/8 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm font-bold">M4A (오디오)</span>
                  {ext === 'm4a' && <span className="h-2 w-2 rounded-full bg-violet-400" />}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">음원 전용 확장자</div>
              </button>
            </div>

            {/* Analyze Button */}
            <button
              type="submit"
              disabled={loadingInfo || downloading}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-violet-600 px-5 py-3.5 text-sm sm:text-[15px] font-bold text-white shadow-[0_10px_30px_rgba(244,63,94,0.3)] hover:brightness-110 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {loadingInfo ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  영상 정보 불러오는 중...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  변환 준비하기
                </>
              )}
            </button>
          </form>

          {/* Error Box */}
          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs sm:text-sm text-rose-200 leading-relaxed">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Success Box */}
          {doneMessage && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs sm:text-sm text-emerald-200 leading-relaxed">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
              <span className="break-all">{doneMessage}</span>
            </div>
          )}

          {/* Preview & Download Card */}
          {info && (
            <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-black/40">
              {info.thumbnail && (
                <div className="relative aspect-video w-full overflow-hidden bg-zinc-950">
                  <img
                    src={info.thumbnail}
                    alt={info.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-black/75 backdrop-blur px-2 py-1 text-[11px] font-semibold text-white tabular-nums">
                    <Clock className="h-3 w-3 text-rose-400" />
                    {formatDuration(info.duration)}
                  </span>
                </div>
              )}

              <div className="p-4 space-y-3.5">
                <div>
                  <h2 className="text-sm sm:text-[15px] font-bold text-white leading-snug line-clamp-2">
                    {info.title}
                  </h2>
                  {info.uploader && (
                    <p className="mt-1 text-xs text-zinc-400 truncate">{info.uploader}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-300">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1">
                    <Music2 className="h-3 w-3 text-rose-400" />
                    {ext.toUpperCase()} · {Math.round(info.abr || 128)}kbps
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1">
                    <HardDrive className="h-3 w-3 text-violet-400" />
                    {formatSize(info.filesize)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={downloading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-white text-zinc-950 px-4 py-3 text-sm font-extrabold hover:bg-zinc-200 active:scale-[0.99] disabled:opacity-60 transition"
                >
                  {downloading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      오디오 추출 및 다운로드 중...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      {ext.toUpperCase()} 파일 다운로드
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Feature Footer */}
        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          {[
            { label: '오디오 전용', sub: '초경량 추출' },
            { label: '원본 음질', sub: '무손실 컨테이너' },
            { label: '즉시 저장', sub: '모바일·PC 지원' },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-white/8 bg-white/[0.025] px-2 py-2.5"
            >
              <div className="text-xs font-semibold text-zinc-200">{item.label}</div>
              <div className="mt-0.5 text-[10px] text-zinc-500">{item.sub}</div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
