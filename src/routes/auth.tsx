import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { z } from "zod";

const authSearchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  validateSearch: (search) => authSearchSchema.parse(search),
  head: () => ({ meta: [{ title: "Entrar ou criar conta — Amauri & Ayrton Photo Studio" }, { name: "robots", content: "noindex" }] }),
});

function AuthPage() {
  const navigate = useNavigate();
  const { redirect } = useSearch({ from: "/auth" });
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function go() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      if (redirect && redirect.startsWith("/")) { navigate({ to: redirect }); return; }
      const { data: roleRow } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.session.user.id)
        .eq("role", "admin")
        .maybeSingle();
      navigate({ to: roleRow ? "/admin" : "/" });
    }
    go();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") go();
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate, redirect]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (error) throw error;
        setMsg("Conta criada. Se sua caixa pedir confirmação, verifique seu e-mail antes de entrar.");
        setMode("signin");
      }
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function signInGoogle() {
    setMsg(null);
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) setMsg(result.error.message ?? "Erro ao entrar com Google.");
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-ink text-cream px-4 py-16">
      <div className="w-full max-w-md border border-cream/15 p-8 md:p-10 bg-ink">
        <p className="text-[11px] tracking-[0.28em] uppercase text-gold mb-3">Amauri &amp; Ayrton</p>
        <h1 className="font-serif text-3xl mb-2">{mode === "signin" ? "Entrar" : "Criar conta"}</h1>
        <p className="text-cream/60 text-sm mb-8">
          Cadastre-se gratuitamente para acessar conteúdos exclusivos, como a galeria de ensaios sensuais.
        </p>

        <button
          type="button"
          onClick={signInGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 border border-cream/25 py-3 text-xs tracking-[0.22em] uppercase hover:bg-cream hover:text-ink transition disabled:opacity-50 mb-6"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.5-1.7 4.4-5.35 4.4-3.22 0-5.85-2.66-5.85-5.94s2.63-5.94 5.85-5.94c1.83 0 3.06.78 3.76 1.45l2.57-2.48C16.68 3.9 14.53 3 12 3 6.98 3 2.9 7.05 2.9 12s4.08 9 9.1 9c5.26 0 8.73-3.7 8.73-8.9 0-.6-.06-1.05-.15-1.5z"/></svg>
          Continuar com Google
        </button>

        <div className="flex items-center gap-3 mb-6">
          <span className="h-px bg-cream/15 flex-1" />
          <span className="text-[10px] tracking-[0.3em] uppercase text-cream/40">ou</span>
          <span className="h-px bg-cream/15 flex-1" />
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-[11px] tracking-[0.22em] uppercase text-cream/60 mb-2">E-mail</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-transparent border border-cream/25 px-3 py-3 text-cream focus:border-gold outline-none" />
          </div>
          <div>
            <label className="block text-[11px] tracking-[0.22em] uppercase text-cream/60 mb-2">Senha</label>
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-transparent border border-cream/25 px-3 py-3 text-cream focus:border-gold outline-none" />
          </div>
          {msg && <p className="text-sm text-gold">{msg}</p>}
          <button type="submit" disabled={loading}
            className="w-full bg-gold text-ink py-3 text-xs tracking-[0.25em] uppercase font-semibold hover:opacity-90 disabled:opacity-50">
            {loading ? "Aguarde..." : mode === "signin" ? "Entrar" : "Criar conta"}
          </button>
        </form>
        <button onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="mt-6 text-xs text-cream/60 hover:text-gold w-full text-center">
          {mode === "signin" ? "Primeira vez? Criar conta" : "Já tenho conta — Entrar"}
        </button>
      </div>
    </div>
  );
}
