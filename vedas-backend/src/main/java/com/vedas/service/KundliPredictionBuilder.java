package com.vedas.service;

import com.vedas.dto.JyotishProDtos.*;

import java.util.*;

/**
 * Deterministic Vedic Jyotish prediction engine that derives yogas,
 * house-lordship readings, Mahadasha forecasts, and Ashtakoot Milan
 * compatibility analyses from computed D1/D9 planetary placements.
 */
final class KundliPredictionBuilder {

    private static final String[] SIGNS_EN = {
            "Aries (Mesha)", "Taurus (Vrishabha)", "Gemini (Mithuna)", "Cancer (Karka)",
            "Leo (Simha)", "Virgo (Kanya)", "Libra (Tula)", "Scorpio (Vrishchika)",
            "Sagittarius (Dhanu)", "Capricorn (Makara)", "Aquarius (Kumbha)", "Pisces (Meena)"
    };

    private static final String[] SIGN_LORDS = {
            "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
            "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"
    };

    private static final String[] LAGNA_TRAITS = {
            "courageous, pioneering, action-oriented, and quick to take initiative",
            "steady, artistic, comfort-loving, and financially grounded",
            "curious, communicative, adaptable, and intellectually sharp",
            "empathetic, intuitive, family-centered, and emotionally protective",
            "dignified, expressive, leadership-driven, and generous",
            "analytical, detail-oriented, practical, and service-minded",
            "diplomatic, balanced, relationship-focused, and aesthetically refined",
            "intense, perceptive, resilient, and drawn to deep transformation",
            "philosophical, optimistic, dharma-oriented, and truth-seeking",
            "disciplined, ambitious, patient, and built for steady long-term rise",
            "independent, humanitarian, inventive, and socially conscious",
            "compassionate, imaginative, spiritual, and deeply intuitive"
    };

    private static final Map<String, String[]> LUCKY_BY_LORD = Map.of(
            "Sun", new String[]{"Ruby / Saffron Gold", "Sunday", "Ruby (Manik)", "1, 10, 19"},
            "Moon", new String[]{"Pearl White / Silver", "Monday", "Pearl (Moti)", "2, 11, 20"},
            "Mars", new String[]{"Coral Red / Terracotta", "Tuesday", "Red Coral (Moonga)", "9, 18, 27"},
            "Mercury", new String[]{"Emerald Green", "Wednesday", "Emerald (Panna)", "5, 14, 23"},
            "Jupiter", new String[]{"Turmeric Yellow / Gold", "Thursday", "Yellow Sapphire (Pukhraj)", "3, 12, 21"},
            "Venus", new String[]{"Cream / Diamond White", "Friday", "Diamond / Opal", "6, 15, 24"},
            "Saturn", new String[]{"Royal Blue / Indigo", "Saturday", "Blue Sapphire (Neelam)", "8, 17, 26"}
    );

    private KundliPredictionBuilder() {}

    static KundliPredictions buildKundliPredictions(
            String name,
            int lagnaSignIdx,
            String lagnaNavamsaSign,
            int moonSignIdx,
            String nakshatra,
            int pada,
            boolean manglik,
            List<PlanetPosition> planets,
            List<DashaPeriod> dashas) {

        Map<String, PlanetPosition> byName = new HashMap<>();
        Map<Integer, List<PlanetPosition>> byHouse = new HashMap<>();
        for (PlanetPosition p : planets) {
            byName.put(p.planet(), p);
            byHouse.computeIfAbsent(p.house(), k -> new ArrayList<>()).add(p);
        }

        String lagnaLordName = SIGN_LORDS[lagnaSignIdx];
        PlanetPosition lagnaLord = byName.get(lagnaLordName);
        PlanetPosition sun = byName.get("Sun");
        PlanetPosition moon = byName.get("Moon");
        PlanetPosition mars = byName.get("Mars");
        PlanetPosition mercury = byName.get("Mercury");
        PlanetPosition jupiter = byName.get("Jupiter");
        PlanetPosition venus = byName.get("Venus");
        PlanetPosition saturn = byName.get("Saturn");

        List<String> yogas = detectYogas(lagnaSignIdx, lagnaLord, moon, sun, mars, mercury, jupiter, venus, saturn, byName);

        String tenthLordName = SIGN_LORDS[(lagnaSignIdx + 9) % 12];
        PlanetPosition tenthLord = byName.get(tenthLordName);
        String secondLordName = SIGN_LORDS[(lagnaSignIdx + 1) % 12];
        PlanetPosition secondLord = byName.get(secondLordName);
        String eleventhLordName = SIGN_LORDS[(lagnaSignIdx + 10) % 12];
        PlanetPosition eleventhLord = byName.get(eleventhLordName);
        String seventhLordName = SIGN_LORDS[(lagnaSignIdx + 6) % 12];
        PlanetPosition seventhLord = byName.get(seventhLordName);

        String tenthOccupants = describeOccupants(byHouse.getOrDefault(10, List.of()));
        String seventhOccupants = describeOccupants(byHouse.getOrDefault(7, List.of()));
        String firstOccupants = describeOccupants(byHouse.getOrDefault(1, List.of()));

        String[] lucky = LUCKY_BY_LORD.getOrDefault(lagnaLordName, new String[]{"Saffron", "Thursday", "Yellow Sapphire", "3, 9"});

        String overview = String.format(
                "%s is born under %s Lagna (Ascendant Lord: %s in House %d, %s) with Moon in %s (%s Nakshatra, Pada %d). " +
                "This combination blends a %s temperament with %s.",
                name, SIGNS_EN[lagnaSignIdx], lagnaLordName, lagnaLord.house(), dignityLabel(lagnaLord),
                SIGNS_EN[moonSignIdx], nakshatra, pada,
                LAGNA_TRAITS[lagnaSignIdx],
                yogas.isEmpty() ? "steady karmic growth through self-effort" : yogas.get(0));

        List<PredictionSection> sections = new ArrayList<>();

        sections.add(new PredictionSection(
                "personality",
                "Personality, Mind & Core Nature",
                "व्यक्तित्व, मन और स्वभाव",
                SIGNS_EN[lagnaSignIdx] + " Lagna · " + nakshatra + " Nakshatra (Pada " + pada + ")",
                String.format(
                        "With %s rising in the 1st house (%s) and Lagna Lord %s placed in House %d (%s, %s), %s is naturally %s. " +
                        "Moon in %s (%s, House %d) governs emotional responses—making the mind intuitive, observant, and responsive to recognition and family harmony.",
                        SIGNS_EN[lagnaSignIdx], firstOccupants, lagnaLordName, lagnaLord.house(),
                        lagnaLord.sign(), dignityLabel(lagnaLord), name, LAGNA_TRAITS[lagnaSignIdx],
                        moon.sign(), nakshatra, moon.house())
        ));

        sections.add(new PredictionSection(
                "career",
                "Career, Profession & Education",
                "करियर, व्यवसाय और शिक्षा",
                "10th Lord " + tenthLordName + " in House " + tenthLord.house() + " (" + tenthLord.sign() + ")",
                String.format(
                        "The 10th house of karma and profession falls in %s, ruled by %s, which sits in House %d (%s, %s). " +
                        "Planets in the 10th house: %s. Mercury in House %d (%s) and Jupiter in House %d (%s) %s. " +
                        "Roles involving %s suit this chart well, especially during %s-linked periods.",
                        SIGNS_EN[(lagnaSignIdx + 9) % 12], tenthLordName, tenthLord.house(), tenthLord.sign(), dignityLabel(tenthLord),
                        tenthOccupants,
                        mercury.house(), mercury.sign(), jupiter.house(), jupiter.sign(),
                        isStrong(mercury) || isStrong(jupiter)
                                ? "strongly support analytical learning, advisory skills, and structured advancement"
                                : "reward consistent upskilling, mentorship, and disciplined execution",
                        careerDomainHint(tenthLordName, mercury, saturn), tenthLordName)
        ));

        sections.add(new PredictionSection(
                "wealth",
                "Wealth, Savings & Financial Growth",
                "धन, संचय और आर्थिक उन्नति",
                "2nd Lord " + secondLordName + " (House " + secondLord.house() + ") · 11th Lord " + eleventhLordName + " (House " + eleventhLord.house() + ")",
                String.format(
                        "Accumulated wealth is governed by 2nd Lord %s in House %d (%s) while gains and income flow through 11th Lord %s in House %d (%s). " +
                        "Jupiter in House %d (%s) acts as the natural significator of prosperity. %s",
                        secondLordName, secondLord.house(), dignityLabel(secondLord),
                        eleventhLordName, eleventhLord.house(), dignityLabel(eleventhLord),
                        jupiter.house(), dignityLabel(jupiter),
                        isKendraOrTrikona(secondLord.house()) || isKendraOrTrikona(eleventhLord.house())
                                ? "Placement of wealth lords in Kendra/Trikona houses favors steady asset creation and multiple income streams over time."
                                : "Financial growth improves noticeably after age 28–32 through disciplined budgeting and long-term investments.")
        ));

        sections.add(new PredictionSection(
                "marriage",
                "Marriage, Relationships & D9 Navamsa",
                "विवाह, संबंध और नवमांश बल",
                "7th Lord " + seventhLordName + " in House " + seventhLord.house() + " · D9 Lagna: " + lagnaNavamsaSign,
                String.format(
                        "The 7th house of partnership is %s, ruled by %s in House %d (%s, %s). Planets in 7th: %s. " +
                        "Venus (significator of harmony) is in House %d (%s, D9: %s). " +
                        "%s In D9 Navamsa, Lagna falls in %s, indicating %s.",
                        SIGNS_EN[(lagnaSignIdx + 6) % 12], seventhLordName, seventhLord.house(), seventhLord.sign(), dignityLabel(seventhLord),
                        seventhOccupants,
                        venus.house(), venus.sign(), venus.navamsaSign(),
                        manglik
                                ? "Manglik Dosha is present (Mars in House " + mars.house() + "), so matching with a compatible or Manglik chart and practicing patience in communication is advised."
                                : "Chart is Non-Manglik, supporting smoother marital temperament when Moon & Nakshatra match well.",
                        lagnaNavamsaSign,
                        isStrong(venus) || isStrong(seventhLord)
                                ? "maturing companionship and mutual respect after marriage"
                                : "growth through mutual understanding and shared spiritual values")
        ));

        sections.add(new PredictionSection(
                "health",
                "Health, Vitality & Stress Balance",
                "स्वास्थ्य, ऊर्जा और जीवनशक्ति",
                "Lagna Lord " + lagnaLordName + " (" + dignityLabel(lagnaLord) + ") · Sun House " + sun.house(),
                String.format(
                        "Physical vitality rests on Lagna Lord %s in House %d and Sun in House %d (%s). " +
                        "Mental resilience is tied to Moon in %s (House %d). Maintain regular sleep, hydration, and pranayama—especially " +
                        "protecting areas linked to %s and avoiding overexertion during Saturn/Rahu transits.",
                        lagnaLordName, lagnaLord.house(), sun.house(), sun.sign(),
                        moon.sign(), moon.house(),
                        healthFocusHint(lagnaSignIdx))
        ));

        DashaPeriod activeDasha = dashas.stream().filter(DashaPeriod::current).findFirst().orElse(dashas.get(0));
        PlanetPosition dashaPlanet = byName.get(activeDasha.planet());
        sections.add(new PredictionSection(
                "dasha",
                "Current Vimshottari Mahadasha: " + activeDasha.planet(),
                "वर्तमान महादशा फल: " + activeDasha.planet(),
                activeDasha.startDate() + " → " + activeDasha.endDate() + " (" + activeDasha.years() + " yrs)",
                String.format(
                        "You are currently running %s Mahadasha (%s to %s). In your birth chart, %s is placed in House %d (%s, %s; KP Sub-Lord: %s; D9: %s). " +
                        "%s",
                        activeDasha.planet(), activeDasha.startDate(), activeDasha.endDate(),
                        activeDasha.planet(), dashaPlanet.house(), dashaPlanet.sign(), dignityLabel(dashaPlanet),
                        dashaPlanet.subLord(), dashaPlanet.navamsaSign(),
                        dashaEffectHint(activeDasha.planet(), dashaPlanet))
        ));

        return new KundliPredictions(overview, lucky[0], lucky[1], lucky[2], lucky[3], yogas, sections);
    }

    static MilanPredictions buildMilanPredictions(
            KundliResponse boy,
            KundliResponse girl,
            double totalScore,
            List<KootaScore> kootas) {

        Map<String, KootaScore> byKoota = new HashMap<>();
        for (KootaScore k : kootas) byKoota.put(k.name(), k);

        String manglikAnalysis;
        if (boy.manglik() && girl.manglik()) {
            manglikAnalysis = "Mutual Manglik Cancellation: Both Boy and Girl are Manglik, which traditionally neutralizes Manglik Dosha and balances Martian energy.";
        } else if (!boy.manglik() && !girl.manglik()) {
            manglikAnalysis = "Clean Mangal Alignment: Neither chart has Manglik Dosha. Mars placements do not create marital friction.";
        } else {
            String who = boy.manglik() ? "Boy" : "Girl";
            PlanetPosition mars = (boy.manglik() ? boy : girl).planets().stream()
                    .filter(p -> "Mars".equals(p.planet())).findFirst().orElse(null);
            boolean mitigated = mars != null && isStrong(mars);
            manglikAnalysis = String.format(
                    "Partial Manglik Dosha (%s is Manglik — %s). %s",
                    who, (boy.manglik() ? boy.manglikReason() : girl.manglikReason()),
                    mitigated
                            ? "However, Mars is strong in its own/exalted sign, which significantly reduces dosha intensity."
                            : "Standard Mangal Shanti / Kumbh Vivah or Navagraha puja and conscious communication are recommended.");
        }

        double nadiScore = byKoota.containsKey("Nadi") ? byKoota.get("Nadi").obtained() : 0;
        double bhakootScore = byKoota.containsKey("Bhakoot") ? byKoota.get("Bhakoot").obtained() : 0;
        double maitriScore = byKoota.containsKey("Graha Maitri") ? byKoota.get("Graha Maitri").obtained() : 0;

        List<String> doshas = new ArrayList<>();
        if (nadiScore == 0) {
            doshas.add(boy.moonSign().equals(girl.moonSign())
                    ? "Nadi Dosha present (same Nadi); partially mitigated if Nakshatra padas differ, otherwise Nadi Nivarana puja is advised."
                    : "Nadi Dosha present (same Nadi, different Rashis — partial natural mitigation, health/progeny check advised).");
        }
        if (bhakootScore == 0) {
            doshas.add(maitriScore >= 4.0
                    ? "Bhakoot Dosha present (0/7), largely cancelled by strong Graha Maitri (" + maitriScore + "/5) between Moon sign lords."
                    : "Bhakoot Dosha present (0/7) — deliberate financial planning and family harmony efforts recommended.");
        }
        String doshaAnalysis = doshas.isEmpty()
                ? "No major Nadi or Bhakoot Dosha detected. Both Nadi (" + nadiScore + "/8) and Bhakoot (" + bhakootScore + "/7) support healthy progeny and family prosperity."
                : String.join(" ", doshas);

        String overallSummary = String.format(
                "Ashtakoot Milan scores %.1f / 36.0 between %s (%s, %s) and %s (%s, %s). %s",
                totalScore,
                boy.name(), boy.moonSign(), boy.nakshatra(),
                girl.name(), girl.moonSign(), girl.nakshatra(),
                totalScore >= 28 ? "This is an auspicious, well-balanced match across mental, emotional, and family dimensions."
                        : totalScore >= 21 ? "This is a solid, compatible match with good long-term partnership potential."
                        : totalScore >= 18 ? "Average compatibility—marriage can succeed well with mutual understanding and targeted remedies."
                        : "Below-threshold Ashtakoot score—detailed synastry of 7th house, D9 Navamsa, and remedies is strongly advised.");

        List<PredictionSection> sections = List.of(
                new PredictionSection(
                        "mental",
                        "Mental & Temperament Compatibility",
                        "मानसिक और स्वभाव सामंजस्य",
                        String.format("Graha Maitri: %.1f/5 · Gana: %.1f/6 · Varna: %.1f/1",
                                maitriScore,
                                byKoota.get("Gana").obtained(),
                                byKoota.get("Varna").obtained()),
                        maitriScore >= 4 && byKoota.get("Gana").obtained() >= 5
                                ? "Strong friendship between Moon lords and matching Gana indicate natural communication, shared values, and low day-to-day ego friction."
                                : "Differences in temperament or pace may arise occasionally; active listening and respecting each other's space keep harmony intact."
                ),
                new PredictionSection(
                        "bonding",
                        "Emotional, Attraction & Destiny",
                        "भावनात्मक जुड़ाव और भाग्य",
                        String.format("Vashya: %.1f/2 · Yoni: %.1f/4 · Tara: %.1f/3",
                                byKoota.get("Vashya").obtained(),
                                byKoota.get("Yoni").obtained(),
                                byKoota.get("Tara").obtained()),
                        "Mutual affection, physical compatibility, and post-marriage fortune alignment are measured by Vashya, Yoni, and Tara. " +
                        (byKoota.get("Tara").obtained() >= 1.5
                                ? "Tara alignment supports mutual luck and steady progress after marriage."
                                : "Tara score suggests patience and joint spiritual routines during early marriage years.")
                ),
                new PredictionSection(
                        "prosperity",
                        "Family, Health & Longevity",
                        "परिवार, स्वास्थ्य और संतान सुख",
                        String.format("Bhakoot: %.1f/7 · Nadi: %.1f/8", bhakootScore, nadiScore),
                        doshaAnalysis + " Also review both partners' 7th house and D9 Navamsa charts side by side above for complete confirmation."
                )
        );

        return new MilanPredictions(overallSummary, manglikAnalysis, doshaAnalysis, sections);
    }

    private static List<String> detectYogas(
            int lagnaSignIdx, PlanetPosition lagnaLord,
            PlanetPosition moon, PlanetPosition sun, PlanetPosition mars,
            PlanetPosition mercury, PlanetPosition jupiter, PlanetPosition venus,
            PlanetPosition saturn, Map<String, PlanetPosition> byName) {

        List<String> yogas = new ArrayList<>();
        int moonHouse = moon.house();
        int jupFromMoon = ((jupiter.house() - moonHouse + 12) % 12) + 1;
        if (Set.of(1, 4, 7, 10).contains(jupFromMoon)) {
            yogas.add("Gajakesari Yoga (Jupiter in Kendra from Moon — wisdom, respect & steady rise)");
        }
        if (sun.house() == mercury.house()) {
            yogas.add("Budhaditya Yoga (Sun + Mercury conjunction — sharp intellect & articulation)");
        }
        int marsFromMoon = ((mars.house() - moonHouse + 12) % 12) + 1;
        if (marsFromMoon == 1 || marsFromMoon == 7) {
            yogas.add("Chandra-Mangal Yoga (Moon–Mars link — drive, enterprise & financial initiative)");
        }
        if (isKendra(mars.house()) && isStrong(mars)) yogas.add("Ruchaka Mahapurusha Yoga (Strong Mars in Kendra)");
        if (isKendra(mercury.house()) && isStrong(mercury)) yogas.add("Bhadra Mahapurusha Yoga (Strong Mercury in Kendra)");
        if (isKendra(jupiter.house()) && isStrong(jupiter)) yogas.add("Hamsa Mahapurusha Yoga (Strong Jupiter in Kendra)");
        if (isKendra(venus.house()) && isStrong(venus)) yogas.add("Malavya Mahapurusha Yoga (Strong Venus in Kendra)");
        if (isKendra(saturn.house()) && isStrong(saturn)) yogas.add("Shasha Mahapurusha Yoga (Strong Saturn in Kendra)");

        if (isKendraOrTrikona(lagnaLord.house())) {
            yogas.add("Lagna-Bala Yoga (Ascendant Lord in House " + lagnaLord.house() + " — strong self-direction)");
        }
        return yogas;
    }

    private static boolean isKendra(int house) {
        return house == 1 || house == 4 || house == 7 || house == 10;
    }

    private static boolean isKendraOrTrikona(int house) {
        return isKendra(house) || house == 5 || house == 9;
    }

    private static boolean isStrong(PlanetPosition p) {
        String label = dignityLabel(p);
        return label.equals("Exalted") || label.equals("Own Sign");
    }

    private static String dignityLabel(PlanetPosition p) {
        String pl = p.planet();
        String s = p.sign();
        if (("Sun".equals(pl) && s.startsWith("Aries"))
                || ("Moon".equals(pl) && s.startsWith("Taurus"))
                || ("Mars".equals(pl) && s.startsWith("Capricorn"))
                || ("Mercury".equals(pl) && s.startsWith("Virgo"))
                || ("Jupiter".equals(pl) && s.startsWith("Cancer"))
                || ("Venus".equals(pl) && s.startsWith("Pisces"))
                || ("Saturn".equals(pl) && s.startsWith("Libra"))) {
            return "Exalted";
        }
        if (("Sun".equals(pl) && s.startsWith("Libra"))
                || ("Moon".equals(pl) && s.startsWith("Scorpio"))
                || ("Mars".equals(pl) && s.startsWith("Cancer"))
                || ("Mercury".equals(pl) && s.startsWith("Pisces"))
                || ("Jupiter".equals(pl) && s.startsWith("Capricorn"))
                || ("Venus".equals(pl) && s.startsWith("Virgo"))
                || ("Saturn".equals(pl) && s.startsWith("Aries"))) {
            return "Debilitated";
        }
        if (("Sun".equals(pl) && s.startsWith("Leo"))
                || ("Moon".equals(pl) && s.startsWith("Cancer"))
                || ("Mars".equals(pl) && (s.startsWith("Aries") || s.startsWith("Scorpio")))
                || ("Mercury".equals(pl) && (s.startsWith("Gemini") || s.startsWith("Virgo")))
                || ("Jupiter".equals(pl) && (s.startsWith("Sagittarius") || s.startsWith("Pisces")))
                || ("Venus".equals(pl) && (s.startsWith("Taurus") || s.startsWith("Libra")))
                || ("Saturn".equals(pl) && (s.startsWith("Capricorn") || s.startsWith("Aquarius")))) {
            return "Own Sign";
        }
        return "Neutral / Friendly";
    }

    private static String describeOccupants(List<PlanetPosition> list) {
        if (list.isEmpty()) return "None (house acts via its lord and aspects)";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) sb.append(", ");
            PlanetPosition p = list.get(i);
            sb.append(p.planet()).append(p.retrograde() ? " (R)" : "");
        }
        return sb.toString();
    }

    private static String careerDomainHint(String tenthLord, PlanetPosition mercury, PlanetPosition saturn) {
        return switch (tenthLord) {
            case "Sun" -> "leadership, government, administration, or independent authority";
            case "Moon" -> "public service, hospitality, healthcare, counseling, or creative media";
            case "Mars" -> "engineering, defense, real estate, surgery, or technical operations";
            case "Mercury" -> "technology, finance, analytics, writing, commerce, or consulting";
            case "Jupiter" -> "education, law, advisory, finance, or spiritual/institutional leadership";
            case "Venus" -> "design, luxury, media, arts, hospitality, or client-facing ventures";
            default -> (isStrong(saturn) || isStrong(mercury))
                    ? "structured management, engineering, law, systems architecture, or long-term enterprise"
                    : "service, operations, research, and steady institutional growth";
        };
    }

    private static String healthFocusHint(int lagnaSignIdx) {
        return switch (lagnaSignIdx) {
            case 0, 4, 8 -> "headache, body heat, acidity, and blood pressure";
            case 1, 5, 9 -> "throat, digestion, joints, and metabolic balance";
            case 2, 6, 10 -> "nervous fatigue, respiratory health, and lower back";
            default -> "hydration, sleep quality, immunity, and emotional stress";
        };
    }

    private static String dashaEffectHint(String planet, PlanetPosition p) {
        String base = switch (planet) {
            case "Sun" -> "Focuses on authority, recognition, father/mentors, and career visibility.";
            case "Moon" -> "Highlights emotional fulfillment, home, travel, and public/family connections.";
            case "Mars" -> "Brings energy, property/asset action, courage, and decisive turning points.";
            case "Mercury" -> "Activates learning, business, communication, networking, and skill monetization.";
            case "Jupiter" -> "Expands wisdom, marriage/children blessings, dharma, and financial growth.";
            case "Venus" -> "Enhances relationships, comforts, artistic pursuits, and lifestyle upgrades.";
            case "Saturn" -> "Rewards discipline, hard work, real estate/career restructuring, and lasting foundations.";
            case "Rahu" -> "Accelerates ambition, unconventional opportunities, foreign/tech links, and sudden shifts.";
            default -> "Deepens spiritual insight, research, detachment from clutter, and inner clarity.";
        };
        if (isKendraOrTrikona(p.house())) {
            return base + " Because " + planet + " occupies a supportive Kendra/Trikona (House " + p.house() + "), results lean constructive and growth-oriented.";
        }
        return base + " Placed in House " + p.house() + ", this period asks for patience, steady remedies, and avoiding impulsive decisions.";
    }
}
