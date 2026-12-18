import { useState, type FormEvent } from 'react';
import {
  Headphones,
  ClipboardPaste,
  X,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const isYoutubeLike = (raw: string) =>
  /^(https?:\/\/)?(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\/.+/i.test(raw.trim());

export function YoutubeAudioPage() {
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<'idle' | 'working' | 'done'>('idle');
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [doneFile, setDoneFile] = useState<string | null>(null);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text.trim());
        setError(null);
        setDoneFile(null);
      }
    } catch {
      setError('입력칸을 길게 눌러 직접 붙여넣기 해 주세요.');
    }
  };

  const handleClear = () => {
    setUrl('');
    setError(null);
    setDoneFile(null);
    setStatus('idle');
  };

  const handleConvertAndDownload = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError('먼저 유튜브 주소를 넣어 주세요.');
      return;
    }
    if (!isYoutubeLike(trimmed)) {
      setError('유튜브 주소(youtube.com 또는 youtu.be)만 넣을 수 있어요.');
      return;
    }

    setStatus('working');
    setStatusText('소리를 뽑아내고 있어요... (잠시만 기다려 주세요)');
    setError(null);
    setDoneFile(null);

    try {
      const res = await fetch(
        `/api/yt-audio/download?url=${encodeURIComponent(trimmed)}&ext=mp4`
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setError(errData?.error || '변환에 실패했어요. 잠시 후 다시 시도해 주세요.');
        setStatus('idle');
        return;
      }

      setStatusText('파일을 저장하고 있어요...');
      const blob = await res.blob();
      let filename = '유튜브_오디오.mp4';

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
    } catch {
      setError('인터넷 연결을 확인한 뒤 다시 눌러 주세요.');
      setStatus('idle');
    }
  };

  return (
    <div
      className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#07070b] text-zinc-100 flex flex-col items-center justify-center px-5 py-8 selection:bg-rose-500/30 selection:text-rose-200"
      style={{
        fontFamily:
          '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
      }}
    >
      {/* Ambient Glow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-36 left-1/2 h-[340px] w-[340px] sm:h-[500px] sm:w-[500px] -translate-x-1/2 rounded-full bg-rose-500/18 blur-[120px]" />
        <div className="absolute bottom-[-120px] right-[-60px] h-[280px] w-[280px] rounded-full bg-violet-600/15 blur-[120px]" />
      </div>

      <main className="relative z-10 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/25 bg-rose-500/10 px-4 py-1.5 text-xs font-semibold text-rose-300">
            <Headphones className="h-4 w-4" />
            유튜브 소리만 저장하기
          </div>

          <h1 className="mt-4 text-[30px] sm:text-4xl font-extrabold tracking-tight leading-tight text-white">
            유튜브 링크 넣으면
            <br />
            <span className="bg-gradient-to-r from-rose-400 via-pink-300 to-violet-300 bg-clip-text text-transparent">
              소리만 MP4로 저장
            </span>
          </h1>
        </div>

        {/* Main Card */}
        <section className="rounded-3xl border border-white/10 bg-zinc-900/75 backdrop-blur-2xl p-5 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <form onSubmit={handleConvertAndDownload} className="space-y-4">
            {/* Step 1: Paste / Input */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="yt-url" className="text-sm font-semibold text-zinc-200">
                  1. 유튜브 주소 입력
                </label>
                {!url && (
                  <button
                    type="button"
                    onClick={handlePaste}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25 active:scale-95 transition"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    복사한 주소 붙여넣기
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
                    if (error) setError(null);
                  }}
                  className="w-full rounded-2xl border border-white/15 bg-black/50 py-4 pl-4 pr-12 text-base text-white placeholder-zinc-500 outline-none transition focus:border-rose-400/70 focus:ring-2 focus:ring-rose-500/20"
                />
                {url && (
                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label="지우기"
                    className="absolute right-2.5 rounded-xl p-2 text-zinc-400 hover:bg-white/10 hover:text-white transition"
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>

            {/* Step 2: 1-Click Download */}
            <button
              type="submit"
              disabled={status === 'working'}
              className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-violet-600 px-5 py-4 text-base sm:text-lg font-extrabold text-white shadow-[0_12px_32px_rgba(244,63,94,0.35)] hover:brightness-110 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed transition"
            >
              {status === 'working' ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  변환 중...
                </>
              ) : (
                <>
                  <Download className="h-5 w-5" />
                  MP4 파일로 바로 받기
                </>
              )}
            </button>
          </form>

          {/* Working Status */}
          {status === 'working' && (
            <p className="mt-4 text-center text-sm text-zinc-300 animate-pulse">
              {statusText}
            </p>
          )}

          {/* Error Box */}
          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-500/35 bg-rose-500/12 p-4 text-sm text-rose-200 leading-relaxed">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Done Box */}
          {doneFile && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/12 p-4 text-sm text-emerald-200 leading-relaxed">
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-emerald-400" />
              <div>
                <div className="font-bold">저장 완료!</div>
                <div className="mt-0.5 text-xs text-emerald-300/90 break-all">{doneFile}</div>
              </div>
            </div>
          )}
        </section>

        {/* Simple Usage Guide */}
        <p className="mt-5 text-center text-xs text-zinc-500 leading-relaxed">
          유튜브에서 <span className="text-zinc-300 font-medium">공유 → 링크 복사</span> 후
          위 버튼만 누르면 바로 저장됩니다.
        </p>
      </main>
    </div>
  );
}
