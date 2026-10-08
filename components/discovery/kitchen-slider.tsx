"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { Button } from "@/components/ui/button";
import { Photo } from "@/components/ui/common";
import { businesses } from "@/data/catalog";

const kitchens = ["ravins-place", "mama-t", "suya", "green"].map((id) =>
  businesses.find((business) => business.id === id)!,
);
const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(listener: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
function subscribeVisibility(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}

export function KitchenSlider() {
  const [api, setApi] = useState<CarouselApi>();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(true);
  const reducedMotion = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(motionQuery).matches,
    () => true,
  );
  const visible = useSyncExternalStore(
    subscribeVisibility,
    () => !document.hidden,
    () => true,
  );
  const rotating = !paused && !reducedMotion;

  useEffect(() => {
    if (!api) return;
    const select = () => setActive(api.selectedScrollSnap());
    const stop = () => setPaused(true);
    api.on("select", select).on("reInit", select).on("pointerDown", stop);
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.25 },
    );
    observer.observe(api.rootNode());
    return () => {
      api.off("select", select).off("reInit", select).off("pointerDown", stop);
      observer.disconnect();
    };
  }, [api]);

  useEffect(() => {
    if (!api || !rotating || hovered || !visible || !inView) return;
    const timer = window.setInterval(() => api.scrollNext(), 7000);
    return () => window.clearInterval(timer);
  }, [api, rotating, hovered, visible, inView]);

  function move(direction: "previous" | "next") {
    setPaused(true);
    if (direction === "previous") api?.scrollPrev(reducedMotion);
    else api?.scrollNext(reducedMotion);
  }

  return (
    <Carousel
      className="kitchen-slider"
      aria-label="Featured kitchens"
      opts={{ loop: true, watchFocus: false, duration: reducedMotion ? 0 : 30 }}
      setApi={setApi}
      onKeyDownCapture={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? "previous" : "next");
        }
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={(event) => {
        if (!(event.target as HTMLElement).closest("[data-rotation-control]"))
          setPaused(true);
      }}
    >
      <div className="hero-visual kitchen-slider-image">
        <CarouselContent className="kitchen-slides">
          {kitchens.map((kitchen, index) => (
            <CarouselItem
              key={kitchen.id}
              className="kitchen-slide"
              aria-label={`${index + 1} of ${kitchens.length}: ${kitchen.name}`}
              aria-hidden={index !== active}
              inert={index !== active}
            >
              <Photo
                name={kitchen.image}
                alt={
                  kitchen.listing
                    ? "The dining room at Ravins Place in Wuye, Abuja"
                    : `Food inspiration from ${kitchen.name}`
                }
                className="hero-photo"
                priority={index === 0}
                sizes="(max-width: 760px) 100vw, 50vw"
              />
              <Link
                className="photo-caption kitchen-caption"
                href={`/business/${kitchen.slug}`}
                aria-label={`Discover ${kitchen.name}`}
              >
                <div>
                  <h3>{kitchen.name}</h3>
                  <p>
                    {kitchen.location}, {kitchen.city}
                  </p>
                </div>
                <span className="kitchen-caption-arrow">
                  <ArrowUpRight size={23} />
                </span>
              </Link>
            </CarouselItem>
          ))}
        </CarouselContent>
      </div>
      <div className="kitchen-slider-toolbar">
        <div
          className="kitchen-slider-controls"
          aria-label="Kitchen slideshow controls"
        >
          <Button
            variant="plain"
            className="icon-button"
            disabled={!api}
            aria-label="Previous kitchen"
            onClick={() => move("previous")}
          >
            <ArrowLeft size={19} />
          </Button>
          {!reducedMotion && (
            <Button
              variant="plain"
              className="icon-button"
              disabled={!api}
              data-rotation-control
              aria-label={
                paused ? "Start slide rotation" : "Pause slide rotation"
              }
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={17} /> : <Pause size={17} />}
            </Button>
          )}
          <Button
            variant="plain"
            className="icon-button"
            disabled={!api}
            aria-label="Next kitchen"
            onClick={() => move("next")}
          >
            <ArrowRight size={19} />
          </Button>
        </div>
      </div>
      <span
        className="sr-only"
        role="status"
        aria-live={rotating ? "off" : "polite"}
        aria-atomic="true"
      >
        Kitchen {active + 1} of {kitchens.length}: {kitchens[active].name}
      </span>
    </Carousel>
  );
}
