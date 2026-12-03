import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, RoundedBox } from '@react-three/drei'
import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { COLOR_HEX, type Face } from '../cube/facelets'
import { parseMove, stickerIndex, type V3 } from '../cube/geometry'

const CUBELETS: V3[] = []
for (let x = -1; x <= 1; x++)
  for (let y = -1; y <= 1; y++)
    for (let z = -1; z <= 1; z++) if (x || y || z) CUBELETS.push([x, y, z])

const NORMALS: { n: V3; rot: V3 }[] = [
  { n: [1, 0, 0], rot: [0, Math.PI / 2, 0] },
  { n: [-1, 0, 0], rot: [0, -Math.PI / 2, 0] },
  { n: [0, 1, 0], rot: [-Math.PI / 2, 0, 0] },
  { n: [0, -1, 0], rot: [Math.PI / 2, 0, 0] },
  { n: [0, 0, 1], rot: [0, 0, 0] },
  { n: [0, 0, -1], rot: [0, Math.PI, 0] },
]

function Cubelet({ pos, state }: { pos: V3; state: string }) {
  return (
    <group position={pos}>
      <RoundedBox args={[0.96, 0.96, 0.96]} radius={0.07} smoothness={3}>
        <meshStandardMaterial color="#141416" roughness={0.6} />
      </RoundedBox>
      {NORMALS.map(({ n, rot }) => {
        const exposed = pos[0] * n[0] + pos[1] * n[1] + pos[2] * n[2] === 1
        if (!exposed) return null
        const color = COLOR_HEX[state[stickerIndex(pos, n)] as Face]
        return (
          <mesh key={n.join()} position={[n[0] * 0.485, n[1] * 0.485, n[2] * 0.485]} rotation={rot}>
            <planeGeometry args={[0.84, 0.84]} />
            <meshStandardMaterial color={color} roughness={0.35} />
          </mesh>
        )
      })}
    </group>
  )
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

type Props = { state: string; move: string | null; onDone: () => void }

function Scene({ state, move, onDone, duration }: Props & { duration: number }) {
  const spin = useRef<Group>(null)
  const t = useRef(0)
  const finished = useRef(false)
  const m = useMemo(() => (move ? parseMove(move) : null), [move])

  // Reset trước khi trình duyệt vẽ, tránh giật 1 khung hình khi bắt đầu nước đi mới
  useLayoutEffect(() => {
    t.current = 0
    finished.current = false
    spin.current?.rotation.set(0, 0, 0)
  }, [move])

  useFrame((_, dt) => {
    if (!m || !spin.current || finished.current) return
    t.current = Math.min(1, t.current + (dt * 1000) / duration)
    spin.current.rotation.set(0, 0, 0)
    spin.current.rotation[m.axis] = m.angle * ease(t.current)
    if (t.current >= 1) {
      finished.current = true
      onDone()
    }
  })

  return (
    <>
      <group>
        {CUBELETS.filter((p) => !m?.inLayer(p)).map((p) => (
          <Cubelet key={p.join()} pos={p} state={state} />
        ))}
      </group>
      <group ref={spin}>
        {CUBELETS.filter((p) => m?.inLayer(p)).map((p) => (
          <Cubelet key={p.join()} pos={p} state={state} />
        ))}
      </group>
    </>
  )
}

export function Cube3D({ state, move, onDone, duration = 450 }: Props & { duration?: number }) {
  return (
    <Canvas camera={{ position: [4.6, 3.8, 5.4], fov: 34 }} dpr={[1, 2]}>
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 8, 6]} intensity={1.3} />
      <directionalLight position={[-6, -3, -4]} intensity={0.5} />
      <Scene state={state} move={move} onDone={onDone} duration={duration} />
      <OrbitControls enablePan={false} minDistance={5} maxDistance={12} />
    </Canvas>
  )
}
