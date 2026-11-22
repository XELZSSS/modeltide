export interface HfModel {
  id?: unknown;
  author?: unknown;
  downloads?: unknown;
  likes?: unknown;
  pipeline_tag?: unknown;
  createdAt?: unknown;
  lastModified?: unknown;
  tags?: unknown;
}

export const HF_LIST_FIELDS = [
  "author",
  "downloads",
  "likes",
  "tags",
  "pipeline_tag",
  "createdAt",
  "lastModified",
] as const satisfies readonly (keyof HfModel)[];
