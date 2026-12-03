import type { MetadataRoute } from "next";
import { LOCALES, SITE_URL, TOOLS } from "@/lib/i18n";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  // 首页双语条目
  for (const locale of LOCALES) {
    entries.push({
      url: `${SITE_URL}/${locale}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
      alternates: {
        languages: {
          en: `${SITE_URL}/en`,
          zh: `${SITE_URL}/zh`,
          "x-default": `${SITE_URL}/en`,
        },
      },
    });

    // 工具页双语条目
    for (const tool of TOOLS) {
      entries.push({
        url: `${SITE_URL}/${locale}/tools/${tool.slug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.9,
        alternates: {
          languages: {
            en: `${SITE_URL}/en/tools/${tool.slug}`,
            zh: `${SITE_URL}/zh/tools/${tool.slug}`,
            "x-default": `${SITE_URL}/en/tools/${tool.slug}`,
          },
        },
      });
    }

    // 法律与合规页
    for (const legalPage of ["privacy", "terms"]) {
      entries.push({
        url: `${SITE_URL}/${locale}/${legalPage}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.4,
        alternates: {
          languages: {
            en: `${SITE_URL}/en/${legalPage}`,
            zh: `${SITE_URL}/zh/${legalPage}`,
            "x-default": `${SITE_URL}/en/${legalPage}`,
          },
        },
      });
    }
  }

  return entries;
}
