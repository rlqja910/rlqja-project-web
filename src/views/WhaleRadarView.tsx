import React, { useState, useEffect } from 'react';

interface Whale {
  id: number;
  market: string;
  ticker: string;
  name: string;
  price: string;
  volume: string;
  changePct: string;
  createdAt: string;
}

export const WhaleRadarView: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pin, setPin] = useState('');
  const [whales, setWhales] = useState<Whale[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === '8282') {
      setIsAuthenticated(true);
      fetchWhales();
    } else {
      alert('비밀번호가 틀렸습니다.');
      setPin('');
    }
  };

  const fetchWhales = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/admin/premarket-whales');
      if (response.ok) {
        const data = await response.json();
        setWhales(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isAuthenticated) {
      interval = setInterval(fetchWhales, 180000); // 3분 주기 갱신
    }
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="admin-login-container">
        <h2 style={{ color: '#00ffa3', marginBottom: '1rem', textShadow: '0 0 10px #00ffa3' }}>
          🚨 극비: 프리마켓 세력 레이더
        </h2>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="PIN 입력"
            style={{ padding: '0.8rem', borderRadius: '8px', border: '1px solid #333', background: '#111', color: 'white', textAlign: 'center', letterSpacing: '0.2em' }}
            autoFocus
          />
          <button type="submit" style={{ padding: '0.8rem 2rem', background: '#00ffa3', color: '#000', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
            입장하기
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="whale-radar-container" style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ color: '#00ffa3', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="pulsing-dot">🔴</span> 세력 매집 레이더
        </h1>
        <button onClick={fetchWhales} style={{ background: '#222', color: '#fff', border: '1px solid #444', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}>
          {isLoading ? '스캔 중...' : '수동 스캔'}
        </button>
      </div>

      <div style={{ background: '#111', borderRadius: '12px', padding: '1rem', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', color: '#fff' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #333', textAlign: 'left', color: '#888' }}>
              <th style={{ padding: '1rem' }}>시장</th>
              <th style={{ padding: '1rem' }}>종목명</th>
              <th style={{ padding: '1rem' }}>가격</th>
              <th style={{ padding: '1rem' }}>거래량/예상체결</th>
              <th style={{ padding: '1rem' }}>변동률</th>
              <th style={{ padding: '1rem' }}>포착 시간</th>
            </tr>
          </thead>
          <tbody>
            {whales.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#555' }}>
                  현재 포착된 세력 매집 의심 종목이 없습니다.<br/>(한국 08:30~09:00 / 미국 17:00~17:30 집중 스캔)
                </td>
              </tr>
            ) : (
              whales.map((whale, idx) => (
                <tr key={whale.id || idx} style={{ borderBottom: '1px solid #222', transition: 'background 0.2s' }}>
                  <td style={{ padding: '1rem' }}>
                    <span style={{ 
                      padding: '0.2rem 0.5rem', 
                      borderRadius: '4px', 
                      fontSize: '0.8rem',
                      background: whale.market === 'US' ? '#1a365d' : '#4a0e4e' 
                    }}>
                      {whale.market}
                    </span>
                  </td>
                  <td style={{ padding: '1rem', fontWeight: 'bold' }}>
                    {whale.name} {whale.ticker && <span style={{ color: '#666', fontSize: '0.8rem' }}>({whale.ticker})</span>}
                  </td>
                  <td style={{ padding: '1rem' }}>{whale.price}</td>
                  <td style={{ padding: '1rem', color: '#ffea00', fontWeight: 'bold' }}>{whale.volume}</td>
                  <td style={{ padding: '1rem', color: whale.changePct?.includes('-') ? '#ff4d4d' : '#00ffa3' }}>
                    {whale.changePct}
                  </td>
                  <td style={{ padding: '1rem', color: '#888', fontSize: '0.9rem' }}>
                    {new Date(whale.createdAt).toLocaleTimeString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .pulsing-dot {
          animation: pulse 1.5s infinite;
        }
        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.2; }
          100% { opacity: 1; }
        }
        .admin-login-container {
          height: 70vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }
      `}</style>
    </div>
  );
};
