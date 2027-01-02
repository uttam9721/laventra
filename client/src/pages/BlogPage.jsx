import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Calendar, Clock, MessageSquare } from 'lucide-react';
import SeoHead from '../components/SeoHead';
import { BLOG_POSTS } from '../data/blogPosts';
import { buildBreadcrumbSchema } from '../data/seoConfig';

export { BlogArticlePage } from '../components/SeoLandingPages';

export default function BlogPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(BLOG_POSTS.map((p) => p.category).filter(Boolean)));
    return ['All', ...unique];
  }, []);

  const featured = BLOG_POSTS[0];
  const filteredPosts = useMemo(() => {
    const list = BLOG_POSTS.slice(1);
    if (selectedCategory === 'All') return list;
    return BLOG_POSTS.filter((p) => p.category === selectedCategory);
  }, [selectedCategory]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Blog', path: '/blog' },
  ]);

  return (
    <main className="flex-1 flex flex-col">
      <SeoHead
        pathname="/blog"
        override={{
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [breadcrumbSchema],
          },
        }}
      />

      <section className="relative overflow-hidden bg-[#3A0620] text-white">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20 text-center space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#EAB308]">
            Editorial &amp; Guides
          </p>
          <h1 className="font-serif-brand text-3xl sm:text-5xl font-bold tracking-tight text-white">
            thelaventra Blog
          </h1>
          <p className="text-sm sm:text-base text-pink-100/85 max-w-xl mx-auto">
            Practical advice on modern dating, family conversations, profile writing, and online safety.
          </p>
          <div className="pt-2">
            <span className="inline-block w-10 h-0.5 rounded-full bg-[#EAB308]" />
          </div>
        </div>
      </section>

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-8">
        {featured && selectedCategory === 'All' && (
          <Link
            to={`/blog/${featured.slug}`}
            className="surface-card rounded-2xl p-4 sm:p-6 grid md:grid-cols-12 gap-6 items-center shadow-xs hover:shadow-md transition group"
          >
            <div className="md:col-span-5 relative overflow-hidden rounded-xl bg-[#880E4F] h-48 sm:h-56 flex items-center justify-center">
              <MessageSquare className="w-10 h-10 text-[#EAB308]" />
            </div>
            <div className="md:col-span-7 space-y-3 pr-2">
              <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--brand-primary)' }}>
                FEATURED · {featured.category || 'GUIDE'}
              </div>
              <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold leading-snug group-hover:text-pink-500 transition" style={{ color: 'var(--text-primary)' }}>
                {featured.title}
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {featured.excerpt}
              </p>
              <div className="flex items-center gap-4 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {featured.publishedAt && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {featured.publishedAt}
                  </span>
                )}
                {featured.readTime && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {featured.readTime}
                  </span>
                )}
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold pt-1" style={{ color: 'var(--brand-primary)' }}>
                <span>Read article</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </Link>
        )}

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Blog categories">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition ${
                  active ? 'btn-primary' : 'btn-secondary'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPosts.map((post) => (
            <Link
              key={post.slug}
              to={`/blog/${post.slug}`}
              className="surface-card rounded-2xl p-5 shadow-xs hover:shadow-md transition group flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--brand-primary)' }}>
                    {post.category || 'Article'}
                  </span>
                  {post.readTime && (
                    <span className="text-[11px] inline-flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                      <Clock className="w-3 h-3" />
                      {post.readTime}
                    </span>
                  )}
                </div>
                <h3 className="font-serif-brand text-lg font-bold group-hover:text-pink-500 transition" style={{ color: 'var(--text-primary)' }}>
                  {post.title}
                </h3>
                <p className="text-xs leading-relaxed line-clamp-3" style={{ color: 'var(--text-muted)' }}>
                  {post.excerpt}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--brand-primary)' }}>
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read more</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
