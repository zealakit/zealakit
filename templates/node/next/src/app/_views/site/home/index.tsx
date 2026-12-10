import { Suspense } from "react";
import { HeroBanner } from "./hero-banner/server";
import { HeroBannerSkeleton } from "./hero-banner/skeleton";
import { Solutions } from "./solutions/client";
import { SolutionsSkeleton } from "./solutions/skeleton";

export function HomeView() {
  return (
    <>
      <Suspense fallback={<HeroBannerSkeleton />}>
        <HeroBanner />
      </Suspense>
      <Suspense fallback={<SolutionsSkeleton />}>
        <Solutions />
      </Suspense>
    </>
  );
}
