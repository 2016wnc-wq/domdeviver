import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Definir nova senha — Reutilize com Amor" }, { name: "description", content: "Defina uma senha nova para entrar no bazar Reutilize com Amor." }, { property: "og:title", content: "Definir nova senha — Reutilize com Amor" }, { property: "og:description", content: "Defina uma senha nova para entrar no bazar Reutilize com Amor." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ResetPasswordPage,
});

const input = "mt-1 w-full rounded-xl border border-border bg-card px-4 py-2.5 font-normal outline-hidden focus:ring-2 focus:ring-ring";

function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [done, setDone] = useState(false);
  const [senha, setSenha] = useState("");
  const [confirma, setConfirma] = useState("");

  useEffect(() => {
    let alive = true;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && alive) setReady(true);
    });
    const hashHasRecovery = window.location.hash.includes("type=recovery");
    if (hashHasRecovery && alive) setReady(true);
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (!alive) return;
      if (session || hashHasRecovery) setReady(true);
      setChecking(false);
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (senha.length < 6) return void toast.error("A senha precisa ter pelo menos 6 caracteres.");
    if (senha !== confirma) return void toast.error("As senhas não conferem.");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return void toast.error("Abra o link que enviamos por e-mail para definir a senha nova.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setBusy(false);
    if (error) {
      const weak = error.message.toLowerCase().includes("weak") || "weak_password" in error;
      return void toast.error(weak ? "Essa senha é fácil de adivinhar. Escolha uma mais forte." : "Não foi possível salvar a senha nova. Tente de novo ou peça um novo link.");
    }
    setDone(true);
  };

  if (done) return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="font-display text-3xl">Senha atualizada</h1>
      <p className="mt-3 text-muted-foreground">Prontinho! Sua senha nova já vale. Agora é só entrar.</p>
      <Link to="/conta" className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
        Ir para minha conta
      </Link>
    </div>
  );

  if (checking) return (
    <div className="mx-auto max-w-md px-4 py-16 text-center text-muted-foreground">
      <p className="font-display text-2xl text-foreground">Um instante...</p>
      <p className="mt-3">Conferindo o link que você abriu.</p>
    </div>
  );

  if (!ready) return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="font-display text-3xl">Link inválido</h1>
      <p className="mt-3 text-muted-foreground">
        Esta página só funciona pelo link que enviamos por e-mail. Peça um novo e clique nele.
      </p>
      <Link to="/auth" className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
        Pedir um novo link
      </Link>
    </div>
  );

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-center font-display text-4xl">Definir nova senha</h1>
      <div className="mt-8 rounded-3xl bg-card p-6 shadow-soft">
        <form onSubmit={submit} className="space-y-3 text-sm font-semibold">
          <label className="block">Senha nova<input required type={show ? "text" : "password"} minLength={6} className={input} value={senha} onChange={(e) => setSenha(e.target.value)} /></label>
          <label className="block">Confirmar senha<input required type={show ? "text" : "password"} minLength={6} className={input} value={confirma} onChange={(e) => setConfirma(e.target.value)} /></label>
          <label className="flex items-center gap-2 font-normal"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Mostrar senha</label>
          <button disabled={busy} className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-60">
            {busy ? "Salvando..." : "Salvar senha nova"}
          </button>
        </form>
      </div>
      <p className="mt-6 text-center text-sm">
        <Link to="/auth" className="font-semibold text-wine underline">Voltar para entrar</Link>
      </p>
    </div>
  );
}
