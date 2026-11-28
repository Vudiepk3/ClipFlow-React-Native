export type MediaType = 'VIDEO' | 'PHOTO';
export type MediaFilter = 'ALL' | 'VIDEO' | 'PHOTO';

export interface MediaItem {
  id: string;
  uri: string;
  name: string;
  type: MediaType;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  durationMs: number;
  addedAt: number;
  needsNormalization: boolean;
}

export interface LibraryEntry {
  id: string;
  uri: string;
  name: string;
  type: MediaType;
  mimeType: string;
  sizeBytes: number;
  alreadyAdded: boolean;
}
