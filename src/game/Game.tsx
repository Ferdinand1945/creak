import { useEffect, useRef } from 'react'

type PanelId = 'about' | 'info' | 'contact'

type GameProps = {
  onTogglePanel: (panel: PanelId) => void
}

type Player = {
  x: number
  y: number
  width: number
  height: number
  velocityX: number
  velocityY: number
  onGround: boolean
  prevX: number
  prevY: number
}

type Box = {
  id: PanelId
  x: number
  y: number
  width: number
  height: number
  open: boolean
  text: string
  lastToggleAt: number
  visible: boolean
}

type Enemy = {
  x: number
  y: number
  width: number
  height: number
  velocityX: number
  direction: -1 | 1
  changeDirAt: number
  alive: boolean
}

type Platform = {
  x: number
  y: number
  width: number
  height: number
  leftBound: number
  rightBound: number
  speed: number
  dir: -1 | 1
}

const GRAVITY_PX_PER_S2 = 1500
const MOVE_SPEED_PX_PER_S = 260
const JUMP_SPEED_PX_PER_S = 560

export default function Game({ onTogglePanel }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const requestRef = useRef<number | null>(null)
  const inputs = useRef({ left: false, right: false, up: false, shift: false })
  const camera = useRef({ x: 0 })

  // Static world elements - positions will be set in resize
  const boxesRef = useRef<Box[]>([
    {
      id: 'about',
      x: 400,
      y: 0, // Will be set relative to ground
      width: 40,
      height: 40,
      open: false,
      text:
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor.',
      lastToggleAt: 0,
      visible: true,
    },
    {
      id: 'info',
      x: 720,
      y: 0, // Will be set relative to ground
      width: 40,
      height: 40,
      open: false,
      text:
        'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip.',
      lastToggleAt: 0,
      visible: true,
    },
    {
      id: 'contact',
      x: 1040,
      y: 0, // Will be set relative to ground
      width: 40,
      height: 40,
      open: false,
      text:
        'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat.',
      lastToggleAt: 0,
      visible: true,
    },
    {
      id: 'about', // Reuse id for stepping stone
      x: 200, // Same x as higher platform box
      y: 0, // Will be set to jump height from ground
      width: 40,
      height: 40,
      open: false,
      text: '', // No text for stepping stone
      lastToggleAt: 0,
      visible: true, // Starts visible for testing
    },
  ])

  const enemiesRef = useRef<Enemy[]>([
    { x: 600, y: 0, width: 18, height: 16, velocityX: 40, direction: -1, changeDirAt: 0, alive: true },
    { x: 900, y: 0, width: 18, height: 16, velocityX: 55, direction: 1, changeDirAt: 0, alive: true },
    { x: 500, y: 0, width: 18, height: 16, velocityX: 20, direction: 1, changeDirAt: 0, alive: true },
  ])

  const platformRef = useRef<Platform>({
    x: 700,
    y: 0,
    width: 140,
    height: 16,
    leftBound: 520,
    rightBound: 1080,
    speed: 80,
    dir: 1,
  })

  const platform2Ref = useRef<Platform>({
    x: 200,
    y: 0,
    width: 120,
    height: 16,
    leftBound: 100,
    rightBound: 400,
    speed: 60,
    dir: -1,
  })

  const playerRef = useRef<Player>({
    x: 100,
    y: 0, // Will be set to ground level in resize
    width: 28,
    height: 48,
    velocityX: 0,
    velocityY: 0,
    onGround: true,
    prevX: 100,
    prevY: 0,
  })

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') inputs.current.left = true
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') inputs.current.right = true
      if (e.key === 'ArrowUp' || e.key === ' ' || e.key.toLowerCase() === 'w') inputs.current.up = true
      if (e.key === 'Shift') inputs.current.shift = true
    }
    function handleKeyUp(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') inputs.current.left = false
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') inputs.current.right = false
      if (e.key === 'ArrowUp' || e.key === ' ' || e.key.toLowerCase() === 'w') inputs.current.up = false
      if (e.key === 'Shift') inputs.current.shift = false
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  useEffect(() => {
    const canvasEl = canvasRef.current
    if (!canvasEl) return
    const ctx = canvasEl.getContext('2d')
    if (!ctx) return

    // Non-null aliases for inner functions
    const canvas: HTMLCanvasElement = canvasEl
    const g: CanvasRenderingContext2D = ctx

    let lastTime = performance.now()
    const nowRef = { now: lastTime }
    let groundY = 0
    let worldHeight = 0

    function resize() {
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      
      // Set ground to 80% of viewport height
      groundY = window.innerHeight * 0.8
      worldHeight = window.innerHeight
      
      // Position player on ground if not already set
      if (playerRef.current.y === 0) {
        playerRef.current.y = groundY - playerRef.current.height
        playerRef.current.prevY = groundY - playerRef.current.height
      }
      
      // Position boxes relative to ground
      boxesRef.current.forEach((box, index) => {
        if (box.y === 0) {
          const heights = [140, 100, 140] // Different heights for variety
          box.y = groundY - box.height - heights[index]
        }
      })

      // Position enemies on ground if not yet set
      enemiesRef.current.forEach((e) => {
        if (e.y === 0) {
          e.y = groundY - e.height
        }
      })

      // Position platform above boxes if not set
      if (platformRef.current.y === 0) {
        platformRef.current.y = groundY - 240
      }

      // Position second platform higher (requires shift jump)
      if (platform2Ref.current.y === 0) {
        platform2Ref.current.y = groundY - 400
      }

      // Ensure an extra box above the first platform exists and is positioned
      const extra = boxesRef.current.find((b) => b.id === 'info' && b.x > 1000) as Box | undefined
      if (!extra) {
        boxesRef.current.push({
          id: 'info',
          x: platformRef.current.x + platformRef.current.width / 2 - 20,
          y: platformRef.current.y - 100,
          width: 40,
          height: 40,
          open: false,
          text: 'Floating platform secret: lorem ipsum dolor sit amet.',
          lastToggleAt: 0,
          visible: true,
        })
        } else if (extra && extra.y === 0) {
          extra.y = platformRef.current.y - 120 // Much higher above platform
        }

      // Ensure a box above the second platform exists and is positioned
      const extra2 = boxesRef.current.find((b) => b.id === 'contact' && b.x < 300) as Box | undefined
      if (!extra2) {
        boxesRef.current.push({
          id: 'contact',
          x: platform2Ref.current.x + platform2Ref.current.width / 2 - 20,
          y: platform2Ref.current.y - 100,
          width: 40,
          height: 40,
          open: false,
          text: 'High platform secret: consectetur adipiscing elit, sed do eiusmod tempor incididunt.',
          lastToggleAt: 0,
          visible: true,
        })
        } else if (extra2 && extra2.y === 0) {
          extra2.y = platform2Ref.current.y - 100
        }

      // Position the invisible stepping stone box
      const steppingStone = boxesRef.current.find((b) => b.x === 200 && !b.visible) as Box | undefined
      if (steppingStone && steppingStone.y === 0) {
        steppingStone.y = groundY - 120 // Jump height from ground
      }
    }
    resize()
    const onResize = () => resize()
    window.addEventListener('resize', onResize)

    function update(dt: number) {
      const player = playerRef.current
      player.prevX = player.x
      player.prevY = player.y

      // Horizontal input
      let targetVX = 0
      if (inputs.current.left) targetVX -= MOVE_SPEED_PX_PER_S
      if (inputs.current.right) targetVX += MOVE_SPEED_PX_PER_S
      player.velocityX = targetVX

      // Jump
      if (inputs.current.up && player.onGround) {
        const jumpSpeed = inputs.current.shift ? JUMP_SPEED_PX_PER_S * 1.4 : JUMP_SPEED_PX_PER_S
        player.velocityY = -jumpSpeed
        player.onGround = false
      }

      // Gravity
      player.velocityY += GRAVITY_PX_PER_S2 * dt

      // Integrate
      player.x += player.velocityX * dt
      player.y += player.velocityY * dt

      // Ground collision
      if (player.y + player.height >= groundY) {
        player.y = groundY - player.height
        player.velocityY = 0
        player.onGround = true
      } else {
        player.onGround = false
      }

      // Simple world bounds (left only)
      if (player.x < 0) player.x = 0

      // Box collisions: detect hit from below to trigger panel
      boxesRef.current.forEach((box) => {
        const intersecting =
          player.x < box.x + box.width &&
          player.x + player.width > box.x &&
          player.y < box.y + box.height &&
          player.y + player.height > box.y

        if (intersecting) {
          const wasBelowPreviously = player.prevY + player.height <= box.y
          const wasAbovePreviously = player.prevY >= box.y + box.height
          const wasLeftPreviously = player.prevX + player.width <= box.x
          const wasRightPreviously = player.prevX >= box.x + box.width

          // Make stepping stone disappear when touched (for testing)
          if (box.visible && !box.text) {
            box.visible = false
          }

          // Only toggle when the player head-butts the box from BELOW (moving upward)
          // Note: 'wasAbovePreviously' means the player was previously below the box (naming is inverted)
          if (wasAbovePreviously && player.velocityY < 0 && box.text) {
            const now = nowRef.now
            if (now - box.lastToggleAt > 300) {
              box.open = !box.open
              box.lastToggleAt = now
            }
          }

          // Resolve penetration
          if (wasBelowPreviously) {
            // Landed on top of the box from above – do NOT toggle
            player.y = box.y - player.height
            player.velocityY = 0
            player.onGround = true // Allow jumping from boxes
          } else if (wasAbovePreviously) {
            // Hit from below: push player under the box and stop upward motion
            player.y = box.y + box.height
            player.velocityY = 0
          } else if (wasLeftPreviously) {
            player.x = box.x - player.width
          } else if (wasRightPreviously) {
            player.x = box.x + box.width
          }
        }
      })

      // Enemies logic: wander and bounce on edges
      enemiesRef.current.forEach((e) => {
        if (!e.alive) return
        // Randomly change direction every 1-3 seconds
        if (nowRef.now > e.changeDirAt) {
          e.direction = Math.random() < 0.5 ? -1 : 1
          e.changeDirAt = nowRef.now + 1000 + Math.random() * 2000
        }
        e.x += e.direction * e.velocityX * dt
        // World bounds bounce
        if (e.x < 0) {
          e.x = 0
          e.direction = 1
        }
      })

      // Player vs enemies collisions
      enemiesRef.current.forEach((e) => {
        if (!e.alive) return
        const intersecting =
          player.x < e.x + e.width &&
          player.x + player.width > e.x &&
          player.y < e.y + e.height &&
          player.y + player.height > e.y
        if (intersecting) {
          const stomped = player.prevY + player.height <= e.y
          if (stomped) {
            // Enemy dies, player gets a small bounce
            e.alive = false
            player.velocityY = -JUMP_SPEED_PX_PER_S * 0.6
          } else {
            // Player dies -> restart
            restartLevel()
          }
        }
      })

      // Platform movement (ping-pong)
      const pf = platformRef.current
      const prevX = pf.x
      pf.x += pf.dir * pf.speed * dt
      if (pf.x < pf.leftBound) {
        pf.x = pf.leftBound
        pf.dir = 1
      } else if (pf.x + pf.width > pf.rightBound) {
        pf.x = pf.rightBound - pf.width
        pf.dir = -1
      }

      // Second platform movement (ping-pong)
      const pf2 = platform2Ref.current
      const prevX2 = pf2.x
      pf2.x += pf2.dir * pf2.speed * dt
      if (pf2.x < pf2.leftBound) {
        pf2.x = pf2.leftBound
        pf2.dir = 1
      } else if (pf2.x + pf2.width > pf2.rightBound) {
        pf2.x = pf2.rightBound - pf2.width
        pf2.dir = -1
      }

      // Player vs platform (from above)
      const playerBottomPrev = player.prevY + player.height
      const landingFromAbove =
        playerBottomPrev <= pf.y &&
        player.x < pf.x + pf.width &&
        player.x + player.width > pf.x &&
        player.y + player.height >= pf.y &&
        player.velocityY >= 0
      if (landingFromAbove) {
        player.y = pf.y - player.height
        player.velocityY = 0
        player.onGround = true
        // move with platform delta
        const deltaX = pf.x - prevX
        player.x += deltaX
      }

      // Player vs second platform (from above)
      const landingFromAbove2 =
        playerBottomPrev <= pf2.y &&
        player.x < pf2.x + pf2.width &&
        player.x + player.width > pf2.x &&
        player.y + player.height >= pf2.y &&
        player.velocityY >= 0
      if (landingFromAbove2) {
        player.y = pf2.y - player.height
        player.velocityY = 0
        player.onGround = true
        // move with platform delta
        const deltaX2 = pf2.x - prevX2
        player.x += deltaX2
      }

      // Cleanup dead enemies occasionally
      enemiesRef.current = enemiesRef.current.filter((e) => e.alive)

      // Camera follows player
      const canvasWidth = canvas.width / (window.devicePixelRatio || 1)
      const desired = Math.max(0, player.x - canvasWidth / 2 + player.width / 2)
      camera.current.x += (desired - camera.current.x) * 0.12
      // Clamp camera to non-negative
      if (camera.current.x < 0) camera.current.x = 0
    }

    function draw() {
      const player = playerRef.current
      const camX = Math.floor(camera.current.x)

      // Sky
      g.fillStyle = '#87CEEB'
      g.fillRect(0, 0, canvas.width, canvas.height)

      g.save()
      g.translate(-camX, 0)

      // Ground shadow
      g.fillStyle = 'rgba(0,0,0,0.2)'
      g.fillRect(0 - 2000, groundY + 2, 4000, worldHeight - groundY)
      
      // Ground gradient
      const groundGradient = g.createLinearGradient(0, groundY, 0, worldHeight)
      groundGradient.addColorStop(0, '#7ed321')
      groundGradient.addColorStop(0.3, '#6ab04c')
      groundGradient.addColorStop(0.7, '#5a9a3f')
      groundGradient.addColorStop(1, '#4a7c32')
      g.fillStyle = groundGradient
      g.fillRect(0 - 2000, groundY, 4000, worldHeight - groundY)
      
      // Ground highlight
      g.fillStyle = 'rgba(255,255,255,0.2)'
      g.fillRect(0 - 2000, groundY, 4000, 8)
      
      // Ground top line with depth
      g.fillStyle = '#2d3436'
      g.fillRect(0 - 2000, groundY - 3, 4000, 3)
      g.fillStyle = '#636e72'
      g.fillRect(0 - 2000, groundY - 1, 4000, 1)

      // Decorative hills
      drawHills(g, groundY)

      // Boxes
      boxesRef.current.forEach((box) => {
        if (box.visible) {
          drawBox(g, box)
          if (box.open) drawBubble(g, box)
        }
      })

      // Enemies
      enemiesRef.current.forEach((e) => drawEnemy(g, e))

      // Platforms
      drawPlatform(g, platformRef.current)
      drawPlatform(g, platform2Ref.current)

      // Player
      drawPlayer(g, player)

      g.restore()
    }

    function loop(now: number) {
      const dt = Math.min(0.033, (now - lastTime) / 1000)
      lastTime = now
      nowRef.now = now
      update(dt)
      draw()
      requestRef.current = requestAnimationFrame(loop)
    }

    requestRef.current = requestAnimationFrame(loop)

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current)
      window.removeEventListener('resize', onResize)
    }
    
    function restartLevel() {
      const player = playerRef.current
      // Reset player
      player.x = 100
      player.y = groundY - player.height
      player.prevX = player.x
      player.prevY = player.y
      player.velocityX = 0
      player.velocityY = 0
      player.onGround = true
      // Reset enemies
      enemiesRef.current = [
        { x: 600, y: groundY - 16, width: 18, height: 16, velocityX: 40, direction: -1, changeDirAt: nowRef.now + 1000, alive: true },
        { x: 900, y: groundY - 16, width: 18, height: 16, velocityX: 55, direction: 1, changeDirAt: nowRef.now + 1200, alive: true },
        { x: 500, y: groundY - 16, width: 18, height: 16, velocityX: 20, direction: 1, changeDirAt: nowRef.now + 800, alive: true },
      ]
      // Reset platforms
      platformRef.current.x = 700
      platformRef.current.y = groundY - 240
      platformRef.current.dir = 1
      platform2Ref.current.x = 200
      platform2Ref.current.y = groundY - 400
      platform2Ref.current.dir = -1
      // Close all bubbles and reset stepping stone visibility
      boxesRef.current.forEach((b) => {
        b.open = false
        if (b.x === 200 && !b.text) {
          b.visible = true // Reset stepping stone to visible for testing
        }
      })
      // Reset camera
      camera.current.x = 0
    }
  }, [onTogglePanel])

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'center' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100vh', display: 'block' }} />
    </div>
  )
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: Player) {
  // Body
  ctx.fillStyle = '#e74c3c'
  ctx.fillRect(p.x, p.y, p.width, p.height)

  // Hat
  ctx.fillStyle = '#c0392b'
  ctx.fillRect(p.x - 2, p.y - 10, p.width + 4, 10)
}

function drawBox(ctx: CanvasRenderingContext2D, box: Box) {
  // Box base
  ctx.fillStyle = '#f1c40f'
  ctx.fillRect(box.x, box.y, box.width, box.height)
  // Border
  ctx.strokeStyle = '#e67e22'
  ctx.lineWidth = 3
  ctx.strokeRect(box.x + 1.5, box.y + 1.5, box.width - 3, box.height - 3)
  // Question mark (only for boxes with text)
  if (box.text) {
    ctx.fillStyle = '#7f8c8d'
    ctx.font = 'bold 20px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('?', box.x + box.width / 2, box.y + box.height / 2 + 7)
  }
}

function drawHills(ctx: CanvasRenderingContext2D, groundY: number) {
  const hills = [
    { x: -200, w: 300, h: 100 },
    { x: 200, w: 240, h: 80 },
    { x: 600, w: 360, h: 120 },
    { x: 900, w: 260, h: 90 },
    { x: 1300, w: 400, h: 140 },
  ]
  hills.forEach((h) => {
    // Hill shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)'
    ctx.beginPath()
    ctx.ellipse(h.x + 2, groundY + 2, h.w, h.h, 0, Math.PI, 0)
    ctx.fill()
    
    // Hill gradient
    const hillGradient = ctx.createRadialGradient(h.x, groundY - h.h/2, 0, h.x, groundY - h.h/2, h.h)
    hillGradient.addColorStop(0, '#7fdbda')
    hillGradient.addColorStop(0.5, '#55efc4')
    hillGradient.addColorStop(1, '#00b894')
    ctx.fillStyle = hillGradient
    ctx.beginPath()
    ctx.ellipse(h.x, groundY, h.w, h.h, 0, Math.PI, 0)
    ctx.fill()
    
    // Hill highlight
    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.beginPath()
    ctx.ellipse(h.x, groundY - h.h/4, h.w * 0.8, h.h * 0.3, 0, Math.PI, 0)
    ctx.fill()
  })
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy) {
  // Enemy shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(e.x + 1, e.y + 1, e.width, e.height)
  
  // Enemy gradient
  const enemyGradient = ctx.createLinearGradient(e.x, e.y, e.x, e.y + e.height)
  enemyGradient.addColorStop(0, '#34495e')
  enemyGradient.addColorStop(0.5, '#2c3e50')
  enemyGradient.addColorStop(1, '#1a252f')
  ctx.fillStyle = enemyGradient
  ctx.fillRect(e.x, e.y, e.width, e.height)
  
  // Enemy highlight
  ctx.fillStyle = 'rgba(255,255,255,0.2)'
  ctx.fillRect(e.x, e.y, e.width, e.height / 3)
  
  // Enemy border
  ctx.strokeStyle = '#1a252f'
  ctx.lineWidth = 1
  ctx.strokeRect(e.x, e.y, e.width, e.height)
  
  // Eyes shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  ctx.fillRect(e.x + 4, e.y + 4, 3, 3)
  ctx.fillRect(e.x + e.width - 5, e.y + 4, 3, 3)
  
  // Eyes
  ctx.fillStyle = '#ecf0f1'
  ctx.fillRect(e.x + 3, e.y + 3, 3, 3)
  ctx.fillRect(e.x + e.width - 6, e.y + 3, 3, 3)
  
  // Eye pupils
  ctx.fillStyle = '#2c3e50'
  ctx.fillRect(e.x + 4, e.y + 4, 1, 1)
  ctx.fillRect(e.x + e.width - 5, e.y + 4, 1, 1)
}

function drawPlatform(ctx: CanvasRenderingContext2D, p: Platform) {
  // Platform shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  ctx.fillRect(p.x + 2, p.y + 2, p.width, p.height)
  
  // Platform gradient
  const platformGradient = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.height)
  platformGradient.addColorStop(0, '#a569bd')
  platformGradient.addColorStop(0.3, '#8e44ad')
  platformGradient.addColorStop(0.7, '#7d3c98')
  platformGradient.addColorStop(1, '#6c3483')
  ctx.fillStyle = platformGradient
  ctx.fillRect(p.x, p.y, p.width, p.height)
  
  // Platform highlight
  ctx.fillStyle = 'rgba(255,255,255,0.3)'
  ctx.fillRect(p.x, p.y, p.width, 6)
  
  // Platform border
  ctx.strokeStyle = '#6c3483'
  ctx.lineWidth = 2
  ctx.strokeRect(p.x, p.y, p.width, p.height)
  
  // Platform top accent
  ctx.fillStyle = '#bb8fce'
  ctx.fillRect(p.x, p.y, p.width, 3)
}

function drawBubble(ctx: CanvasRenderingContext2D, box: Box) {
  const padding = 8
  const maxWidth = 240
  ctx.font = '14px sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'

  const lines = wrapText(ctx, box.text, maxWidth)
  const lineHeight = 18
  const w = Math.min(maxWidth, Math.max(...lines.map((l) => ctx.measureText(l).width)) + padding * 2)
  const h = lines.length * lineHeight + padding * 2
  const x = box.x + box.width / 2 - w / 2
  const y = box.y - h - 10

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)'
  roundRect(ctx, x + 2, y + 2, w, h, 10)
  ctx.fill()

  // Bubble
  ctx.fillStyle = 'white'
  roundRect(ctx, x, y, w, h, 10)
  ctx.fill()
  ctx.strokeStyle = '#dfe6e9'
  ctx.stroke()

  // Tail
  ctx.beginPath()
  ctx.moveTo(box.x + box.width / 2 - 6, box.y - 10)
  ctx.lineTo(box.x + box.width / 2 + 6, box.y - 10)
  ctx.lineTo(box.x + box.width / 2, box.y - 2)
  ctx.closePath()
  ctx.fillStyle = 'white'
  ctx.fill()
  ctx.strokeStyle = '#dfe6e9'
  ctx.stroke()

  // Text
  ctx.fillStyle = '#2d3436'
  lines.forEach((line, i) => {
    ctx.fillText(line, x + padding, y + padding + i * lineHeight)
  })
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const test = current ? current + ' ' + word : word
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current)
      current = word
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}


