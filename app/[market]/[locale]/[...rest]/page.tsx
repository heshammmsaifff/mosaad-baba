import { notFound } from "next/navigation";

/** Catch-all for unknown paths under a locale — renders the branded 404. */
export default function CatchAllPage() {
  notFound();
}
