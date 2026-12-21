import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Menu, Search, UserRound } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CATEGORIES } from "@/lib/catalog";
import logo from "@/assets/logo-dom-de-viver-vinho.png.asset.json";
import { CartDrawer } from "./CartDrawer";

function SearchBox({ onDone }: { onDone?: () => void }) {
  const navigate = useNavigate();
  // No painel, a busca filtra os anúncios da própria página em vez de abrir a vitrine.
  const inAdmin = useLocation({ select: (l) => l.pathname === "/admin" });
  const adminQ = useLocation({ select: (l) => { const v = (l.search as Record<string, unknown>)["q"]; return typeof v === "string" ? v : ""; } });
  const [q, setQ] = useState("");
  useEffect(() => { setQ(inAdmin ? adminQ : ""); }, [inAdmin, adminQ]);
  const searchAdmin = (value: string) => void navigate({ to: "/admin", search: value.trim() ? { q: value } : {}, replace: true });
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (inAdmin) searchAdmin(q);
        else void navigate({ to: "/busca", search: { q: q.trim() } });
        onDone?.();
      }}
      className="flex w-full items-center gap-2 rounded-full border border-border bg-card px-4 py-2 focus-within:ring-2 focus-within:ring-ring"
    >
      <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); if (inAdmin) searchAdmin(e.target.value); }}
        placeholder={inAdmin ? "Buscar no painel..." : "Buscar peças..."}
        aria-label={inAdmin ? "Buscar no painel" : "Buscar"}
        className="min-w-0 flex-1 bg-transparent text-sm outline-hidden placeholder:text-muted-foreground"
      />
    </form>
  );
}

function useUserFirstName() {
  const [name, setName] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    const load = async (uid: string | undefined) => {
      if (!uid) { setIsAdmin(false); return setName(null); }
      void supabase.from("user_roles").select("role").eq("user_id", uid).eq("role", "admin").then(({ data: r }) => setIsAdmin(!!r?.length));
      const { data } = await supabase.from("profiles").select("nome").eq("id", uid).maybeSingle();
      setName(data?.nome?.trim().split(/\s+/)[0] || "Minha conta");
    };
    void supabase.auth.getSession().then(({ data }) => load(data.session?.user.id));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => { setTimeout(() => void load(session?.user.id), 0); });
    return () => data.subscription.unsubscribe();
  }, []);
  return { name, isAdmin };
}

export function Header() {
  const { name: userName, isAdmin } = useUserFirstName();
  const [open, setOpen] = useState(false);
  const isHome = useLocation({ select: (l) => l.pathname === "/" });
  return (
    <header className={`sticky top-0 z-40 border-b backdrop-blur-md ${isAdmin ? "border-neutral-300 bg-neutral-200/95" : "border-border/70 bg-background/85"}`}>
      <div className="mx-auto grid max-w-7xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2 lg:px-8">
        <div className="flex items-center gap-1">
          {!isHome && (
            <Link to="/" className="rounded-full p-2 text-wine hover:bg-rose-soft" aria-label="Voltar ao início">
              <ArrowLeft className="h-6 w-6" />
            </Link>
          )}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button className="rounded-full p-2 text-wine hover:bg-rose-soft lg:hidden" aria-label="Abrir menu">
                <Menu className="h-6 w-6" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="bg-background">
              <SheetTitle className="font-script text-3xl text-wine">Categorias</SheetTitle>
              <div className="mt-4"><SearchBox onDone={() => setOpen(false)} /></div>
              <nav className="mt-6 flex flex-col gap-1">
                {CATEGORIES.map((c) => (
                  <Link key={c.slug} to="/categoria/$slug" params={{ slug: c.slug }} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-display text-lg hover:bg-rose-soft">
                    {c.name}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
          <Link to="/" className="flex items-center gap-2" aria-label="Dom de Viver — início">
            <img src={logo.url} alt="" width={44} height={44} className="h-11 w-11 rounded-full object-cover ring-2 ring-rose-soft" />
            <span className="hidden font-script text-2xl font-bold leading-none text-wine sm:block">
              Dom de <span className="text-rose">Viver</span>
            </span>
          </Link>
        </div>
        <div className="hidden justify-center lg:flex">
          <nav className="flex items-center gap-6">
            {CATEGORIES.map((c) => (
              <Link key={c.slug} to="/categoria/$slug" params={{ slug: c.slug }} className="text-sm font-semibold tracking-wide text-foreground/80 transition-colors hover:text-wine" activeProps={{ className: "text-wine" }}>
                {c.name}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center justify-end gap-1">
          <div className="hidden w-56 md:block xl:w-64"><SearchBox /></div>
          <Link
            to="/busca"
            search={{ q: "" }}
            className="inline-flex items-center gap-1.5 rounded-full border border-wine/25 bg-card/80 px-3 py-1.5 text-xs font-semibold text-wine transition-all hover:-translate-y-0.5 hover:border-wine/45 hover:bg-rose-soft sm:px-4 sm:text-sm"
          >
            <Search className="h-3.5 w-3.5" />
            Ver tudo
          </Link>
          <Link to="/conta" className="flex flex-col items-center rounded-2xl px-2 py-1 text-wine hover:bg-rose-soft" aria-label={userName ? `Minha conta — ${userName}` : "Minha conta"}>
            <UserRound className="h-6 w-6" />
            {userName && <span className="max-w-20 truncate text-[11px] font-semibold leading-tight">{userName}</span>}
          </Link>
          <CartDrawer />
        </div>
      </div>
    </header>
  );
}
