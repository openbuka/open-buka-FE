export type VendorStoreReview = {
  id: string;
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment?: string;
  createdAt: string;
};

const reviewsByWorkspace = new Map<string, VendorStoreReview[]>([
  [
    "restaurant-wuse",
    [
      {
        id: "wuse-5",
        author: "Nneka O.",
        rating: 5,
        comment:
          "The chicken stayed crisp even after the drive home. Please keep this jollof on the menu.",
        createdAt: "2026-12-03T13:05:00Z",
      },
      {
        id: "wuse-4",
        author: "Yusuf A.",
        rating: 4,
        comment:
          "My shawarma was ready when I arrived. I’d love an option for extra pepper.",
        createdAt: "2026-12-02T17:40:00Z",
      },
      {
        id: "wuse-3",
        author: "Ada E.",
        rating: 4,
        createdAt: "2026-12-01T11:20:00Z",
      },
      {
        id: "wuse-2",
        author: "Daniel K.",
        rating: 3,
        comment:
          "The wrap was good, but my lunch pickup took longer than expected.",
        createdAt: "2026-11-30T12:35:00Z",
      },
      {
        id: "wuse-1",
        author: "Ife M.",
        rating: 5,
        comment:
          "Our lunch order was labelled for each person. It made handing everything out so easy.",
        createdAt: "2026-11-28T14:15:00Z",
      },
    ],
  ],
  [
    "restaurant-gwarinpa",
    [
      {
        id: "gwarinpa-2",
        author: "Bisi T.",
        rating: 5,
        comment:
          "The ayamase came packed separately just as I asked. The rice was still warm.",
        createdAt: "2026-12-02T14:10:00Z",
      },
      {
        id: "gwarinpa-1",
        author: "Obinna N.",
        rating: 4,
        comment:
          "Loved the grilled catfish. A little more sauce would make it perfect.",
        createdAt: "2026-11-29T18:25:00Z",
      },
    ],
  ],
]);

export function getPreviewStoreReviews(
  workspaceId: string,
): VendorStoreReview[] {
  return (reviewsByWorkspace.get(workspaceId) ?? [])
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((review) => ({ ...review }));
}
