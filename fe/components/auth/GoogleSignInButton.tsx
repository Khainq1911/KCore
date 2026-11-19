'use client';

import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

let initializedClientId: string | null = null;
let activeCredentialHandler: ((credential: string) => void) | null = null;

export function GoogleSignInButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const credentialHandlerRef = useRef(onCredential);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    credentialHandlerRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!clientId || !containerRef.current) return;

    let cancelled = false;
    let interval: number | undefined;
    activeCredentialHandler = (credential) => credentialHandlerRef.current(credential);

    const render = () => {
      if (cancelled || !containerRef.current || !window.google) return false;
      containerRef.current.innerHTML = '';
      if (initializedClientId !== clientId) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => activeCredentialHandler?.(response.credential),
        });
        initializedClientId = clientId;
      }
      window.google.accounts.id.renderButton(containerRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        shape: 'rectangular',
        width: Math.min(360, containerRef.current.clientWidth),
        text: 'continue_with',
      });
      return true;
    };

    if (!render()) {
      interval = window.setInterval(() => {
        if (render() && interval !== undefined) window.clearInterval(interval);
      }, 100);
    }

    return () => {
      cancelled = true;
      if (interval !== undefined) window.clearInterval(interval);
      activeCredentialHandler = null;
    };
  }, [clientId]);

  if (!clientId) return <div className="text-center text-sm text-gray-500">Google login chưa được cấu hình.</div>;
  return <div ref={containerRef} className="flex justify-center min-h-10" />;
}
