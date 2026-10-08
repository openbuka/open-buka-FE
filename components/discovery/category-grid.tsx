import Link from "next/link";
import { categories } from "@/data/catalog";
import { Photo } from "@/components/ui/common";
export function CategoryGrid({ all = false }: { all?: boolean }) {
  const list = all
    ? categories
    : [
        categories[0],
        categories[1],
        categories[3],
        categories[7],
        categories[5],
        categories[9],
      ];
  return (
    <div
      className={`category-grid ${all ? "all-categories" : ""}`}
      data-reveal-group
    >
      {list.map((c) => (
        <Link
          className="category-card"
          data-reveal
          href={`/discover?category=${encodeURIComponent(c.name)}`}
          key={c.name}
        >
          <Photo
            name={c.image}
            alt={c.name === "Amala" ? "Nigerian soup and swallow" : c.name}
            sizes="(max-width: 600px) 100px, 140px"
          />
          <div>
            <h3>{c.name}</h3>
          </div>
          {all && <p>{c.note}</p>}
        </Link>
      ))}
    </div>
  );
}
