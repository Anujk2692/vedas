package com.vedas.controller;

import com.vedas.model.Chapter;
import com.vedas.model.LocalizedText;
import com.vedas.model.Veda;
import com.vedas.model.Verse;
import com.vedas.repository.ChapterRepository;
import com.vedas.repository.VedaRepository;
import com.vedas.repository.VerseRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/scriptures")
public class ScriptureImportController {

    public record VerseImportItem(
            int number,
            String sanskrit,
            String transliteration,
            String translationEn,
            String translationHi,
            String commentaryEn,
            String commentaryHi
    ) {}

    public record ChapterImportItem(
            int number,
            String titleEn,
            String titleHi,
            String overviewEn,
            String overviewHi,
            List<VerseImportItem> verses
    ) {}

    public record BookImportRequest(
            boolean removePdfLink,
            List<ChapterImportItem> chapters
    ) {}

    public record BookImportResponse(
            String slug,
            int chaptersImported,
            int versesImported,
            int totalChapters,
            long totalVerses
    ) {}

    private final VedaRepository vedaRepository;
    private final ChapterRepository chapterRepository;
    private final VerseRepository verseRepository;
    private final String webhookSecret;

    public ScriptureImportController(
            VedaRepository vedaRepository,
            ChapterRepository chapterRepository,
            VerseRepository verseRepository,
            @Value("${vedas.subscription.webhook-secret:}") String webhookSecret) {
        this.vedaRepository = vedaRepository;
        this.chapterRepository = chapterRepository;
        this.verseRepository = verseRepository;
        this.webhookSecret = webhookSecret != null ? webhookSecret.trim() : "";
    }

    @PostMapping("/{slug}/import")
    @Transactional
    public BookImportResponse importBook(
            @PathVariable String slug,
            @RequestHeader(value = "X-Webhook-Secret", required = false) String secret,
            @RequestBody BookImportRequest request) {
        if (!webhookSecret.isBlank() && !webhookSecret.equals(secret)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid import secret");
        }
        Veda veda = vedaRepository.findBySlug(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scripture not found: " + slug));

        int chCount = 0;
        int vCount = 0;
        if (request.chapters() != null) {
            for (ChapterImportItem chItem : request.chapters()) {
                Chapter ch = chapterRepository.findByVedaIdAndNumber(veda.getId(), chItem.number())
                        .orElseGet(Chapter::new);
                ch.setVedaId(veda.getId());
                ch.setNumber(chItem.number());
                ch.setTitles(List.of(
                        new LocalizedText("en", nonBlank(chItem.titleEn(), "Chapter " + chItem.number())),
                        new LocalizedText("hi", nonBlank(chItem.titleHi(), "अध्याय " + chItem.number()))
                ));
                ch.setOverviews(List.of(
                        new LocalizedText("en", nonBlank(chItem.overviewEn(), "")),
                        new LocalizedText("hi", nonBlank(chItem.overviewHi(), ""))
                ));
                int verseTotal = chItem.verses() != null ? chItem.verses().size() : 0;
                ch.setVerseCount(verseTotal);
                ch = chapterRepository.save(ch);
                chCount++;

                if (chItem.verses() != null) {
                    List<Verse> existing = verseRepository.findByChapterIdOrderByNumberAsc(ch.getId());
                    java.util.Map<Integer, Verse> byNum = new java.util.HashMap<>();
                    for (Verse ev : existing) {
                        byNum.put(ev.getNumber(), ev);
                    }
                    List<Verse> batch = new ArrayList<>(chItem.verses().size());
                    for (VerseImportItem vItem : chItem.verses()) {
                        Verse v = byNum.getOrDefault(vItem.number(), new Verse());
                        v.setVedaId(veda.getId());
                        v.setChapterId(ch.getId());
                        v.setNumber(vItem.number());
                        v.setSanskrit(nonBlank(vItem.sanskrit(), ""));
                        v.setTransliteration(nonBlank(vItem.transliteration(), ""));
                        v.setTranslations(List.of(
                                new LocalizedText("en", nonBlank(vItem.translationEn(), nonBlank(vItem.sanskrit(), ""))),
                                new LocalizedText("hi", nonBlank(vItem.translationHi(), nonBlank(vItem.sanskrit(), "")))
                        ));
                        v.setCommentaries(List.of(
                                new LocalizedText("en", nonBlank(vItem.commentaryEn(), "")),
                                new LocalizedText("hi", nonBlank(vItem.commentaryHi(), ""))
                        ));
                        batch.add(v);
                        vCount++;
                    }
                    verseRepository.saveAll(batch);
                }
            }
        }

        int totalCh = chapterRepository.findByVedaIdOrderByNumberAsc(veda.getId()).size();
        long totalV = verseRepository.countByVedaId(veda.getId());
        veda.setChapterCount(totalCh);
        veda.setVerseCount((int) totalV);
        if (request.removePdfLink()) {
            veda.setPdfUrl("");
        }
        vedaRepository.save(veda);

        return new BookImportResponse(slug, chCount, vCount, totalCh, totalV);
    }

    private static String nonBlank(String val, String fallback) {
        return val != null && !val.isBlank() ? val.trim() : fallback;
    }
}
