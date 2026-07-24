import { ImageIcon } from "lucide-react";
import { DEFAULT_INVITATION_PHRASE } from "@/lib/invitationPhrases";

type Props = {
  photoUrl: string | null;
  clientFirstName?: string | null;
  sessionType?: string | null;
  phrase?: string | null;
  className?: string;
};


/**
 * Arte visual usada como convite emocional para depoimentos.
 * A foto ocupa o centro da composição; a assinatura e a frase
 * aparecem em barras discretas superior e inferior, sem
 * marca d'água sobre a imagem.
 */
export function InvitationArtCard({
  photoUrl,
  clientFirstName,
  sessionType,
  phrase,
  className,
}: Props) {
  const nome = (clientFirstName ?? "").trim();
  const phraseText = (phrase ?? "").trim();
  const isDefault =
    !phraseText || phraseText === DEFAULT_INVITATION_PHRASE;


  return (
    <div
      className={
        "relative w-full max-w-md mx-auto bg-ink text-cream shadow-2xl overflow-hidden " +
        (className ?? "")
      }
    >
      {/* Assinatura superior */}
      <div className="px-6 pt-6 pb-4 flex flex-col items-center text-center border-b border-gold/25">
        <span className="text-[9px] tracking-[0.45em] uppercase text-gold/80">
          Convite pessoal
        </span>
        <p className="mt-2 font-serif text-lg leading-none tracking-wide">
          Amauri <span className="text-gold">&amp;</span> Ayrton
        </p>
        <span className="mt-1 text-[9px] tracking-[0.4em] uppercase text-cream/60">
          Photo Studio
        </span>
      </div>

      {/* Foto — sem overlay sobre a imagem */}
      <div className="relative aspect-[4/5] bg-black">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={
              nome
                ? `Ensaio de ${nome}${sessionType ? ` — ${sessionType}` : ""}`
                : "Fotografia do ensaio"
            }
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-cream/40">
            <ImageIcon size={40} />
            <p className="mt-3 text-[10px] tracking-[0.35em] uppercase">
              Foto do ensaio
            </p>
          </div>
        )}
      </div>

      {/* Frase emocional + assinatura dourada */}
      <div className="px-6 py-6 text-center">
        {nome && (
          <p className="text-[10px] tracking-[0.4em] uppercase text-cream/60 mb-3">
            Para {nome}
          </p>
        )}
        {isDefault ? (
          <p className="font-serif italic text-xl md:text-2xl leading-snug text-cream">
            &ldquo;Você faz parte da{" "}
            <span className="text-gold not-italic">nossa história</span>.&rdquo;
          </p>
        ) : (
          <p className="font-serif italic text-xl md:text-2xl leading-snug text-cream">
            &ldquo;{phraseText}&rdquo;
          </p>
        )}

        <span className="mt-5 block mx-auto h-px w-12 bg-gold" />
        <p className="mt-4 text-[10px] tracking-[0.35em] uppercase text-gold">
          Amauri &amp; Ayrton Photo Studio
        </p>
      </div>
    </div>
  );
}
