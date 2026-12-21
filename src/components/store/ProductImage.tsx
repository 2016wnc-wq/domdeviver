import { useEffect, useRef, useState } from "react";
import { Heart, Shirt } from "lucide-react";
import { cn } from "@/lib/utils";

/** Mantém o espaço da foto e informa a falha sem inventar uma foto da peça. */
export function ProductImage({ src, alt, className, priority = false }: {
  src?: string | undefined;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const image = imageRef.current;
    // A falha pode ocorrer antes de o React ativar o onError da foto enviada pelo servidor.
    if (src && image?.complete && image.naturalWidth === 0) setFailedSrc(src);
  }, [src]);
  if (!src || failedSrc === src) {
    return (
      <div role="img" aria-label={`Foto indisponível: ${alt}`} className={cn("flex h-full w-full flex-col items-center justify-center gap-2 bg-rose-soft/40 p-2 text-wine", className)}>
        <span className="relative"><Shirt className="h-8 w-8" aria-hidden="true" /><Heart className="absolute -right-2 -top-1 h-3 w-3 fill-rose text-rose" aria-hidden="true" /></span>
        <span className="text-center text-[10px] font-semibold">Foto indisponível</span>
      </div>
    );
  }
  return <img ref={imageRef} src={src} alt={alt} width={800} height={1000} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} onError={() => setFailedSrc(src)} className={cn("h-full w-full object-cover object-top", className)} />;
}