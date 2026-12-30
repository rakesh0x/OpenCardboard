import { useEffect, useState } from 'react';
import { useEditor } from '../store.ts';

/** Top-bar switch for the local MCP server, with copy-paste client setup. */
export function McpMenu() {
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const showToast = useEditor((s) => s.showToast);

  useEffect(() => {
    void window.cutboard.mcpGetStatus().then((status) => setEnabled(status.enabled));
  }, []);

  const toggle = async () => {
    setBusy(true);
    try {
      const next = !enabled;
      const result = await window.cutboard.mcpSetEnabled(next);
      if ('error' in result) showToast(result.error);
      else setEnabled(next);
    } finally {
      setBusy(false);
    }
  };

  const copy = async (client: 'claudeCode' | 'cursor') => {
    const snippets = await window.cutboard.mcpSnippets();
    await navigator.clipboard.writeText(snippets[client]);
    showToast('Copied. It contains your access token, so keep it private.');
  };

  return (
    <div className="relative">
      <button className="btn-ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={`w-1.5 h-1.5 rounded-full ${enabled ? 'bg-green-500' : 'bg-neutral-600'}`} />
        MCP {enabled ? 'on' : 'off'}
      </button>
      {open && (
        <div className="panel absolute right-0 top-9 z-50 w-72 p-3 space-y-3 text-xs shadow-xl">
          <p className="text-neutral-400">
            Lets AI agents on this computer, such as Claude Code or Cursor, edit the open project.
          </p>
          <button className="btn-primary w-full" disabled={busy} onClick={() => void toggle()}>
            {enabled ? 'Turn off' : 'Turn on'}
          </button>
          {enabled && (
            <div className="space-y-2">
              <button className="btn-outline w-full" onClick={() => void copy('claudeCode')}>
                Copy Claude Code command
              </button>
              <button className="btn-outline w-full" onClick={() => void copy('cursor')}>
                Copy Cursor config
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
