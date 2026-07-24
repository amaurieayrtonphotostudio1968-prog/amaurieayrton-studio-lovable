import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Image as ImageIcon, Star, EyeOff } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: Dashboard,
});

function Dashboard() {
  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const { count: total } = await supabase.from("media_items").select("*", { count: "exact", head: true });
      const { count: active } = await supabase.from("media_items").select("*", { count: "exact", head: true }).eq("is_active", true);
      const { count: featured } = await supabase.from("media_items").select("*", { count: "exact", head: true }).eq("is_featured", true);
      return { total: total ?? 0, active: active ?? 0, featured: featured ?? 0, inactive: (total ?? 0) - (active ?? 0) };
    },
  });

  return (
    <div>
      <h1 className="font-serif text-3xl mb-2">Painel</h1>
      <p className="text-neutral-600 mb-8">Gerencie as fotografias exibidas no site.</p>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <Card icon={<ImageIcon size={18} />} label="Fotos totais" value={stats?.total ?? "—"} />
        <Card icon={<ImageIcon size={18} />} label="Ativas" value={stats?.active ?? "—"} />
        <Card icon={<Star size={18} />} label="Destaques" value={stats?.featured ?? "—"} />
        <Card icon={<EyeOff size={18} />} label="Inativas" value={stats?.inactive ?? "—"} />
      </div>

      <div className="bg-white border border-neutral-200 p-6">
        <h2 className="font-serif text-xl mb-4">Ações rápidas</h2>
        <div className="flex flex-wrap gap-3">
          <Link to="/admin/fotos" className="bg-ink text-cream px-5 py-2.5 text-xs tracking-[0.22em] uppercase hover:bg-gold hover:text-ink transition">
            Gerenciar fotos
          </Link>
        </div>
      </div>
    </div>
  );
}

function Card({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="bg-white border border-neutral-200 p-5">
      <div className="flex items-center gap-2 text-neutral-500 text-xs tracking-[0.2em] uppercase mb-2">
        {icon} {label}
      </div>
      <p className="font-serif text-3xl">{value}</p>
    </div>
  );
}
