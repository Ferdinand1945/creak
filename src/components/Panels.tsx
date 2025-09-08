import React from 'react'

export type PanelId = 'about' | 'info' | 'contact'

type PanelsProps = {
  openPanels: Record<PanelId, boolean>
  onClose: (id: PanelId) => void
}

export default function Panels({ openPanels, onClose }: PanelsProps) {
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {openPanels.about && (
        <Card title="About Us" onClose={() => onClose('about')}>
          We are Gaming Kreark — building playful, interactive web experiences inspired by classics.
        </Card>
      )}
      {openPanels.info && (
        <Card title="Info" onClose={() => onClose('info')}>
          Punch question boxes to toggle panels. Move with Arrow keys (or WASD). Jump with Space/Up.
        </Card>
      )}
      {openPanels.contact && (
        <Card title="Contact Us" onClose={() => onClose('contact')}>
          Email: contact@gamingkreark.example<br />
          X/Twitter: @gamingkreark
        </Card>
      )}
    </div>
  )
}

function Card({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div
      style={{
        position: 'absolute',
        top: 24,
        right: 24,
        width: 360,
        maxWidth: 'calc(100% - 48px)',
        padding: 16,
        borderRadius: 12,
        background: 'rgba(255, 255, 255, 0.92)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
        color: '#2d3436',
        pointerEvents: 'auto',
        backdropFilter: 'blur(4px)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <h3 style={{ margin: 0 }}>{title}</h3>
        <button
          onClick={onClose}
          style={{
            border: 'none',
            background: '#e74c3c',
            color: 'white',
            borderRadius: 8,
            padding: '6px 10px',
            cursor: 'pointer',
          }}
        >
          Close
        </button>
      </div>
      <div style={{ lineHeight: 1.5 }}>{children}</div>
    </div>
  )
}


