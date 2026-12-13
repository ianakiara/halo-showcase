import rawConfig from "../../public/video-config.json";

export interface VideoEntry {
  url: string;
  bytes: number;
  track: string;
  poster: string;
}

export interface VideoConfig {
  comment?: string;
  baseUrl: string;
  videos: Record<string, VideoEntry>;
}

export const VIDEO_CONFIG: VideoConfig = rawConfig as VideoConfig;

export function resolveVideoUrl(canonicalPath: string): string {
  const clean = canonicalPath.replace(/^\/+/, "");
  const entry = VIDEO_CONFIG.videos[clean];
  if (entry?.url) {
    return entry.url;
  }
  if (VIDEO_CONFIG.baseUrl) {
    return `${VIDEO_CONFIG.baseUrl.replace(/\/+$/, "")}/${clean}`;
  }
  return `/${clean}`;
}
