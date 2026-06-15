/**
 * WordPress blog integration (PRD §8).
 * Fetches posts from the "Events" category of blog.smartsalarypro.com at build time.
 * Fails gracefully to an empty list so the site builds even when WP is unreachable.
 */

const WP_URL = import.meta.env.WP_BLOG_URL || process.env.WP_BLOG_URL || '';
const CATEGORY_ID = import.meta.env.WP_EVENTS_CATEGORY_ID || process.env.WP_EVENTS_CATEGORY_ID || '';

export interface BlogPost {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  date: string;
  author: string;
  featuredImage?: string;
  link: string;
}

function mapPost(p: any): BlogPost {
  const embedded = p._embedded ?? {};
  const media = embedded['wp:featuredmedia']?.[0];
  const author = embedded.author?.[0];
  return {
    id: p.id,
    slug: p.slug,
    title: p.title?.rendered ?? '',
    excerpt: p.excerpt?.rendered ?? '',
    content: p.content?.rendered ?? '',
    date: p.date,
    author: author?.name ?? 'SmartSalaryPro',
    featuredImage: media?.source_url,
    link: p.link,
  };
}

export async function getBlogPosts(perPage = 12): Promise<BlogPost[]> {
  if (!WP_URL || !CATEGORY_ID) {
    console.warn('[wp] WP_BLOG_URL / WP_EVENTS_CATEGORY_ID not set — blog section will be empty.');
    return [];
  }
  try {
    const url =
      `${WP_URL}/wp-json/wp/v2/posts?categories=${CATEGORY_ID}` +
      `&per_page=${perPage}&_embed=true&orderby=date&order=desc`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`WP responded ${res.status}`);
    const posts = await res.json();
    return (posts as any[]).map(mapPost);
  } catch (err) {
    console.warn('[wp] Blog fetch failed, returning empty list:', err);
    return [];
  }
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPost | undefined> {
  const posts = await getBlogPosts(50);
  return posts.find((p) => p.slug === slug);
}
