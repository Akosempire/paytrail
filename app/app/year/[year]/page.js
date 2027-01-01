import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/context";
import { can } from "@/lib/permissions";
import { loadYearReview } from "@/lib/year-review";
import { YearStory } from "@/components/year-story";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }) { return { title: `Your ${(await params).year} on Usetally` }; }

// "Your year on Usetally": an animated look back for every business
export default async function YearPage({ params }) {
  const year = Number((await params).year);
  if (!Number.isInteger(year) || year < 2025 || year > new Date().getUTCFullYear()) notFound();
  const { business, member, supabase } = await requireBusiness();
  const review = await loadYearReview({ supabase, business, year, canSeeCosts: can(member, "costs.view") });
  return <YearStory review={review} business={business.name} accent={business.brand_color || "#2E6BFF"} />;
}
