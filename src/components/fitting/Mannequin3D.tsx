import { useMemo } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { LANDMARKS as L, WAIST_START, type BodyMeasures, type BodyType } from "@/lib/fit";

// 3D material colours (three.js needs literal colours; palette mirrors the brand tokens).
const C = {
  skin: "#efe4d6",
  baseFem: "#f6cfd8",
  baseMasTop: "#f7f4ef",
  baseMasShort: "#b9cdea",
  tight: "#9b2441",
};

const GARMENT_COLORS: Record<string, string> = {
  vestido: "#d98a9c",
  blusa: "#f1e6d2",
  saia: "#7d9cc4",
  camisa: "#a9c3e6",
  camiseta: "#8a2338",
  bermuda: "#cdb48e",
  moletom: "#2f3f66",
};

const TAU = Math.PI * 2;
const r = (circ: number) => circ / TAU / 100; // circumference (cm) → radius (m)

type Ring = [y: number, radius: number];

function torsoRings(b: BodyMeasures, type: BodyType): Ring[] {
  const H = b.altura / 100;
  const fem = type === "feminino";
  return [
    [L.crotch * H, r(b.quadril) * 0.78],
    [(L.crotch + 0.025) * H, r(b.quadril) * 0.97],
    [L.hip * H, r(b.quadril)],
    [(L.hip + 0.05) * H, r((b.quadril + b.cintura) / 2)],
    [L.waist * H, r(b.cintura)],
    [(L.waist + 0.05) * H, r((b.cintura + b.busto) / 2) * (fem ? 0.96 : 1)],
    [L.bust * H, r(b.busto)],
    [(L.bust + 0.04) * H, r(b.busto) * 0.96],
    [L.shoulder * H, r(b.busto) * (fem ? 0.78 : 0.86)],
    [(L.shoulder + 0.02) * H, r(b.busto) * 0.42],
    [(L.shoulder + 0.03) * H, 0.055],
  ];
}

function lathe(rings: Ring[], scale = 1) {
  const pts = rings.map(([y, rad]) => new THREE.Vector2(Math.max(0.005, rad * scale), y));
  const g = new THREE.LatheGeometry(pts, 48);
  g.computeVertexNormals();
  return g;
}

/** Clip a ring profile to [yMin, yMax], interpolating the edges. */
function clip(rings: Ring[], yMin: number, yMax: number): Ring[] {
  const at = (y: number) => {
    for (let i = 0; i < rings.length - 1; i++) {
      const a = rings[i]!, b = rings[i + 1]!;
      if (y >= a[0] && y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0] || 1)) * (b[1] - a[1]);
    }
    return rings[y < rings[0]![0] ? 0 : rings.length - 1]![1];
  };
  const inner = rings.filter(([y]) => y > yMin && y < yMax);
  return [[yMin, at(yMin)], ...inner, [yMax, at(yMax)]];
}

/** Body seen from the front is wider than deep. */
const TORSO_SCALE: [number, number, number] = [1.18, 1, 0.8];

function Mat({ color, rough = 0.8 }: { color: string; rough?: number }) {
  return <meshStandardMaterial color={color} roughness={rough} metalness={0} side={THREE.DoubleSide} />;
}

function Leg({ b, side, color, from, to, scale = 1 }: { b: BodyMeasures; side: 1 | -1; color: string; from?: number; to?: number; scale?: number }) {
  const H = b.altura / 100;
  const thigh = r(b.quadril * 0.6);
  const rings: Ring[] = [
    [L.ankle * H, 0.035],
    [L.midCalf * H, Math.max(0.045, thigh * 0.62)],
    [L.knee * H, Math.max(0.045, thigh * 0.6)],
    [L.midThigh * H, thigh * 0.85],
    [(L.crotch + 0.02) * H, thigh],
  ];
  const geo = useMemo(() => lathe(from !== undefined && to !== undefined ? clip(rings, from, to) : rings, scale), [b.altura, b.quadril, from, to, scale]); // eslint-disable-line react-hooks/exhaustive-deps
  const x = side * r(b.quadril) * 0.5;
  return (
    <mesh geometry={geo} position={[x, 0, 0]} scale={[1, 1, 0.95]}>
      <Mat color={color} />
    </mesh>
  );
}

function Arm({ b, side, color, sleeve, type }: { b: BodyMeasures; side: 1 | -1; color: string; sleeve?: number; type: BodyType }) {
  const H = b.altura / 100;
  const len = 0.34 * H;
  const radius = r(b.busto) * (type === "feminino" ? 0.2 : 0.24);
  const x = side * (r(b.busto) * TORSO_SCALE[0] * 0.98 + radius * 0.6);
  const top = L.shoulder * H - 0.02;
  const sleeveLen = sleeve !== undefined ? Math.min(len, sleeve / 100) : 0;
  return (
    <group position={[x, top, 0]} rotation={[0, 0, side * 0.12]}>
      <mesh position={[0, -len / 2, 0]}>
        <capsuleGeometry args={[radius, len - radius * 2, 8, 20]} />
        <Mat color={C.skin} />
      </mesh>
      {sleeveLen > 0 && (
        <mesh position={[0, -sleeveLen / 2 + radius * 0.4, 0]}>
          <cylinderGeometry args={[radius * 1.25, radius * 1.15, sleeveLen, 24, 1, true]} />
          <Mat color={color} />
        </mesh>
      )}
    </group>
  );
}

export interface GarmentSpec {
  peca: string;
  measures: Record<string, number>;
}

function Garment({ b, type, g }: { b: BodyMeasures; type: BodyType; g: GarmentSpec }) {
  const H = b.altura / 100;
  const color = GARMENT_COLORS[g.peca] ?? "#d7a3ae";
  const fromWaist = WAIST_START.has(g.peca);
  const top = (fromWaist ? L.waist + 0.005 : L.shoulder + 0.012) * H;
  const comp = (g.measures["comprimento"] ?? (fromWaist ? 50 : 65)) / 100;
  const hem = Math.max(0.05, top - comp);
  const isLegwear = g.peca === "bermuda" || g.peca === "calca" || g.peca === "short";

  // Garment radius follows the garment's own circumference; never smaller than the body (it would clip).
  const body = torsoRings(b, type);
  const tight: string[] = [];
  const garmentAt = (key: "busto" | "cintura" | "quadril", bodyR: number) => {
    const gc = g.measures[key];
    if (gc === undefined) return bodyR * 1.04;
    const gr = r(gc);
    if (gr < bodyR) tight.push(key);
    return Math.max(bodyR * 1.02, gr);
  };
  const ys = { quadril: L.hip * H, cintura: L.waist * H, busto: L.bust * H };
  const shaped: Ring[] = body.map(([y, rad]) => {
    if (Math.abs(y - ys.busto) < 0.001) return [y, garmentAt("busto", rad)];
    if (Math.abs(y - ys.cintura) < 0.001) return [y, garmentAt("cintura", rad)];
    if (Math.abs(y - ys.quadril) < 0.001) return [y, garmentAt("quadril", rad)];
    return [y, rad * 1.035];
  });
  // Below the hips a dress or skirt drapes outward instead of following the legs.
  const hipR = shaped.find(([y]) => Math.abs(y - ys.quadril) < 0.001)?.[1] ?? r(b.quadril);
  const torso = shaped.filter(([y]) => y >= L.hip * H || isLegwear);
  const drape: Ring[] = !isLegwear && hem < L.hip * H
    ? [[hem, hipR * (1.05 + (L.hip * H - hem) * 0.35)], [L.crotch * H, hipR * 1.02]]
    : [];
  const profile = [...drape, ...torso].sort((a, c) => a[0] - c[0]);
  const geo = useMemo(
    () => lathe(clip(profile, Math.max(hem, isLegwear ? L.crotch * H : 0), top)),
    [JSON.stringify(profile), hem, top, isLegwear], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const tense = tight.length > 0;
  const sleeve = g.measures["manga"];
  return (
    <group>
      <mesh geometry={geo} scale={TORSO_SCALE}>
        <meshStandardMaterial color={color} roughness={0.85} side={THREE.DoubleSide} emissive={tense ? C.tight : "#000000"} emissiveIntensity={tense ? 0.22 : 0} />
      </mesh>
      {isLegwear && hem < L.crotch * H && (
        <>
          <Leg b={b} side={1} color={color} from={hem} to={(L.crotch + 0.02) * H} scale={1.12} />
          <Leg b={b} side={-1} color={color} from={hem} to={(L.crotch + 0.02) * H} scale={1.12} />
        </>
      )}
      {sleeve !== undefined && !fromWaist && (
        <>
          <Arm b={b} side={1} color={color} sleeve={sleeve} type={type} />
          <Arm b={b} side={-1} color={color} sleeve={sleeve} type={type} />
        </>
      )}
    </group>
  );
}

function Body({ b, type }: { b: BodyMeasures; type: BodyType }) {
  const H = b.altura / 100;
  const rings = torsoRings(b, type);
  const key = `${b.busto}-${b.cintura}-${b.quadril}-${b.altura}-${type}`;
  const torso = useMemo(() => lathe(rings), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  // Base outfit is always on: never shown undressed.
  const baseTop = useMemo(
    () => lathe(clip(rings, (type === "feminino" ? L.bust - 0.045 : L.waist - 0.01) * H, (type === "feminino" ? L.bust + 0.035 : L.shoulder + 0.005) * H), 1.012),
    [key], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const baseShort = useMemo(() => lathe(clip(rings, L.crotch * H, (L.hip + 0.04) * H), 1.012), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const shortColor = type === "feminino" ? C.baseFem : C.baseMasShort;
  const topColor = type === "feminino" ? C.baseFem : C.baseMasTop;
  return (
    <group>
      <mesh geometry={torso} scale={TORSO_SCALE}><Mat color={C.skin} rough={0.55} /></mesh>
      <mesh geometry={baseTop} scale={TORSO_SCALE}><Mat color={topColor} /></mesh>
      <mesh geometry={baseShort} scale={TORSO_SCALE}><Mat color={shortColor} /></mesh>
      <Leg b={b} side={1} color={C.skin} />
      <Leg b={b} side={-1} color={C.skin} />
      <Leg b={b} side={1} color={shortColor} from={(L.crotch - 0.04) * H} to={(L.crotch + 0.02) * H} scale={1.04} />
      <Leg b={b} side={-1} color={shortColor} from={(L.crotch - 0.04) * H} to={(L.crotch + 0.02) * H} scale={1.04} />
      <Arm b={b} side={1} color={C.skin} type={type} />
      <Arm b={b} side={-1} color={C.skin} type={type} />
      <mesh position={[0, (L.shoulder + 0.05) * H, 0]}>
        <cylinderGeometry args={[0.05, 0.055, 0.08, 24]} />
        <Mat color={C.skin} rough={0.55} />
      </mesh>
      {/* Stylised, faceless head: elegant, not a real person. */}
      <mesh position={[0, (L.shoulder + 0.11) * H, 0]} scale={[0.85, 1.08, 0.92]}>
        <sphereGeometry args={[0.1, 40, 40]} />
        <Mat color={C.skin} rough={0.5} />
      </mesh>
    </group>
  );
}

export default function Mannequin3D({ body, type, garment, autoRotate }: { body: BodyMeasures; type: BodyType; garment: GarmentSpec | null; autoRotate: boolean }) {
  const H = body.altura / 100;
  return (
    <Canvas camera={{ position: [0, H * 0.6, 2.9], fov: 38 }} dpr={[1, 2]} shadows>
      <color attach="background" args={["#f7efe4"]} />
      <hemisphereLight args={["#fff8f0", "#e8c9c9", 0.9]} />
      <directionalLight position={[2, 4, 3]} intensity={1.3} castShadow />
      <directionalLight position={[-3, 2, -2]} intensity={0.45} color="#c9d8f0" />
      <group position={[0, -H * 0.5 + 0.05, 0]}>
        <Body b={body} type={type} />
        {garment && <Garment b={body} type={type} g={garment} />}
        <ContactShadows position={[0, 0.001, 0]} opacity={0.35} scale={2.5} blur={2.4} far={2} />
      </group>
      <OrbitControls enablePan={false} minDistance={1.6} maxDistance={4.5} autoRotate={autoRotate} autoRotateSpeed={1.2} target={[0, 0.05, 0]} />
    </Canvas>
  );
}
