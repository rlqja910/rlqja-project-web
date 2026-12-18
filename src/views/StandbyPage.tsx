import { useEffect, useState } from 'react';
import { Sparkles, Clock, ShieldCheck } from 'lucide-react';

const formatKstTime = (date: Date) =>
  new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);

export function StandbyPage() {
  const [now, setNow] = useState<string>(() => formatKstTime(new Date()));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(formatKstTime(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      className="relative min-h-[100dvh] w-full overflow-hidden bg-[#09090b] text-zinc-100 flex flex-col items-center justify-center px-5 py-10 selection:bg-indigo-500/30 selection:text-indigo-200"
      style={{
        fontFamily:
          '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
      }}
    >
      {/* Subtle Ambient Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 left-1/2 h-[380px] w-[380px] sm:h-[520px] sm:w-[520px] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-[120px]" />
        <div className="absolute bottom-[-140px] right-[-80px] h-[300px] w-[300px] rounded-full bg-cyan-500/10 blur-[110px]" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      {/* Main Card */}
      <main className="relative z-10 w-full max-w-md sm:max-w-lg">
        <div className="rounded-3xl border border-white/10 bg-zinc-900/60 backdrop-blur-xl p-7 sm:p-10 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          {/* Status Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-emerald-300">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            RENEWAL IN PROGRESS
          </div>

          {/* Heading */}
          <h1 className="mt-6 text-[26px] sm:text-3xl font-bold tracking-tight leading-snug text-white">
            새로운 서비스로
            <br />
            <span className="bg-gradient-to-r from-indigo-300 via-cyan-200 to-emerald-200 bg-clip-text text-transparent">
              단장하고 있습니다
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-zinc-400">
            기존 페이지는 잠시 비공개로 전환되었습니다.
            <br />
            더 깔끔하고 빠른 새로운 기능으로 곧 찾아뵙겠습니다.
          </p>

          {/* Info Grid */}
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3.5 flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-zinc-500">상태</div>
                <div className="text-sm font-semibold text-zinc-200">새 페이지 준비 중</div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3.5 flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-zinc-500">기존 서비스</div>
                <div className="text-sm font-semibold text-zinc-200">일시 비공개 보관</div>
              </div>
            </div>
          </div>

          {/* Footer Clock */}
          <div className="mt-7 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-zinc-500">
            <div className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-zinc-500" />
              <span className="tabular-nums">{now} KST</span>
            </div>
            <span className="font-medium tracking-wider text-zinc-600">STANDBY</span>
          </div>
        </div>
      </main>
    </div>
  );
}
