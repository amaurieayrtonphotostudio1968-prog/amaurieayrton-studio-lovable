import { MessageCircle } from "lucide-react";

export function WhatsAppFloat() {
  return (
    <a
      href="https://wa.me/5521996725993?text=Ol%C3%A1%2C+gostaria+de+agendar+um+ensaio+com+o+Amauri+Manso."
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Fale com o Amauri Manso no WhatsApp"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 bg-[#25D366] text-white w-[54px] h-[54px] sm:w-14 sm:h-14 rounded-full shadow-lg sm:shadow-2xl hover:scale-110 transition-transform flex items-center justify-center"
    >
      <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" fill="white" />
    </a>
  );
}
