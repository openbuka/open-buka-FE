import type { Metadata } from "next";
export function pageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | OpenBuka`,
      description,
      url: path,
      images: ["/images/jollof.jpg"],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | OpenBuka`,
      description,
      images: ["/images/jollof.jpg"],
    },
  };
}
