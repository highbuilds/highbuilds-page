// /sitemap.xml: same URL as on the old highbuilds.com (robots.txt and Search
// Console point here). Lists every page in src/pages plus the blog articles;
// pages kept out of search (404, /send) are left out.
import type { APIRoute } from 'astro';
import { blogPosts } from '../data/legacy-pages';
import { servicePages } from '../data/service-pages';

// The plan builders redirect while prices are not public (public/_redirects).
const EXCLUDE = new Set(['/404/', '/send/', '/highbos/armar/', '/highpos/armar/']);

export const GET: APIRoute = ({ site }) => {
  const pages = Object.keys(import.meta.glob('./**/*.astro'))
    .filter((f) => !f.includes('['))
    .map((f) => {
      const path = f.slice(1).replace(/\.astro$/, '').replace(/\/index$/, '').replace(/^\/index$/, '');
      return path === '' ? '/' : `${path}/`;
    });
  const posts = blogPosts.map((p) => `/blog/${p.slug}/`);
  const services = servicePages.map((p) => `/servicios/${p.slug}/`);
  const urls = [...new Set([...pages, ...posts, ...services])].filter((u) => !EXCLUDE.has(u)).sort();

  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${new URL(u, site)}</loc></url>`).join('\n') +
    '\n</urlset>\n';
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
