// AI Assistant page adapter: keep the dashboard's shared layout and mount the isolated plain-JavaScript UI here.
import { useEffect, useRef } from 'react';
import Layout from '@/components/layout/Layout';
import type { PageKey } from '@/components/layout/Sidebar';
import { useAuth } from '@/auth/AuthContext';

export default function AIAssistant({ onNavigate }: { onNavigate: (page: PageKey) => void }) {
  const assistantRoot = useRef<HTMLDivElement>(null);
  const { accessToken } = useAuth();

  useEffect(() => {
    const root = assistantRoot.current;
    if (!root || !accessToken) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;
    const scrollFrame = window.requestAnimationFrame(() => {
      const pageScroller = root.closest('main');
      if (pageScroller) pageScroller.scrollTo({ top: 0, behavior: 'auto' });
      else window.scrollTo({ top: 0, behavior: 'auto' });
    });

    // The JavaScript module imports its own scoped stylesheet and returns cleanup for its listeners.
    // Vite loads this plain-JavaScript adapter; TypeScript has no declaration file for it.
    // @ts-expect-error The JavaScript module is intentionally not part of the TypeScript build.
    void import('@/assistant/assistant.js').then(({ mountAiAssistant }) => {
      if (!cancelled) cleanup = mountAiAssistant(root, accessToken);
    }).catch(() => {
      if (!cancelled && root) root.textContent = 'The AI Assistant could not be loaded.';
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(scrollFrame);
      cleanup?.();
      if (root) root.replaceChildren();
    };
  }, [accessToken]);

  return (
    <Layout
      active="ai-assistant"
      onNavigate={onNavigate}
      title="AI Assistant"
      subtitle="Evidence-based security analysis and response guidance."
    >
      <div ref={assistantRoot} />
    </Layout>
  );
}
