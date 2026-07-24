export const SESSION_TYPES = [
  "Retrato",
  "Gestante",
  "Família",
  "Infantil",
  "Corporativo",
  "Moda",
  "Pin-up",
  "Cosplay",
  "Artista / Banda",
  "Marca",
  "Projeto autoral",
  "Outro",
] as const;

export type TestimonialStatus = "pending" | "approved" | "rejected";

export type AdminTestimonial = {
  id: string;
  client_name: string;
  public_name: string;
  testimonial_text: string;
  session_type: string;
  status: TestimonialStatus;
  consent_to_publish: boolean;
  consent_to_use_photo: boolean;
  media_item_id: string | null;
  featured: boolean;
  display_order: number;
  admin_notes: string | null;
  created_at: string;
  approved_at: string | null;
};

export type PublicTestimonial = {
  id: string;
  public_name: string;
  testimonial_text: string;
  session_type: string;
  media_item_id: string | null;
  consent_to_use_photo: boolean;
  featured: boolean;
  display_order: number;
  approved_at: string | null;
};
