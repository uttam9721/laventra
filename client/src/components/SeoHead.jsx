import { useEffect } from 'react';
import { SITE_URL, DEFAULT_OG_IMAGE, getSeoForPath } from '../data/seoConfig';

function upsertMeta(attr, key, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export default function SeoHead({ pathname, override }) {
  useEffect(() => {
    const meta = { ...getSeoForPath(pathname), ...override };
    const canonicalUrl = meta.canonical || `${SITE_URL}${pathname === '/' ? '/' : pathname}`;
    const ogImage = meta.image || DEFAULT_OG_IMAGE;

    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'robots', meta.robots || 'index, follow');
    upsertCanonical(canonicalUrl);

    upsertMeta('property', 'og:type', meta.ogType || 'website');
    upsertMeta('property', 'og:site_name', 'TheLaventra');
    upsertMeta('property', 'og:locale', 'en_IN');
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:image', ogImage);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
    upsertMeta('name', 'twitter:image', ogImage);

    document.head
      .querySelectorAll('script[data-seo-ld="true"]')
      .forEach((node) => node.remove());

    if (meta.jsonLd) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-seo-ld', 'true');
      script.textContent = JSON.stringify(meta.jsonLd);
      document.head.appendChild(script);
    }
  }, [pathname, override]);

  return null;
}
