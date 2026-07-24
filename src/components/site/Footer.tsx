import { Link } from "@tanstack/react-router";
import { MapPin, Phone, Mail, Instagram } from "lucide-react";


export function Footer() {
  return (
    <footer className="bg-ink text-cream/80 pt-20 pb-8">
      <div className="container-x grid gap-12 md:grid-cols-3">
        <div>
          <h3 className="font-serif text-2xl text-cream">
            Amauri <span className="text-gold">&amp;</span> Ayrton
          </h3>
          <p className="text-[10px] tracking-[0.3em] uppercase text-cream/50 mt-1">Photo Studio</p>
          <p className="mt-6 text-sm leading-relaxed max-w-xs">
            Fotografia, direção e estúdio no coração do Méier.
          </p>
        </div>

        <div className="text-center md:text-left">
          <p className="eyebrow mb-4">Endereço</p>
          <p className="text-sm leading-relaxed">
            R. Silva Rabêlo, 21 – Sala 303<br />
            Méier – Rio de Janeiro/RJ<br />
            CEP 20735-080
          </p>
          <a
            href="https://www.google.com/maps/dir/?api=1&destination=-22.9013811%2C-43.2800629&travelmode=driving"
            aria-label="Traçar rota até R. Silva Rabêlo, 21, Sala 303, Méier"
            style={{ pointerEvents: "auto", touchAction: "manipulation" }}
            className="relative z-10 mt-4 inline-flex items-center justify-center gap-2 text-sm cursor-pointer hover:text-gold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 rounded-sm min-h-[44px] min-w-[44px] touch-manipulation"
          >
            <MapPin size={14} className="text-gold" />
            Traçar Rota
          </a>
        </div>

        <div>
          <p className="eyebrow mb-4">Contato</p>
          <div className="space-y-3 text-sm">
            <a
              href="https://wa.me/5521996725993"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-gold transition"
            >
              <Phone size={14} className="text-gold" />
              Amauri — (21) 99672-5993
            </a>
            <a
              href="https://wa.me/5521968381432"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-gold transition"
            >
              <Phone size={14} className="text-gold" />
              Ayrton — (21) 96838-1432
            </a>
            <a
              href="mailto:amaurimanso@gmail.com"
              className="flex items-center gap-2 hover:text-gold transition"
            >
              <Mail size={14} className="text-gold" />
              amaurimanso@gmail.com
            </a>
          </div>
        </div>
      </div>

      <div className="container-x mt-16 pt-8 border-t border-cream/10 flex flex-col items-center gap-5 text-xs text-cream/50">
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
          <a
            href="https://www.instagram.com/amauri.manso/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 hover:text-gold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 rounded-sm"
          >
            <Instagram size={14} className="text-gold" />
            @amauri.manso
          </a>
          <span className="hidden sm:inline text-cream/20">·</span>
          <a
            href="https://www.instagram.com/amaurieayrton.photostudio/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 hover:text-gold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 rounded-sm"
          >
            <Instagram size={14} className="text-gold" />
            @amaurieayrton.photostudio
          </a>
          <span className="hidden sm:inline text-cream/20">·</span>
          <a
            href="https://www.instagram.com/ayrtondphotos/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 hover:text-gold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 rounded-sm"
          >
            <Instagram size={14} className="text-gold" />
            @ayrtondphotos
          </a>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 text-center">
          <span>© {new Date().getFullYear()} Amauri e Ayrton Photo Studio — Todos os direitos reservados.</span>
          <Link
            to="/compartilhe-sua-experiencia"
            className="text-cream/40 hover:text-gold transition tracking-[0.2em] uppercase text-[10px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 rounded-sm"
          >
            Compartilhe sua experiência conosco
          </Link>
          <a href="/auth" className="text-cream/40 hover:text-gold transition tracking-[0.2em] uppercase text-[10px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 rounded-sm">
            ADM
          </a>
        </div>
      </div>
    </footer>
  );
}
