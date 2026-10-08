import { Card } from "@/components/ui/card";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Photo } from "@/components/ui/common";
import type { Story } from "@/types";
export function StoryCard({
  story,
  variant = "standard",
}: {
  story: Story;
  variant?: "standard" | "featured" | "compact";
}) {
  if (variant !== "standard") {
    return (
      <Card asChild>
        <article className={`story-card story-card--${variant}`} data-reveal>
          <Link
            className="story-editorial-image"
            href={`/stories/${story.slug}`}
            tabIndex={-1}
            aria-hidden="true"
          >
            <Photo
              name={story.image}
              alt=""
              sizes={
                variant === "featured"
                  ? "(max-width: 600px) 100vw, 50vw"
                  : "(max-width: 600px) 100px, (max-width: 900px) 45vw, 220px"
              }
            />
          </Link>
          <div className="story-editorial-copy">
            <p className="story-editorial-meta">
              <span>{story.category}</span>
              <span>{story.minutes} min read</span>
            </p>
            <h3>
              <Link href={`/stories/${story.slug}`}>{story.title}</Link>
            </h3>
            <p className="story-editorial-excerpt">{story.excerpt}</p>
            <Link
              href={`/stories/${story.slug}`}
              className="text-link"
              aria-label={`Read story: ${story.title}`}
            >
              Read story <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </article>
      </Card>
    );
  }
  return (
    <Card asChild>
      <article className="story-card" data-reveal>
        <Link href={`/stories/${story.slug}`} tabIndex={-1} aria-hidden="true">
          <Photo
            name={story.image}
            alt={story.title}
            sizes="(max-width: 700px) 90vw, 33vw"
          />
        </Link>
        <p className="eyebrow">
          {story.category}
          <span>{story.minutes} min read</span>
        </p>
        <h3>
          <Link href={`/stories/${story.slug}`}>{story.title}</Link>
        </h3>
        <p>{story.excerpt}</p>
        <Link href={`/stories/${story.slug}`} className="text-link">
          Read the story
          <ArrowUpRight size={16} />
        </Link>
      </article>
    </Card>
  );
}
