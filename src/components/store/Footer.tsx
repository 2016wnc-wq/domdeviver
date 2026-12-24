import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { CATEGORIES } from "@/lib/catalog";
import { ClothesPattern } from "./ClothesPattern";

export function Footer() {
  return (
    <footer className="mt-24 bg-wine text-primary-foreground">
      <ClothesPattern className="py-4 opacity-25 [&_svg]:text-primary-foreground" reverse />
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 sm:grid-cols-3 lg:px-8">
        <div>
          <p className="font-script text-4xl font-bold">Dom de Viver</p>
          <p className="mt-3 max-w-xs text-sm text-primary-foreground/80">
            Brechó virtual de peças selecionadas com carinho. Cada roupa ganha uma nova história.
          </p>
        </div>
        <div>
          <p className="font-display text-lg">Categorias</p>
          <ul className="mt-3 space-y-2 text-sm text-primary-foreground/80">
            {CATEGORIES.map((c) => (
              <li key={c.slug}><Link to="/categoria/$slug" params={{ slug: c.slug }} className="hover:text-primary-foreground">{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-display text-lg">Como funciona</p>
          <ul className="mt-3 space-y-2 text-sm text-primary-foreground/80">
            <li>Pagamento por Pix</li>
            <li>Medidas reais em todas as peças</li>
            <li>Retirada em local combinado</li>
            <li>Loja 100% virtual</li>
          </ul>
        </div>
      </div>
      <p className="mx-auto max-w-3xl px-6 pb-6 text-center text-xs text-primary-foreground/70">Para acompanhamento da loja, registramos a data e o tempo estimado das visitas. Ao entrar na conta, o acesso é associado ao seu nome, e-mail e telefone cadastrados. Este histórico é visível somente para administradores.</p>
      <p className="flex items-center justify-center gap-1 border-t border-primary-foreground/15 py-5 text-xs text-primary-foreground/70">
        Feito com <Heart className="h-3 w-3 fill-current" /> · © {new Date().getFullYear()} Dom de Viver
      </p>
    </footer>
  );
}
