"use client";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { searchSchema, type SearchValues } from "@/lib/form-schemas";
import { FieldError } from "@/components/ui/field";
import { useRouter } from "next/navigation";
import { ArrowRight, MapPin, Search } from "lucide-react";
import { useApp } from "@/components/providers";
export function SearchBar({ hero = false }: { hero?: boolean }) {
  const { city, setCity } = useApp();
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<SearchValues>({
    resolver: zodResolver(searchSchema),
    defaultValues: { query: "", city: city as SearchValues["city"] },
  });
  useEffect(
    () => setValue("city", city as SearchValues["city"]),
    [city, setValue],
  );
  const router = useRouter();
  return (
    <form
      className={`search-bar ${hero ? "hero-search-form" : ""}`}
      role="search"
      noValidate
      onSubmit={handleSubmit((values) => {
        router.push(
          `/discover?q=${encodeURIComponent(values.query)}&city=${values.city}`,
        );
      })}
    >
      <label className="search-input">
        <Search size={20} />
        <span className="sr-only">Search food, restaurants or cravings</span>
        <Input
          {...register("query")}
          maxLength={200}
          aria-invalid={!!errors.query}
          aria-describedby={errors.query ? "hero-search-error" : undefined}
          placeholder="Search food or a kitchen"
        />
      </label>
      <label className="search-location">
        <MapPin size={20} />
        <div>
          <NativeSelect
            {...register("city", {
              onChange: (event) => setCity(event.target.value),
            })}
            aria-label="Search city"
          >
            <NativeSelectOption>Abuja</NativeSelectOption>
            <NativeSelectOption>Lagos</NativeSelectOption>
          </NativeSelect>
        </div>
      </label>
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
