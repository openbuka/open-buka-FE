"use client";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { SearchInput } from "@/components/ui/search-input";
import { useEffect } from "react";
import { useController, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { searchSchema, type SearchValues } from "@/lib/form-schemas";
import { FieldError } from "@/components/ui/field";
import { useRouter } from "next/navigation";
import { ArrowRight, MapPin } from "lucide-react";
import { useApp } from "@/components/providers";
import { stateOptions } from "@/lib/nigerian-states";
export function SearchBar() {
  const { city, setCity } = useApp();
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<SearchValues>({
    resolver: zodResolver(searchSchema),
    defaultValues: { query: "", city },
  });
  const { field: query } = useController({ name: "query", control });
  useEffect(() => setValue("city", city), [city, setValue]);
  const router = useRouter();
  return (
    <form
      className="hero-search-form"
      role="search"
      noValidate
      onSubmit={handleSubmit((values) => {
        router.push(
          `/discover?q=${encodeURIComponent(values.query)}&city=${encodeURIComponent(values.city)}`,
        );
      })}
    >
      <SearchInput
        {...query}
        onClear={query.value ? () => query.onChange("") : undefined}
        wrapperClassName="hero-search-query"
        maxLength={200}
        aria-label="Search food, restaurants or cravings"
        aria-invalid={!!errors.query}
        aria-describedby={errors.query ? "hero-search-error" : undefined}
        placeholder="Search food or a kitchen"
      />
      <NativeSelect
        {...register("city", {
          onChange: (event) => setCity(event.target.value),
        })}
        leadingIcon={<MapPin />}
        aria-label="Search state"
      >
        {stateOptions.map(({ value, label }) => (
          <NativeSelectOption key={value} value={value}>
            {label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <Button variant="plain" type="submit" className="button">
        Search
        <ArrowRight size={18} />
      </Button>
      {errors.query && (
        <FieldError id="hero-search-error" errors={[errors.query]} />
      )}
    </form>
  );
}
