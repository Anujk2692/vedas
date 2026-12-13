package com.vedas.controller;

import com.vedas.model.Veda;
import com.vedas.repository.VedaRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class SeoController {

    private final VedaRepository vedaRepository;
    private final String domain;
    private final String adsenseClientId;

    public SeoController(
            VedaRepository vedaRepository,
            @Value("${vedas.domain:sanatan.cosmoshub.in}") String domain,
            @Value("${vedas.adsense.client-id:}") String adsenseClientId) {
        this.vedaRepository = vedaRepository;
        this.domain = domain.trim();
        this.adsenseClientId = adsenseClientId != null ? adsenseClientId.trim() : "";
    }

    @GetMapping(value = "/robots.txt", produces = MediaType.TEXT_PLAIN_VALUE)
    public String robotsTxt() {
        return """
                User-agent: *
                Allow: /
                Disallow: /login
                Disallow: /signup

                Sitemap: https://%s/sitemap.xml
                """.formatted(domain);
    }

    @GetMapping(value = "/ads.txt", produces = MediaType.TEXT_PLAIN_VALUE)
    public String adsTxt() {
        if (adsenseClientId.isBlank()) {
            return "# Google AdSense publisher ID not configured yet.\n";
        }
        String pubId = adsenseClientId.startsWith("ca-") ? adsenseClientId.substring(3) : adsenseClientId;
        return "google.com, " + pubId + ", DIRECT, f08c47fec0942fa0\n";
    }

    @GetMapping(value = "/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
    public String sitemapXml() {
        String base = "https://" + domain;
        List<String> staticPaths = List.of(
                "/",
                "/scriptures",
                "/gyan",
                "/clarity",
                "/aartis",
                "/chalisas",
                "/bhajans",
                "/culture",
                "/panchang-muhurat",
                "/quiz",
                "/about",
                "/privacy-policy",
                "/terms",
                "/contact"
        );

        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        sb.append("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");

        for (String path : staticPaths) {
            sb.append("  <url><loc>").append(base).append(path).append("</loc><changefreq>weekly</changefreq></url>\n");
        }
        for (Veda v : vedaRepository.findByActiveTrueOrderByOrderAsc()) {
            sb.append("  <url><loc>").append(base).append("/scriptures/").append(v.getSlug())
              .append("</loc><changefreq>weekly</changefreq></url>\n");
        }

        sb.append("</urlset>\n");
        return sb.toString();
    }
}
