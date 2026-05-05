<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

### UI Conventions

- **Component library:** shadcn/ui (Radix UI primitives) — add new components via `npx shadcn@latest add <component>`
- **Tables:** TanStack React Table; columns defined in per-feature `columns.tsx` files
- **Toast notifications:** Sonner (`sonner` package)
- **Charts:** Recharts
- **Icons:** Lucide React
- **Sidebar nav:** Defined in `lib/menu-list.ts`

### Theming
- Always follow the shadcn theme system.
- Use CSS variables provided by the theme (e.g. --background, --foreground, --primary, etc.).
- Ensure all components support both light and dark mode seamlessly.
- Avoid hardcoding colors.

### Tailwind Usage
- Use semantic utility classes aligned with the theme:
 - bg-background
 - text-foreground
 - border-border
 - ring-ring

- For interactive states:
 - Hover: use hover:bg-muted, hover:text-foreground
 - Focus: use focus:ring-2 focus:ring-ring
 - Active: follow consistent theme-based styling
 - Never use fixed color values like text-gray-500 or bg-white.
 - Always prefer theme-based tokens.