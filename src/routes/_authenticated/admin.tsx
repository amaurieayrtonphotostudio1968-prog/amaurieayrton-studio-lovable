import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LogOut, Image as ImageIcon, LayoutDashboard, FileText, MessageSquareQuote, FolderOpen, LayoutGrid, Mail, Quote, Tags } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminLayout,
  head: () => ({ meta: [{ title: "Painel — Amauri & Ayrton" }, { name: "robots", content: "noindex" }] }),
});

function AdminLayout() {
  const navigate = useNavigate();
  const { location } = useRouterState();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [email, setEmail] = useState<string>("");

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate({ to: "/auth" }); return; }
      setEmail(user.email ?? "");
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
      setIsAdmin(!!data);
    })();
  }, [navigate]);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (isAdmin === null) {
    return <div className="min-h-screen bg-ink text-cream flex items-center justify-center">Carregando...</div>;
  }
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-ink text-cream flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <h1 className="font-serif text-3xl mb-4">Acesso negado</h1>
          <p className="text-cream/70 mb-6">Sua conta ({email}) não possui permissão de administrador.</p>
          <button onClick={signOut} className="border border-cream/30 px-6 py-3 text-xs tracking-[0.25em] uppercase hover:bg-cream hover:text-ink transition">Sair</button>
        </div>
      </div>
    );
  }

  const nav = [
    { to: "/admin", label: "Painel", icon: LayoutDashboard },
    { to: "/admin/fotos", label: "Fotos", icon: ImageIcon },
    { to: "/admin/categorias", label: "Categorias da Galeria", icon: Tags },
    { to: "/admin/curadoria", label: "Curadoria", icon: LayoutGrid },
    { to: "/admin/projetos", label: "Projetos", icon: FolderOpen },
    { to: "/admin/guias", label: "Guias", icon: FileText },
    { to: "/admin/depoimentos", label: "Depoimentos", icon: MessageSquareQuote },
    { to: "/admin/convites", label: "Convites", icon: Mail },
    { to: "/admin/frases", label: "Frases de convite", icon: Quote },
  ];


  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 flex flex-col md:flex-row">
      <aside className="md:w-64 md:min-h-screen bg-ink text-cream flex md:flex-col justify-between p-6">
        <div>
          <div className="mb-8">
            <p className="font-serif text-xl">Amauri & Ayrton</p>
            <p className="text-[11px] tracking-[0.2em] uppercase text-cream/50 mt-1">Painel</p>
          </div>
          <nav className="flex md:flex-col gap-1">
            {nav.map((n) => {
              const active = location.pathname === n.to || (n.to !== "/admin" && location.pathname.startsWith(n.to));
              const Icon = n.icon;
              return (
                <Link key={n.to} to={n.to}
                  className={`flex items-center gap-3 px-3 py-2.5 text-sm transition ${active ? "bg-gold text-ink" : "text-cream/80 hover:bg-cream/10"}`}>
                  <Icon size={16} /> {n.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="hidden md:block">
          <p className="text-[11px] text-cream/40 mb-2 truncate">{email}</p>
          <button onClick={signOut} className="flex items-center gap-2 text-xs text-cream/70 hover:text-gold">
            <LogOut size={14} /> Sair
          </button>
          <Link to="/" className="block mt-4 text-xs text-cream/50 hover:text-cream">← Ver site público</Link>
        </div>
      </aside>
      <main className="flex-1 p-6 md:p-10">
        <Outlet />
      </main>
    </div>
  );
}
