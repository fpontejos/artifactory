// Loads Mermaid's UMD build from jsDelivr once, on demand.
// 12.3.0 is pinned (published 3 Nov 2026); the taxonomy describes 12.4.0, which differs only in
// accepting the plain `agentflow` keyword, so that keyword is retried as `agentflow-beta` here.
export const MERMAID_VERSION = "12.3.0";
const SRC = `https://cdn.jsdelivr.net/npm/mermaid@${MERMAID_VERSION}/dist/mermaid.min.js`;

type Mermaid = {
  initialize: (cfg: Record<string, unknown>) => void;
  render: (id: string, code: string) => Promise<{ svg: string }>;
};

let loading: Promise<Mermaid> | null = null;

export function loadMermaid(): Promise<Mermaid> {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const w = window as unknown as { mermaid?: Mermaid };
    if (w.mermaid) return resolve(w.mermaid);
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.onload = () => (w.mermaid ? resolve(w.mermaid) : reject(new Error("Mermaid did not initialise")));
    s.onerror = () => {
      loading = null;
      reject(new Error("Could not load the Mermaid renderer from jsDelivr"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

let seq = 0;
let lastTheme = "";

export async function renderDiagram(code: string, dark: boolean): Promise<string> {
  const m = await loadMermaid();
  const theme = dark ? "dark" : "neutral";
  if (theme !== lastTheme) {
    m.initialize({ startOnLoad: false, securityLevel: "strict", theme, fontFamily: "Schibsted Grotesk, system-ui, sans-serif" });
    lastTheme = theme;
  }
  const tryRender = async (src: string) => {
    const id = `mmd-${++seq}`;
    try {
      return (await m.render(id, src)).svg;
    } finally {
      document.getElementById(id)?.remove();
      document.getElementById("d" + id)?.remove();
    }
  };
  try {
    return await tryRender(code);
  } catch (e) {
    const alt = code.replace(/^(\s*)agentflow(\s)/m, "$1agentflow-beta$2");
    if (alt !== code) return tryRender(alt);
    throw e;
  }
}
