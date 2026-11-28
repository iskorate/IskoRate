import { useEffect } from 'react';

export function usePageMeta(title: string, options: { noindex?: boolean } = {}) {
  const { noindex = false } = options;

  useEffect(() => {
    document.title = title;

    let meta: HTMLMetaElement | null = null;

    if (noindex) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      meta.content = 'noindex';
      document.head.appendChild(meta);
    }

    return () => {
      meta?.remove();
    };
  }, [title, noindex]);
}
