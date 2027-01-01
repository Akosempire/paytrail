import { redirect } from "next/navigation";
import { reviewYear } from "@/lib/year-review-core";

export const dynamic = "force-dynamic";
export default function YearIndex() { redirect(`/app/year/${reviewYear()}`); }
