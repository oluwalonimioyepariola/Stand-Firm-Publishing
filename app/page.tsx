import { Hero } from "@/components/home/Hero";
import { ValuesBand } from "@/components/home/ValuesBand";
import { FeaturedRelease } from "@/components/home/FeaturedRelease";
import { CatalogueGrid } from "@/components/home/CatalogueGrid";
import { MissionPaper } from "@/components/home/MissionPaper";
import { Voices } from "@/components/home/Voices";
import { ClosingCta } from "@/components/home/ClosingCta";
import { getAllBooks, getFeaturedBooks, getHeroBooks, getNewReleases } from "@/lib/queries";

export const revalidate = 300;

export default async function HomePage() {
  const [featured, newReleases, all, heroBooks] = await Promise.all([
    getFeaturedBooks(8),
    getNewReleases(3),
    getAllBooks(),
    getHeroBooks(),
  ]);

  const catalogue = all.length > 0 ? all : featured;
  const spotlight = newReleases[0] ?? featured[0] ?? null;

  return (
    <>
      <Hero books={heroBooks} />
      <ValuesBand />
      {spotlight && <FeaturedRelease book={spotlight} />}
      <CatalogueGrid books={catalogue} />
      <MissionPaper />
      <Voices />
      <ClosingCta />
    </>
  );
}
