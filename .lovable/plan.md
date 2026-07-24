
## Objetivo

Adicionar uma camada de **Projetos/Ensaios** sobre a arquitetura existente, sem tocar em galeria, filtros, Hero, universos, guias, depoimentos ou aluguel. Aplicar também o microajuste textual na seção Sobre.

---

## 1. Auditoria (já concluída)

- `media_items` é a biblioteca central, consumida pela galeria da Home via `getPublicMediaUrl` (usa `watermarked_path`).
- Admin usa layout em `src/routes/_authenticated/admin.tsx` (sidebar + `<Outlet />`), rotas filhas em `_authenticated/admin.*.tsx`. Design: `bg-ink/cream/gold`, tipografia serifada.
- Auth admin: middleware `_authenticated/route.tsx` + checagem `has_role` cliente-side no `admin.tsx`.
- Lightbox reutilizável em `src/components/site/Lightbox.tsx`.
- Rotas públicas com slug seguem padrão TanStack (`$slug`).
- Bloco a alterar: `src/routes/index.tsx` linhas 220-221.
- Frase "não precisa esperar" (linha 582) **já renderiza correta** — nenhuma alteração necessária.

---

## 2. Modelo de dados (migration única)

**`portfolio_projects`**
- `id uuid pk`, `title text`, `slug text unique`, `category text`, `short_description text`, `status text check in ('draft','published','archived') default 'draft'`, `featured bool default false`, `display_order int default 0`, `cover_media_item_id uuid null references media_items(id) on delete set null`, `created_by uuid`, `created_at`, `updated_at`, `published_at`.

**`portfolio_project_items`** (N:N)
- `id uuid pk`, `project_id uuid references portfolio_projects on delete cascade`, `media_item_id uuid references media_items on delete cascade`, `display_order int default 0`, `created_at`, `unique(project_id, media_item_id)`.

GRANTs + RLS:
- `authenticated`: CRUD apenas para admins (`has_role(auth.uid(),'admin')`).
- `anon` + `authenticated`: SELECT somente linhas onde projeto está `published` (para items, join lateral via policy).
- `service_role`: ALL.
- Trigger `set_updated_at` reutilizado.

---

## 3. Admin — nova aba "Projetos"

Novo item no menu de `admin.tsx`: `/admin/projetos` (ícone `FolderOpen`).

Arquivo `src/routes/_authenticated/admin.projetos.tsx`:
- Lista de projetos com badges (status, featured, nº fotos).
- Botões: novo, editar, publicar/despublicar, arquivar, excluir (com confirm), destacar, ordem (± ).
- Editor inline/modal com:
  - título → slug automático (editável, unicidade validada)
  - categoria (mesmas do portfólio: `SESSION_TYPES`/categorias existentes)
  - descrição curta (textarea, contador ~600 chars)
  - status, featured, display_order
  - **seletor de capa**: modal que consulta `media_items` com thumbnails + busca + filtro por categoria (reusa `getPublicMediaUrl`)
  - **seletor de fotos**: mesma UI de seleção múltipla; fotos escolhidas listadas com controles subir/descer e remover; sem drag-and-drop (evitar dependência).

Sem lib nova; usar apenas primitives shadcn/lucide já disponíveis.

---

## 4. Home — nova seção "Projetos em destaque"

Novo componente `src/components/site/FeaturedProjectsSection.tsx`:
- Query: `portfolio_projects` where `status='published' AND featured=true`, `order by display_order, published_at desc`, `limit 3`.
- Se `[]` → retorna `null` (nada renderiza, sem placeholder).
- Card editorial: capa dominante (via `cover_media_item_id` ou primeira foto), título serifado, categoria em eyebrow, descrição curta opcional, CTA "Ver projeto" com `<Link to="/projetos/$slug">`.

Inserção em `src/routes/index.tsx`: **entre a galeria e `TestimonialsSection`** (uma única linha `<FeaturedProjectsSection />`), sem reordenar o resto.

---

## 5. Rota pública `/projetos/$slug`

`src/routes/projetos.$slug.tsx`:
- Loader busca projeto published + items ordenados + URLs assinadas.
- `notFound()` se draft/archived/inexistente.
- `head()`: title = `${title} — Amauri & Ayrton`, description = `short_description`, og:image = capa.
- Layout editorial: capa full-width, H1, categoria/descrição, sequência de imagens com alternância ocasional de tamanhos (aspect variado), reutiliza `<Lightbox>` existente para navegação por teclado.
- `errorComponent` e `notFoundComponent` definidos.

---

## 6. Microajuste "Desde 2018"

`src/routes/index.tsx` linhas 220-221:
```tsx
<p className="font-serif text-3xl text-foreground">Desde 2018</p>
<p className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground mt-1">Construindo experiência de estúdio</p>
```
Ajuste responsivo: reduzir para `text-2xl md:text-3xl` se necessário para caber em 375px sem quebra ruim.

Nada mais na seção Sobre é alterado. Frase "não precisa esperar" já está correta — sem edit.

---

## 7. Preparação futura testimonials↔projetos

Não criar coluna agora. No relatório final documentar: bastaria adicionar `project_id uuid null references portfolio_projects` em `testimonials`, com policy análoga. Sem código nesta fase.

---

## 8. Arquivos a criar/alterar

- **Migration** (nova): tables + grants + RLS + trigger.
- **Criar**: `src/routes/_authenticated/admin.projetos.tsx`, `src/routes/projetos.$slug.tsx`, `src/components/site/FeaturedProjectsSection.tsx`, `src/lib/portfolio-projects.ts` (types + helpers).
- **Editar** (mínimo):
  - `src/routes/_authenticated/admin.tsx` → item de menu.
  - `src/routes/index.tsx` → 2 linhas (Desde 2018) + 1 linha (`<FeaturedProjectsSection />`).

Nada mais é tocado.

---

## 9. Testes manuais no fim

Draft/publish/feature/unfeature/archive/delete; adicionar/reordenar/remover fotos; capa e fallback; página pública, lightbox, mobile 375/430 e desktop 1440; typecheck + build; conferir galeria/filtros/depoimentos/guias/hero intactos.

**Não publicar automaticamente.** Deixar pronto para revisão.
