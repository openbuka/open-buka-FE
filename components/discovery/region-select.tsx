import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { cuisineRegions, parseRegion } from "@/data/regions";
import type { CuisineRegion } from "@/types";

export function RegionSelect({
  value,
  onChange,
}: {
  value: CuisineRegion | "";
  onChange: (region: CuisineRegion | "") => void;
}) {
  return (
    <label className="field region-select">
      Regional cuisine
      <NativeSelect
        value={value}
        onChange={(event) => onChange(parseRegion(event.target.value))}
      >
        <NativeSelectOption value="">All regions</NativeSelectOption>
        {cuisineRegions.map((region) => (
          <NativeSelectOption key={region.value} value={region.value}>
            {region.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  );
}
