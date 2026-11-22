import { isoDatePrefix, sortByDateDesc } from "@/server/formats/dates";
import { MAX_ID_CHARS, MAX_NAME_CHARS } from "@/shared/config";
import type { ArtificialAnalysisModel, ClosedReleaseEntry } from "@/shared/types";

import type { ChangelogModel } from "@/server/aa/wire";
import { dedupeBy } from "@/shared/utils";
import { aaModelPageUrl } from "@/shared/utils/models";

interface ReleaseFacts {
  id: string;
  pageSlug: string;
  model: string;
  provider: string;
  date: string;
}

function toClosedRelease(facts: ReleaseFacts, modelsBaseUrl: string): ClosedReleaseEntry | null {
  const id = facts.id.trim();
  const pageSlug = facts.pageSlug.trim();
  const model = facts.model.trim();
  const provider = facts.provider.trim();
  if (!id || !model || !provider) return null;
  if (id.length > MAX_ID_CHARS || model.length > MAX_ID_CHARS || provider.length > MAX_NAME_CHARS) return null;
  const releaseDate = isoDatePrefix(facts.date);
  if (!releaseDate) return null;
  return { id, model, provider, releaseDate, link: pageSlug ? aaModelPageUrl(modelsBaseUrl, pageSlug) : null };
}

function toClosedReleaseFromIndex(m: ArtificialAnalysisModel, modelsBaseUrl: string): ClosedReleaseEntry | null {
  return toClosedRelease(
    {
      id: m.id,
      pageSlug: m.slug,
      model: m.name,
      provider: m.model_creators?.name ?? "",
      date: m.release_date ?? "",
    },
    modelsBaseUrl,
  );
}

export function toClosedReleasesFromIndex(
  models: readonly ArtificialAnalysisModel[],
  modelsBaseUrl: string,
): ClosedReleaseEntry[] {
  const entries = models
    .map((m) => toClosedReleaseFromIndex(m, modelsBaseUrl))
    .filter((e): e is ClosedReleaseEntry => e !== null);
  const deduped = dedupeBy(entries, (e) => e.id);
  sortByDateDesc(deduped, (e) => e.releaseDate);
  return deduped;
}

export function toClosedReleases(changelog: ChangelogModel[], modelsBaseUrl: string): ClosedReleaseEntry[] {
  sortByDateDesc(changelog, (e) => e.releaseDate);
  const entries = changelog
    .map((e) =>
      toClosedRelease(
        { id: e.slug, pageSlug: e.releaseSlug, model: e.name, provider: e.creatorName, date: e.releaseDate },
        modelsBaseUrl,
      ),
    )
    .filter((entry): entry is ClosedReleaseEntry => entry !== null);
  return dedupeBy(entries, (e) => e.id);
}
