import { getProviderLabel } from "@/lib/guest-note-providers";

export function formatGuestNoteCardDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function pad3(value: number) {
  return String(value).padStart(3, "0");
}

const quoteIcon = `<svg class="size-full" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 14a2 2 0 0 0 2-2V8h-2"/><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/><path d="M8 14a2 2 0 0 0 2-2V8H8"/></svg>`;

export function renderGuestNoteCard(
  note: GuestNote,
  index: number,
  total: number,
  labels: { edit: string; delete: string; via: string },
  showActions: boolean,
) {
  const featured = index === 0;
  const provider = escapeHtml(getProviderLabel(note.provider));
  const name = escapeHtml(note.name);
  const initial = escapeHtml(
    Array.from(note.name.trim())[0]?.toUpperCase() || "?",
  );
  const via = escapeHtml(labels.via).replace(
    "{provider}",
    provider,
  );
  const actions = showActions
    ? `<div class="mt-4 flex flex-wrap gap-4">
        <button type="button" data-note-action="edit" data-note-id="${escapeHtml(note.id)}" class="font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase transition-colors hover:text-foreground">${escapeHtml(labels.edit)}</button>
        <button type="button" data-note-action="delete" data-note-id="${escapeHtml(note.id)}" class="font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase transition-colors hover:text-destructive">${escapeHtml(labels.delete)}</button>
      </div>`
    : "";

  return `<article class="group relative break-inside-avoid overflow-hidden rounded-xl border border-border bg-card/45 p-6 transition duration-300 hover:border-accent/40 md:p-8${featured ? " md:col-span-2 md:p-10" : ""}">
    <div class="flex items-center justify-between gap-4 font-mono text-[11px] text-muted-foreground">
      <span>N° ${pad3(total - index)}</span>
      <span>${provider}</span>
    </div>
    <span class="mt-8 block text-accent ${featured ? "size-8" : "size-6"}">${quoteIcon}</span>
    <blockquote class="mt-5 leading-snug tracking-tight ${featured ? "max-w-3xl text-3xl md:text-4xl" : "text-2xl"}">“${escapeHtml(note.message)}”</blockquote>
    <footer class="mt-9 flex flex-wrap items-end justify-between gap-4 border-t border-border pt-5">
      <div>
        <div class="flex items-center gap-3">
          <span class="grid size-9 place-items-center rounded-full border border-border bg-background font-mono text-xs text-accent">${initial}</span>
          <div>
            <p class="text-sm">${name}</p>
            <p class="mt-1 font-mono text-[10px] tracking-wider text-muted-foreground uppercase">${via}</p>
          </div>
        </div>
        ${actions}
      </div>
      <time datetime="${escapeHtml(note.createdAt)}" class="font-mono text-[11px] text-muted-foreground">${formatGuestNoteCardDate(note.createdAt)}</time>
    </footer>
  </article>`;
}
