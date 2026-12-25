import type { Metadata } from "next";
import { CityHero } from "@/components/city/CityHero";
import { Article } from "@/components/blog/Article";
import { getAllPosts } from "@/lib/blog";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <main id="top" className="portfolio">
      <CityHero>
        {getAllPosts().map((post) => (
          <details className="city-reading" key={post.slug}>
            <summary>{post.title}</summary>
            <Article>{post.content}</Article>
          </details>
        ))}
      </CityHero>
    </main>
  );
}
