"use client";
import { useRouter } from "next/navigation";
import { NativeSelect } from "@/components/ui/native-select";
import { roleViews, libraryViews, views, type WorkspaceView } from "./views";

export function MobileWorkspaceNavigation({ view }: { view?: WorkspaceView }) {
  const router = useRouter();
  return (
    <NativeSelect
      wrapperClassName="ob-mobile-nav"
      size="sm"
      tone="inverse"
      aria-label="Choose workspace view"
      value={view ?? ""}
      onChange={(event) => router.push(`/workspace/${event.target.value}`)}
    >
      {!view && (
        <option value="" disabled>
          Choose workspace view
        </option>
      )}
      <optgroup label="Role previews">
        {roleViews.map((key) => (
          <option key={key} value={key}>
            {views[key].label}
          </option>
        ))}
      </optgroup>
      <optgroup label="Component library">
        {libraryViews.map((key) => (
          <option key={key} value={key}>
            {views[key].label}
          </option>
        ))}
      </optgroup>
    </NativeSelect>
  );
}
