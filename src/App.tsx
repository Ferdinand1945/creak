import { useCallback, useState } from 'react'
import Game from './game/Game'
import Panels, { type PanelId } from './components/Panels'
import './App.css'

function App() {
  const [openPanels, setOpenPanels] = useState<Record<PanelId, boolean>>({ about: false, info: false, contact: false })
  const [menuOpen, setMenuOpen] = useState(false)

  const handleTogglePanel = useCallback((panel: PanelId) => {
    setOpenPanels((prev) => ({ ...prev, [panel]: !prev[panel] }))
  }, [])

  const handleClose = useCallback((panel: PanelId) => {
    setOpenPanels((prev) => ({ ...prev, [panel]: false }))
  }, [])

  const toggleMenu = useCallback(() => {
    setMenuOpen(prev => !prev)
  }, [])

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden', background: '#87CEEB', margin: 0, padding: 0 }}>
      <Game onTogglePanel={handleTogglePanel} />
      <Panels openPanels={openPanels} onClose={handleClose} />
      <ControlsOverlay />
      <HeaderOverlay menuOpen={menuOpen} onToggleMenu={toggleMenu} />
    </div>
  )
}

function ControlsOverlay() {
  return (
    <div
      style={{
        position: 'absolute',
        left: 16,
        top: 16,
        background: 'rgba(0,0,0,0.35)',
        color: 'white',
        padding: '8px 12px',
        borderRadius: 8,
        fontSize: 14,
      }}
    >
      Move: Arrow Keys / WASD • Jump: Space/Up (hold Shift = higher) • Punch boxes
    </div>
  )
}

function HeaderOverlay({ menuOpen, onToggleMenu }: { menuOpen: boolean; onToggleMenu: () => void }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: 1024,
        top: 16,
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        background: 'rgba(255,255,255,0.9)',
        padding: '8px 12px',
        borderRadius: 8,
      }}
    >
      {/* Logo */}
      <div
        style={{
          color: 'black',
          fontSize: 24,
          fontWeight: 'bold',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        creark.io
      </div>

      {/* Hamburger Menu */}
      <div style={{ position: 'relative' }}>
        <button
          onClick={onToggleMenu}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div
            style={{
              width: 24,
              height: 3,
              backgroundColor: 'black',
              transition: 'all 0.3s ease',
              transform: menuOpen ? 'rotate(45deg) translate(5px, 5px)' : 'none',
            }}
          />
          <div
            style={{
              width: 24,
              height: 3,
              backgroundColor: 'black',
              transition: 'all 0.3s ease',
              opacity: menuOpen ? 0 : 1,
            }}
          />
          <div
            style={{
              width: 24,
              height: 3,
              backgroundColor: 'black',
              transition: 'all 0.3s ease',
              transform: menuOpen ? 'rotate(-45deg) translate(7px, -6px)' : 'none',
            }}
          />
        </button>

        {/* Menu Dropdown */}
        {menuOpen && (
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: 40,
              background: 'white',
              border: '1px solid #ddd',
              borderRadius: 8,
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              minWidth: 150,
              zIndex: 1001,
            }}
          >
            <div
              style={{
                padding: '12px 16px',
                borderBottom: '1px solid #eee',
                cursor: 'pointer',
                color: 'black',
                fontSize: 14,
                fontFamily: 'Arial, sans-serif',
              }}
              onClick={() => onToggleMenu()}
            >
              children1
            </div>
            <div
              style={{
                padding: '12px 16px',
                borderBottom: '1px solid #eee',
                cursor: 'pointer',
                color: 'black',
                fontSize: 14,
                fontFamily: 'Arial, sans-serif',
              }}
              onClick={() => onToggleMenu()}
            >
              children2
            </div>
            <div
              style={{
                padding: '12px 16px',
                cursor: 'pointer',
                color: 'black',
                fontSize: 14,
                fontFamily: 'Arial, sans-serif',
              }}
              onClick={() => onToggleMenu()}
            >
              children3
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
