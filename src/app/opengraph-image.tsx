import { ImageResponse } from 'next/og';

export const alt = 'APEX BREWS | Precision-Engineered Motorsport Coffee & Hospitality';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(135deg, #050508 0%, #15151E 50%, #0e0e16 100%)',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'sans-serif',
          color: 'white',
          border: '12px solid #E10600',
          position: 'relative',
        }}
      >
        {/* Neon Accents */}
        <div
          style={{
            position: 'absolute',
            top: 40,
            left: 50,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              width: 14,
              height: 14,
              borderRadius: '50%',
              backgroundColor: '#E10600',
            }}
          />
          <span
            style={{
              color: '#E10600',
              fontWeight: 900,
              letterSpacing: 4,
              fontSize: 20,
            }}
          >
            APEX MOTORSPORT TELEMETRY & HOSPITALITY
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            padding: '0 60px',
          }}
        >
          <h1
            style={{
              fontSize: 72,
              fontWeight: 900,
              letterSpacing: 2,
              margin: '0 0 20px',
              textTransform: 'uppercase',
              color: '#FFFFFF',
            }}
          >
            APEX <span style={{ color: '#E10600' }}>BREWS</span> ROASTERY
          </h1>
          <p
            style={{
              fontSize: 28,
              color: '#9CA3AF',
              maxWidth: 900,
              lineHeight: 1.4,
              margin: 0,
            }}
          >
            Precision-Engineered Motorsport Coffee, VIP Paddock Dining & Telemetry Roasting.
          </p>
        </div>

        <div
          style={{
            position: 'absolute',
            bottom: 40,
            display: 'flex',
            gap: 30,
            fontSize: 18,
            color: '#FFD700',
            fontWeight: 700,
            letterSpacing: 2,
          }}
        >
          <span>🏎️ GRAND PRIX TELEMETRY</span>
          <span>☕ 88+ SCA ROASTS</span>
          <span>🏆 VIP PADDOCK PASS</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
