import type { MetadataRoute } from "next";
import { PRIVATE_PATHS, absoluteUrl } from "@/lib/seo";

// The same in both modes: indexing itself is switched with the robots meta tag (SEO_INDEXING)
export default function robots(): MetadataRoute.Robots {
  const privatePaths = PRIVATE_PATHS.flatMap((path) => (path === "/admin" || path === "/api" ? [path] : [`/nl${path}`, `/en${path}`]));
  return {
    rules: { userAgent: "*", allow: "/", disallow: privatePaths },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
