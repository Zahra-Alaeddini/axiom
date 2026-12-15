interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: Props) {
  if (!open) return null;

  return (
    <div onMouseDown={(event) => { if (event.target === event.currentTarget) onOpenChange(false); }} className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh] bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-axiom-border bg-axiom-surface shadow-2xl overflow-hidden">
        <input
          autoFocus
          placeholder="Type a command or search…"
          className="w-full bg-transparent px-4 py-3 text-sm outline-none border-b border-axiom-border"
        />
        <div className="p-2 text-sm text-axiom-muted">
          <p className="px-2 py-1.5">Coming soon — Cmd+K palette</p>
        </div>
      </div>
    </div>
  );
}
