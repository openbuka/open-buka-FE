import type { CuisineRegion } from "@/types";

export const cuisineRegions: { value: CuisineRegion; label: string }[] = [
  { value: "northern", label: "Northern Nigerian" },
  { value: "southern", label: "Southern Nigerian" },
  { value: "north-central", label: "North Central" },
  { value: "north-west", label: "North West" },
  { value: "north-east", label: "North East" },
  { value: "south-west", label: "South West" },
  { value: "south-east", label: "South East · Eastern" },
  { value: "south-south", label: "South South" },
];

export function regionMatches(regions: CuisineRegion[] = [], selected: string) {
  if (!selected) return true;
  if (selected === "northern")
    return regions.some(
      (region) => region === "northern" || region.startsWith("north-"),
    );
  if (selected === "southern")
    return regions.some(
      (region) => region === "southern" || region.startsWith("south-"),
    );
  return regions.some((region) => region === selected);
}

export function parseRegion(value: string | null): CuisineRegion | "" {
  return cuisineRegions.find((region) => region.value === value)?.value || "";
}

// Shared food traditions, not exclusive origins or the kitchen's address.
// Reference: https://nico.gov.ng/cuisines-in-nigeria/
export const foodRegions: Record<string, CuisineRegion[]> = {
  "suya-0": ["north-west", "north-east", "north-central"],
  "buka-0": ["south-west", "south-east", "south-south", "north-central"],
  "buka-1": ["south-west", "north-central"],
};
