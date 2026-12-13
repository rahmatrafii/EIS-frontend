import { API } from "@/constants/api-endpoints";
import type { ExhibitCatalogItem } from "@/types/exhibit.types";
import { apiRequest } from "./api";

export function getExhibitCatalog(signal?: AbortSignal) {
  return apiRequest<{ items: ExhibitCatalogItem[] }>(API.exhibits, { signal });
}
