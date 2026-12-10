import { Suspense, useEffect, useState, type RefObject } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { CubeModel, type CubeHandle } from './CubeModel'

interface CubeSceneProps {
  cubeRef: RefObject<CubeHandle | null>
  onCommit?: (token: string) => void
  onSolvedChange?: (solved: boolean) => void
}

export function CubeScene({ cubeRef, onCommit, onSolvedChange }: CubeSceneProps) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    const fallback = setTimeout(() => setReady(true), 150)
    return () => {
      cancelAnimationFrame(id)
      clearTimeout(fallback)
    }
  }, [])

  if (!ready) return null

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [4.6, 4.2, 6.8], fov: 36 }}
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#0f0f0f']} />

      <ambientLight intensity={0.35} />
      <directionalLight
        position={[6, 10, 5]}
        intensity={1.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[-6, 4, -4]} intensity={0.35} />

      <Suspense fallback={null}>
        <Environment resolution={256} frames={1}>
          <Lightformer intensity={2.2} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[9, 9, 1]} color="#ffffff" />
          <Lightformer intensity={1.2} position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[7, 2.5, 1]} color="#dbe4ff" />
          <Lightformer intensity={1.0} position={[5, 1, 0]} rotation-y={-Math.PI / 2} scale={[7, 2.5, 1]} color="#fff3bf" />
          <Lightformer intensity={0.7} position={[0, 2, 6]} scale={[8, 3, 1]} color="#e7f5ff" />
        </Environment>
      </Suspense>

      <CubeModel ref={cubeRef} onCommit={onCommit} onSolvedChange={onSolvedChange} />

      <ContactShadows position={[0, -2.5, 0]} opacity={0.65} scale={16} blur={2.6} far={5} color="#000000" />

      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={5.5}
        maxDistance={16}
        enableDamping
        dampingFactor={0.08}
      />
    </Canvas>
  )
}
