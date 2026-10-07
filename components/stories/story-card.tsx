import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Photo } from "@/components/ui/common";
import type { Story } from "@/types";
export function StoryCard({ story }: { story: Story }) {
  return (
    <article className="story-card">
      <Link href={`/stories/${story.slug}`} tabIndex={-1} aria-hidden="true">
        <Photo
          name={story.image}
          alt={story.title}
          sizes="(max-width: 700px) 90vw, 33vw"
        />
      </Link>
      <p className="eyebrow">
        {story.category}
        <span>{story.minutes} MIN READ</span>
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
  );
}
