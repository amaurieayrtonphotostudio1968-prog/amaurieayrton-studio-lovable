import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

const searchSchema = z.object({ invite: z.string().trim().min(4).max(120).optional() });

export const Route = createFileRoute("/conte-sua-experiencia")({
  validateSearch: searchSchema,
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/compartilhe-sua-experiencia",
      search: search.invite ? { invite: search.invite } : {},
      replace: true,
    });
  },
});
