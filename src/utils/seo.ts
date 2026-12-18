export interface SeoMetaConfig {
  title: string;
  description: string;
  canonicalPath: string;
  schemaType?: "WebApplication" | "HowTo" | "SoftwareApplication";
  faqs?: Array<{ q: string; a: string }>;
}

export function applySeoMeta(config: SeoMetaConfig) {
  document.title = config.title;

  const setMeta = (attr: "name" | "property", key: string, content: string) => {
    let el = document.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  };

  setMeta("name", "description", config.description);
  setMeta("property", "og:title", config.title);
  setMeta("property", "og:description", config.description);
  setMeta("name", "twitter:title", config.title);
  setMeta("name", "twitter:description", config.description);

  const canonicalUrl = `${window.location.origin}${config.canonicalPath}`;
  setMeta("property", "og:url", canonicalUrl);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", canonicalUrl);

  // Update JSON-LD structured data
  const ldScript = document.getElementById("ld-json-primary");
  if (ldScript) {
    const graph: Array<Record<string, unknown>> = [
      {
        "@context": "https://schema.org",
        "@type": config.schemaType || "WebApplication",
        name: config.title,
        url: canonicalUrl,
        applicationCategory: "MultimediaApplication",
        operatingSystem: "All",
        description: config.description,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
    ];

    if (config.faqs && config.faqs.length > 0) {
      graph.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: config.faqs.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      });
    }

    ldScript.textContent = JSON.stringify(graph.length === 1 ? graph[0] : graph);
  }

  // Google Analytics page_view hook (activates automatically when gtag is loaded)
  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  if (typeof w.gtag === "function") {
    w.gtag("event", "page_view", {
      page_title: config.title,
      page_path: config.canonicalPath,
    });
  }
}
