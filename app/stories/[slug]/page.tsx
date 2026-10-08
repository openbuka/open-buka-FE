import { Suspense } from "react";
import { notFound } from "next/navigation";
import Loading from "@/app/loading";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { stories, businesses } from "@/data/catalog";
import { Photo } from "@/components/ui/common";
import { pageMetadata } from "@/lib/metadata";
export const generateStaticParams = () =>
  stories.map((s) => ({ slug: s.slug }));
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const story = stories.find((s) => s.slug === slug);
  return story
    ? pageMetadata(story.title, story.excerpt, `/stories/${slug}`)
    : { title: "Story not found" };
}
export default function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <StoryPage params={params} />
    </Suspense>
  );
}

async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = stories.find((s) => s.slug === slug);
  if (!story) notFound();
  const business = businesses.find((b) => b.slug === story.businessSlug)!;
  return (
    <div className="container">
      <article className="article-wrap">
        <Link href="/stories" className="text-link">
          <ArrowLeft size={16} />
          All stories
        </Link>
        <p className="eyebrow" style={{ marginTop: 30 }}>
          {story.category} · {story.minutes} MIN READ
        </p>
        <h1>{story.title}</h1>
        <p className="lead">{story.excerpt}</p>
        <p className="article-byline">Words from OpenBuka · Preview edition</p>
        <Photo
          name={story.image}
          alt={story.title}
          priority
          sizes="(max-width: 800px) 100vw, 800px"
        />
        <div className="article-body">
          <p className="subtle-note">
            An illustrative editorial story. The named businesses and people in
            this preview are fictional.
          </p>
          {story.body.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>{paragraph}</p>
          ))}
          <div className="article-business">
            <div>
              <p className="eyebrow">A PLACE IN THIS STORY</p>
              <h3>{business.name}</h3>
            </div>
            <Link className="button" href={`/business/${business.slug}`}>
              Explore the kitchen
              <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}
