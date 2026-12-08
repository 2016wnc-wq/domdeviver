import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/conta")({
  head: () => ({ meta: [{ title: "Minha conta — Reutilize com Amor" }, { name: "robots", content: "noindex" }] }),
  component: ContaPage,
});

const input = "w-full rounded-xl border border-border bg-card px-4 py-2.5 outline-hidden focus:ring-2 focus:ring-ring";

function ContaPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [form, setForm] = useState({ nome: "", telefone: "", cpf: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      setEmail(data.user.email ?? "");
      setUserId(data.user.id);
      const { data: p } = await supabase.from("profiles").select("nome, telefone, cpf").eq("id", data.user.id).maybeSingle();
      if (p) setForm({ nome: p.nome, telefone: p.telefone, cpf: p.cpf });
    })();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("profiles").upsert({ id: userId, ...form, updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) toast.error("Não foi possível salvar agora.");
    else toast.success("Dados salvos com carinho!");
  };

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="font-display text-4xl">Minha conta</h1>
      <p className="mt-1 text-muted-foreground">{email}</p>
      <form onSubmit={save} className="mt-8 space-y-4 rounded-3xl bg-card p-6 shadow-soft">
        <label className="block text-sm font-semibold">Nome completo<input className={input} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Telefone<input className={input} value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} /></label>
        <label className="block text-sm font-semibold">CPF<input className={input} value={form.cpf} onChange={(e) => setForm({ ...form, cpf: e.target.value })} /></label>
        <button disabled={saving} className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-60">{saving ? "Salvando..." : "Salvar dados"}</button>
      </form>
      <button onClick={signOut} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-wine"><LogOut className="h-4 w-4" /> Sair da conta</button>
    </div>
  );
}
