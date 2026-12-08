import { lazy, Suspense, useEffect, useState } from "react";
import { RotateCw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { MEASURE_LABELS } from "@/lib/catalog";
import { BODY_LIMITS, compareFit, DEFAULT_BODY, hemLabel, type BodyMeasures, type BodyType, type FitStatus } from "@/lib/fit";
import { cn } from "@/lib/utils";
import type { GarmentSpec } from "./Mannequin3D";

const Mannequin3D = lazy(() => import("./Mannequin3D"));
const STORAGE_KEY = "rca-medidas";

const STATUS: Record<FitStatus, { label: string; cls: string }> = {
  apertado: { label: "Ficaria apertada", cls: "bg-wine text-primary-foreground" },
  justo: { label: "Ajustada ao corpo", cls: "bg-gold/30 text-foreground" },
  confortavel: { label: "Caimento confortável", cls: "bg-sage/30 text-foreground" },
  folgado: { label: "Bem folgada", cls: "bg-sky-soft text-secondary-foreground" },
};

const FIELDS: Array<keyof BodyMeasures> = ["busto", "cintura", "quadril", "altura"];
const FIELD_LABEL: Record<keyof BodyMeasures, string> = { busto: "Busto / Tórax", cintura: "Cintura", quadril: "Quadril", altura: "Altura" };

export function FittingRoom({ garment, defaultType, title }: { garment: GarmentSpec; defaultType: BodyType; title: string }) {
  const [type, setType] = useState<BodyType>(defaultType);
  const [body, setBody] = useState<BodyMeasures>(DEFAULT_BODY[defaultType]);
  const [autoRotate, setAutoRotate] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as { type: BodyType; body: BodyMeasures };
      setType(data.type);
      setBody(data.body);
      setSaved(true);
    } catch {
      /* ignore */
    }
  }, []);

  const fits = compareFit(garment.measures, body);
  const comp = garment.measures["comprimento"];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-cream shadow-soft sm:aspect-[4/5]">
        <Suspense fallback={<div className="flex h-full items-center justify-center text-muted-foreground">Preparando o manequim…</div>}>
          <Mannequin3D body={body} type={type} garment={garment} autoRotate={autoRotate} />
        </Suspense>
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="rounded-full bg-card/90 px-3 py-1 text-xs text-muted-foreground">Arraste para girar 360°</span>
          <Button size="sm" variant="secondary" className="rounded-full" onClick={() => setAutoRotate((v) => !v)}>
            <RotateCw className="h-4 w-4" />{autoRotate ? "Pausar giro" : "Girar"}
          </Button>
        </div>
      </div>

      <div className="space-y-5">
        <div>
          <p className="font-script text-3xl font-bold text-wine">Suas medidas</p>
          <p className="text-sm text-muted-foreground">O manequim se ajusta ao seu corpo e veste “{title}” nas medidas reais da peça.</p>
        </div>
        <div className="inline-flex rounded-full bg-muted p-1">
          {(["feminino", "masculino"] as const).map((t) => (
            <button
              key={t}
              onClick={() => { setType(t); if (!saved) setBody(DEFAULT_BODY[t]); }}
              className={cn("rounded-full px-4 py-1.5 text-sm font-semibold capitalize transition-colors", type === t ? "bg-card text-wine shadow-soft" : "text-muted-foreground")}
            >
              Manequim {t}
            </button>
          ))}
        </div>
        <div className="space-y-4">
          {FIELDS.map((k) => {
            const [min, max] = BODY_LIMITS[k];
            return (
              <div key={k} className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-3">
                <div className="min-w-0">
                  <label htmlFor={`m-${k}`} className="text-sm font-semibold">{FIELD_LABEL[k]}</label>
                  <Slider className="mt-2" min={min} max={max} step={1} value={[body[k]]} onValueChange={([v]) => v !== undefined && setBody((b) => ({ ...b, [k]: v }))} aria-label={FIELD_LABEL[k]} />
                </div>
                <div className="flex items-center gap-1 rounded-xl border border-input bg-card px-2 py-1.5">
                  <input
                    id={`m-${k}`} type="number" inputMode="numeric" min={min} max={max} value={body[k]}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isNaN(v)) setBody((b) => ({ ...b, [k]: Math.min(max, Math.max(min, v)) }));
                    }}
                    className="w-full min-w-0 bg-transparent text-right text-sm font-semibold outline-hidden"
                  />
                  <span className="text-xs text-muted-foreground">cm</span>
                </div>
              </div>
            );
          })}
        </div>
        <Button
          variant="outline" className="rounded-full"
          onClick={() => { localStorage.setItem(STORAGE_KEY, JSON.stringify({ type, body })); setSaved(true); }}
        >
          <Save className="h-4 w-4" />{saved ? "Atualizar minhas medidas" : "Salvar minhas medidas"}
        </Button>

        <div className="space-y-2 rounded-3xl bg-card p-4 shadow-soft">
          <p className="font-display text-lg">Peça × seu corpo</p>
          {fits.map((f) => {
            const s = STATUS[f.status];
            return (
              <div key={f.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border/60 py-2 text-sm last:border-0">
                <div className="min-w-0">
                  <p className="font-semibold">{MEASURE_LABELS[f.key]}</p>
                  <p className="text-muted-foreground">Peça {f.garment} cm · Você {f.body} cm · {f.diff > 0 ? `+${f.diff}` : f.diff} cm</p>
                </div>
                <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold", s.cls)}>{s.label}</span>
              </div>
            );
          })}
          {comp !== undefined && (
            <p className="pt-1 text-sm"><span className="font-semibold">Comprimento:</span> a barra termina {hemLabel(garment.peca, comp, body.altura)}.</p>
          )}
          {fits.some((f) => f.status === "apertado") && (
            <p className="rounded-xl bg-rose-soft p-2 text-xs text-accent-foreground">As áreas em tom vinho no manequim mostram onde a peça ficaria justa demais.</p>
          )}
          <p className="text-xs text-muted-foreground">Simulação aproximada com base nas medidas reais da peça (circunferência).</p>
        </div>
      </div>
    </div>
  );
}
