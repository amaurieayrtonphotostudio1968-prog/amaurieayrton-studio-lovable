import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";

const links = [
  { href: "/#inicio", label: "Início" },
  { href: "/#historia", label: "O Estúdio" },
  { href: "/#ensaios", label: "Ensaios" },
  { href: "/#portfolio", label: "Portfólio" },
  { href: "/#guias", label: "Guias" },
  // { href: "/#aluguel", label: "Aluguel" }, // oculto: página /aluguel-estudio ainda interna
  { href: "/#contato", label: "Contato" },
];

const WHATSAPP = "https://wa.me/5521996725993?text=Ol%C3%A1%2C+gostaria+de+agendar+um+ensaio.";

export function Header() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("/#inicio");

  useEffect(() => {
    const isHome = window.location.pathname === "/";
    if (!isHome) {
      setActive(window.location.pathname);
      return;
    }
    const hashLinks = links.filter((l) => l.href.startsWith("/#"));
    const ids = hashLinks.map((l) => l.href.replace("/#", ""));
    const onScroll = () => {
      const y = window.scrollY + 120;
      const candidates = ids
        .map((id) => {
          const el = document.getElementById(id);
          return el ? { id, offsetTop: el.offsetTop } : null;
        })
        .filter((c): c is { id: string; offsetTop: number } => c !== null && c.offsetTop <= y);

      const current = candidates.length > 0
        ? candidates.reduce((a, b) => (a.offsetTop > b.offsetTop ? a : b)).id
        : ids[0];

      setActive(`/#${current}`);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className="fixed top-0 inset-x-0 z-50 border-b border-cream/10"
      style={{
        backgroundColor: "rgba(10, 8, 7, 0.88)",
        backdropFilter: "blur(12px)",
      }}
    >
      <div className="container-x flex items-center justify-between h-20">
        <a href="/#inicio" className="flex flex-col leading-tight shrink-0">
          <span className="font-serif text-2xl md:text-3xl tracking-tight text-cream">
            Amauri <span className="text-gold">&amp;</span> Ayrton
          </span>
          <span className="text-[10px] tracking-[0.3em] uppercase text-cream/60">
            Photo Studio
          </span>
        </a>

        <nav className="hidden lg:flex items-center gap-7">
          {links.map((l) => {
            const isActive = active === l.href;
            return (
              <a
                key={l.href}
                href={l.href}
                className={`relative py-2 text-[15px] font-medium transition-colors ${
                  isActive ? "text-gold" : "text-cream/85 hover:text-gold"
                }`}
              >
                {l.label}
                <span
                  className={`absolute left-0 -bottom-0.5 h-px bg-gold transition-all ${
                    isActive ? "w-full" : "w-0"
                  }`}
                />
              </a>
            );
          })}
        </nav>

        <a
          href={WHATSAPP}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden lg:inline-flex items-center gap-2 bg-gold text-ink px-5 py-3 text-xs tracking-[0.2em] uppercase font-semibold hover:bg-cream transition-colors"
        >
          Agendar Ensaio
        </a>

        <button
          onClick={() => setOpen(!open)}
          className="lg:hidden p-2 text-cream"
          aria-label="Menu"
        >
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      {open && (
        <div
          className="lg:hidden border-t border-cream/10"
          style={{ backgroundColor: "rgba(10, 8, 7, 0.98)" }}
        >
          <nav className="container-x flex flex-col py-6 gap-1">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={`py-3 text-lg font-medium ${
                  active === l.href ? "text-gold" : "text-cream/90 hover:text-gold"
                }`}
              >
                {l.label}
              </a>
            ))}
            <a
              href={WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="mt-4 inline-flex justify-center items-center bg-gold text-ink px-5 py-4 text-xs tracking-[0.2em] uppercase font-semibold"
            >
              Agendar Ensaio
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
