'use client';

import { useEffect, useState } from 'react';
import { initializeYjsDocument } from '@/lib/crdt/yjs-config';

interface YjsProviderProps {
  children: React.ReactNode;
}

export function YjsProvider({ children }: YjsProviderProps) {
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    // Skip initialization during SSR
    if (typeof window === 'undefined') {
      return;
    }

    async function init() {
      try {
        console.log('[YjsProvider] Initializing Yjs document...');
        await initializeYjsDocument();
        setIsInitialized(true);
        console.log('[YjsProvider] Yjs document initialized successfully');
      } catch (err) {
        console.error('[YjsProvider] Failed to initialize Yjs:', err);
        setError(err as Error);
      }
    }

    init();
  }, []);

  // Show error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center max-w-md p-6">
          <div className="text-red-500 mb-4">
            <svg
              className="w-16 h-16 mx-auto"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h2 className="text-xl font-semibold mb-2">Erreur d&apos;initialisation</h2>
          <p className="text-muted-foreground mb-4">{error.message}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-pink-500 text-white rounded-md hover:bg-pink-600"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  // Show loading state while initializing
  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500 mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Initialisation...</p>
        </div>
      </div>
    );
  }

  // Render children once initialized
  return <>{children}</>;
}
