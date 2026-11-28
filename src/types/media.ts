export type MediaType = 'VIDEO' | 'PHOTO';

export type MediaFilter = 'ALL' | 'VIDEO' | 'PHOTO';

export type AppScreen = 'home' | 'library' | 'detail' | 'platform';

export interface MediaItem {
  id: string;
  name: string;
  type: MediaType;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  durationMs: number;
  thumbnailUrl: string;
  addedAt: number;
  sourceLabel: string;
  needsNormalization: boolean;
  normalizationNote: string;
  blob?: Blob;
  staticAssetUrl?: string;
}

export interface LibraryEntry {
  id: string;
  name: string;
  type: MediaType;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  durationMs: number;
  thumbnailUrl: string;
  file: File;
  alreadyAdded: boolean;
}

export interface PreparedShareFile {
  id: string;
  originalName: string;
  outputName: string;
  file: File;
  wasNormalized: boolean;
  note: string;
  sizeBytes: number;
}
