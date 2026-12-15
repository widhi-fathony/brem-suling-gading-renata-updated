import { useEffect } from 'react';
export function useDocumentMeta(title, description, keywords = '') {
  useEffect(() => {
    if (title) document.title = title;
    const upsert = (name, content) => {
      if (!content) return;
      let tag = document.querySelector(`meta[name="${name}"]`);
      if (!tag) { tag = document.createElement('meta'); tag.name = name; document.head.appendChild(tag); }
      tag.content = content;
    };
    upsert('description', description);
    upsert('keywords', keywords);
  }, [title, description, keywords]);
}
