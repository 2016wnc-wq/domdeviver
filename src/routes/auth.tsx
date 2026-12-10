import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Eye, EyeOff } from "lucide-react";
import { isValidCpf, isValidPhone, normalizeEmail, normalizePhone, isDuplicateEmailSignup } from "@/lib/validation";
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Entrar — Reutilize com Amor" }, { name: "description", content: "Entre ou crie sua conta no bazar Reutilize com Amor." }, { property: "og:title", content: "Entrar — Reutilize com Amor" }, { property: "og:description", content: "Entre ou crie sua conta no bazar Reutilize com Amor." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AuthPage,
});

const input = "mt-1 w-full rounded-xl border border-border bg-card px-4 py-2.5 font-normal outline-hidden focus:ring-2 focus:ring-ring";

function GoogleLogo() {
  return (
    <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
  );
}

function Req({ error }: { error: boolean }) {
  return error ? <span className="ml-1 text-red-600" aria-label="campo com erro">*</span> : null;
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"entrar" | "cadastro" | "recuperar">("entrar");
  const [f, setF] = useState({ nome: "", telefone: "", cpf: "", email: "", senha: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [recuperarSent, setRecuperarSent] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [errs, setErrs] = useState({ telefone: false, cpf: false });
  const [popup, setPopup] = useState(false);
  const up = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "cadastro") {
      const next = { telefone: !isValidPhone(f.telefone), cpf: !isValidCpf(f.cpf) };
      setErrs(next);
      if (next.telefone || next.cpf) return void setPopup(true);
    }
    setBusy(true);
    if (mode === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.senha });
      setBusy(false);
      if (error) return void toast.error("E-mail ou senha incorretos.");
      const next = sessionStorage.getItem("rca-after-login");
      sessionStorage.removeItem("rca-after-login");
      void navigate({ href: next && next.startsWith("/") ? next : "/conta" });
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: normalizeEmail(f.email), password: f.senha,
        options: { emailRedirectTo: window.location.origin, data: { nome: f.nome, telefone: normalizePhone(f.telefone), cpf: f.cpf } },
      });
      setBusy(false);
      if (error || isDuplicateEmailSignup(data.user)) return void toast.error("Não foi possível criar a conta. E-mail e telefone devem ser únicos. Confira os dados ou use Esqueci minha senha se já tiver cadastro.");
      setSent(true);
    }
  };

  const recuperar = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(f.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) return void toast.error("Não foi possível enviar o link. Tente novamente.");
    setRecuperarSent(true);
  };

  const google = async () => {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) return void toast.error("Não foi possível entrar com o Google.");
    if (r.redirected) return;
    void navigate({ to: "/conta" });
  };

  if (sent) return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="font-display text-3xl">Quase lá!</h1>
      <p className="mt-3 text-muted-foreground">Enviamos um link para <b>{f.email}</b>. Clique nele para confirmar sua conta.</p>
    </div>
  );

  if (recuperarSent) return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="font-display text-3xl">Link enviado</h1>
      <p className="mt-3 text-muted-foreground">
        Se <b>{f.email}</b> tiver cadastro no bazar, você recebe um link para criar uma senha nova. Confira também a caixa de spam.
      </p>
      <button onClick={() => { setRecuperarSent(false); setMode("entrar"); }} className="mt-6 font-semibold text-wine underline">
        Voltar para entrar
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <AlertDialog open={popup} onOpenChange={setPopup}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Atenção</AlertDialogTitle>
            <AlertDialogDescription>Favor corrigir os campos indicados</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter><AlertDialogAction>Ok</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <h1 className="text-center font-display text-4xl">
        {mode === "entrar" ? "Entrar" : mode === "cadastro" ? "Criar conta" : "Recuperar senha"}
      </h1>
      <div className="mt-8 space-y-4 rounded-3xl bg-card p-6 shadow-soft">
        {mode !== "recuperar" && (<>
          <button type="button" onClick={google} className="flex w-full items-center justify-center gap-[10px] rounded-full border border-[#747775] bg-white px-3 py-2.5 text-sm font-medium text-[#1F1F1F]">
            <GoogleLogo /> Continuar com o Google
          </button>
          <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />ou<span className="h-px flex-1 bg-border" /></div>
        </>)}
        {mode === "recuperar" && (
          <p className="text-sm text-muted-foreground">
            Informe seu e-mail. Enviamos um link para você definir uma senha nova.
          </p>
        )}
        {mode === "recuperar" ? (
          <form onSubmit={recuperar} className="space-y-3 text-sm font-semibold">
            <label className="block">E-mail<input required type="email" className={input} value={f.email} onChange={up("email")} /></label>
            <button disabled={busy} className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-60">
              {busy ? "Aguarde..." : "Enviar link de recuperação"}
            </button>
          </form>
        ) : (
          <form onSubmit={submit} className="space-y-3 text-sm font-semibold">
            {mode === "cadastro" && (<>
              <label className="block">Nome completo<input required className={input} value={f.nome} onChange={up("nome")} /></label>
              <label className="block">Telefone (DDD + número)<Req error={errs.telefone} /><input required type="tel" placeholder="(21) 99999-9999" aria-invalid={errs.telefone} className={`${input} ${errs.telefone ? "border-red-600" : ""}`} value={f.telefone} onChange={up("telefone")} /></label>
              <label className="block">CPF<Req error={errs.cpf} /><input required inputMode="numeric" aria-invalid={errs.cpf} className={`${input} ${errs.cpf ? "border-red-600" : ""}`} value={f.cpf} onChange={up("cpf")} /></label>
            </>)}
            <label className="block">E-mail<input required type="email" className={input} value={f.email} onChange={up("email")} /></label>
            <label className="block">Senha
              <span className="relative block">
                <input required type={showPass ? "text" : "password"} minLength={6} className={`${input} pr-12`} value={f.senha} onChange={up("senha")} />
                <button type="button" onClick={() => setShowPass((v) => !v)} aria-label={showPass ? "Esconder senha" : "Mostrar senha"} className="absolute right-3 top-1/2 mt-0.5 -translate-y-1/2 p-1 text-muted-foreground">
                  {showPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </span>
            </label>
            <button disabled={busy} className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-60">
              {busy ? "Aguarde..." : mode === "entrar" ? "Entrar" : "Criar conta"}
            </button>
            {mode === "entrar" && (
              <button type="button" onClick={() => setMode("recuperar")} className="w-full text-center text-sm font-semibold text-wine underline">
                Esqueci minha senha
              </button>
            )}
          </form>
        )}
      </div>
      <p className="mt-6 text-center text-sm">
        {mode === "entrar" ? "Ainda não tem conta? " : mode === "cadastro" ? "Já tem conta? " : "Lembrou a senha? "}
        <button onClick={() => setMode(mode === "entrar" ? "cadastro" : mode === "cadastro" ? "entrar" : "entrar")} className="font-semibold text-wine underline">
          {mode === "entrar" ? "Criar conta" : "Entrar"}
        </button>
      </p>
    </div>
  );
}
