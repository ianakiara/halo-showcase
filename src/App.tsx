import { VIDEO_CONFIG } from "./config/videos";

/**
 * Lovable React entrypoint for the Halo Competition Showcase.
 *
 * The reviewed static showcase home page renders directly in index.html at `/`,
 * and all 13 track studies, the CPU atlas, the blog, and the technical reports
 * are served unchanged from `public/` under their existing relative paths.
 *
 * Tomorrow, interactive Lovable UI additions (filters, result verifier widgets,
 * or shareable comparison drawers) can mount here without disturbing any static page.
 */
export function App(): null {
  void VIDEO_CONFIG;
  return null;
}

export default App;
