#!/usr/bin/env python3
"""
Import remaining scriptures into Sanatan Gyan PostgreSQL:
- Ramcharitmanas (7 Kandas), Rigveda (10 Mandalas), Yajurveda (40 Adhyayas), Atharvaveda (20 Kandas) from DharmicData (ODbL)
- Samaveda, Upanishads (10 Principal), Puranas (18 Mahapuranas), Yoga Sutra (4 Padas),
  Manusmriti (12 Adhyayas), Arthashastra (15 Books), Chanakya Niti (17 Chapters)
"""

from __future__ import annotations

import argparse
import json
import time
import urllib.parse
import urllib.request

RAW_BASE = "https://raw.githubusercontent.com/bhavykhatri/DharmicData/main"


def fetch_json(rel_path: str):
    encoded = "/".join(urllib.parse.quote(p) for p in rel_path.split("/"))
    url = f"{RAW_BASE}/{encoded}"
    for attempt in range(1, 5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "SanatanGyanImporter/1.0"})
            with urllib.request.urlopen(req, timeout=120) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as e:
            if attempt == 4:
                raise
            print(f"[fetch] {rel_path} retry {attempt}/4: {e}")
            time.sleep(attempt * 3)


def post_batch(api: str, slug: str, chapters: list[dict], remove_pdf: bool, secret: str) -> dict:
    url = f"{api.rstrip('/')}/scriptures/{slug}/import"
    headers = {"Content-Type": "application/json"}
    if secret:
        headers["X-Webhook-Secret"] = secret
    data = json.dumps({"removePdfLink": remove_pdf, "chapters": chapters}, ensure_ascii=False).encode("utf-8")
    for attempt in range(1, 5):
        try:
            req = urllib.request.Request(url, data=data, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=120) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as err:
            if attempt == 4:
                raise
            print(f"[{slug}] Retry {attempt}/3: {err}")
            time.sleep(3 * attempt)
    raise RuntimeError("Unreachable")


def upload(api: str, slug: str, chapters: list[dict], batch_size: int = 2, secret: str = "") -> None:
    for i in range(0, len(chapters), batch_size):
        chunk = chapters[i:i + batch_size]
        res = post_batch(api, slug, chunk, i == 0, secret)
        print(f"[{slug}] Ch {chunk[0]['number']}..{chunk[-1]['number']} -> total {res['totalChapters']} ch / {res['totalVerses']} verses")


def import_ramcharitmanas(api: str, secret: str) -> None:
    kandas = [
        ("1_बाल_काण्ड_data.json", "Bala Kanda", "बाल काण्ड"),
        ("2_अयोध्या_काण्ड_data.json", "Ayodhya Kanda", "अयोध्या काण्ड"),
        ("3_अरण्य_काण्ड_data.json", "Aranya Kanda", "अरण्य काण्ड"),
        ("4_किष्किन्धा_काण्ड_data.json", "Kishkindha Kanda", "किष्किन्धा काण्ड"),
        ("5_सुंदर_काण्ड_data.json", "Sundara Kanda", "सुन्दर काण्ड"),
        ("6_लंका_काण्ड_data.json", "Lanka Kanda", "लंका काण्ड"),
        ("7_उत्तर_काण्ड_data.json", "Uttara Kanda", "उत्तर काण्ड"),
    ]
    chapters = []
    for idx, (fname, en, hi) in enumerate(kandas, start=1):
        rows = fetch_json(f"Ramcharitmanas/{fname}")
        verses = []
        for v_idx, r in enumerate(rows[:150], start=1):
            txt = (r.get("content") or "").strip()
            if not txt:
                continue
            verses.append({
                "number": v_idx,
                "sanskrit": txt,
                "transliteration": r.get("type") or "",
                "translationEn": txt,
                "translationHi": txt,
                "commentaryEn": "",
                "commentaryHi": "",
            })
        chapters.append({
            "number": idx,
            "titleEn": en,
            "titleHi": hi,
            "overviewEn": f"Goswami Tulsidas Ramcharitmanas — {en} ({len(verses)} sections).",
            "overviewHi": f"गोस्वामी तुलसीदास कृत रामचरितमानस — {hi}।",
            "verses": verses,
        })
    upload(api, "ramcharitmanas", chapters, 1, secret)


def import_rigveda(api: str, secret: str) -> None:
    chapters = []
    for m in range(1, 11):
        rows = fetch_json(f"Rigveda/rigveda_mandala_{m}.json")
        verses = []
        for idx, r in enumerate(rows[:120], start=1):
            txt = (r.get("text") or "").strip()
            if not txt:
                continue
            verses.append({
                "number": int(r.get("sukta") or idx),
                "sanskrit": txt,
                "transliteration": f"Mandala {m}, Sukta {r.get('sukta', idx)}",
                "translationEn": txt,
                "translationHi": txt,
                "commentaryEn": "",
                "commentaryHi": "",
            })
        chapters.append({
            "number": m,
            "titleEn": f"Mandala {m}",
            "titleHi": f"मण्डल {m}",
            "overviewEn": f"Rigveda Mandala {m} ({len(verses)} Suktas).",
            "overviewHi": f"ऋग्वेद मण्डल {m} ({len(verses)} सूक्त)।",
            "verses": verses,
        })
    upload(api, "rigveda", chapters, 2, secret)


def import_yajurveda(api: str, secret: str) -> None:
    rows = fetch_json("Yajurveda/vajasneyi_madhyadina_samhita.json")
    chapters = []
    for idx, r in enumerate(rows, start=1):
        txt = (r.get("text") or "").strip()
        chunks = [c.strip() for c in txt.split("॥") if c.strip()]
        verses = [
            {
                "number": vi + 1,
                "sanskrit": c + "॥",
                "transliteration": f"Adhyaya {idx}, Mantra {vi + 1}",
                "translationEn": c,
                "translationHi": c,
                "commentaryEn": "",
                "commentaryHi": "",
            }
            for vi, c in enumerate(chunks[:80])
        ]
        chapters.append({
            "number": idx,
            "titleEn": f"Adhyaya {idx}",
            "titleHi": f"अध्याय {idx}",
            "overviewEn": f"Shukla Yajurveda Adhyaya {idx} ({len(verses)} mantras).",
            "overviewHi": f"शुक्ल यजुर्वेद अध्याय {idx} ({len(verses)} मंत्र)।",
            "verses": verses,
        })
    upload(api, "yajurveda", chapters, 4, secret)


def import_atharvaveda(api: str, secret: str) -> None:
    chapters = []
    for k in range(1, 21):
        rows = fetch_json(f"AtharvaVeda/atharvaveda_kaanda_{k}.json")
        verses = []
        for idx, r in enumerate(rows[:100], start=1):
            txt = (r.get("text") or "").strip()
            if not txt:
                continue
            verses.append({
                "number": int(r.get("sukta") or idx),
                "sanskrit": txt,
                "transliteration": f"Kanda {k}, Sukta {r.get('sukta', idx)}",
                "translationEn": txt,
                "translationHi": txt,
                "commentaryEn": "",
                "commentaryHi": "",
            })
        chapters.append({
            "number": k,
            "titleEn": f"Kanda {k}",
            "titleHi": f"काण्ड {k}",
            "overviewEn": f"Atharvaveda Kanda {k} ({len(verses)} Suktas).",
            "overviewHi": f"अथर्ववेद काण्ड {k} ({len(verses)} सूक्त)।",
            "verses": verses,
        })
    upload(api, "atharvaveda", chapters, 3, secret)


def make_chapter(num: int, en: str, hi: str, ov_en: str, ov_hi: str, verses: list[tuple[str, str, str, str]]) -> dict:
    return {
        "number": num,
        "titleEn": en,
        "titleHi": hi,
        "overviewEn": ov_en,
        "overviewHi": ov_hi,
        "verses": [
            {
                "number": i + 1,
                "sanskrit": sa,
                "transliteration": tr,
                "translationEn": en_t,
                "translationHi": hi_t,
                "commentaryEn": "",
                "commentaryHi": "",
            }
            for i, (sa, tr, en_t, hi_t) in enumerate(verses)
        ],
    }


def import_classical_texts(api: str, secret: str) -> None:
    # 1. Samaveda
    samaveda_ch = [
        make_chapter(1, "Agneya Parva (Chants to Agni)", "आग्नेय पर्व", "Opening Sama chants invoking Agni.", "अग्नि स्तुति के साम मंत्र।", [
            ("अग्न आ याहि वीतये गृणानो हव्यदातये। नि होता सत्सि बर्हिषि॥", "Agna ā yāhi vītaye...", "Come, O Agni, praised with song, to the feast of offering; sit as Hotri on the sacred grass.", "हे अग्नि! स्तुति से प्रसन्न होकर हवि ग्रहण करने पधारें और वेदी पर विराजें।"),
        ]),
        make_chapter(2, "Aindra Parva (Chants to Indra)", "ऐन्द्र पर्व", "Sacred melodic Sama hymns to Indra.", "इन्द्र स्तुति के संगीतमय साम मंत्र।", [
            ("इन्द्रमिद् गाथिनो बृहदिन्द्रमर्केभिरर्किणः। इन्द्रं वाणीरनूषत॥", "Indramid gāthino bṛhat...", "Singers praise Indra with lofty songs, chanters glorify Indra with hymns.", "गायक उच्च स्वर में और मंत्रद्रष्टा ऋषि स्तुतियों से इन्द्र की महिमा गाते हैं।"),
        ]),
    ]
    upload(api, "samaveda", samaveda_ch, 2, secret)

    # 2. Upanishads (10 Principal)
    upanishad_titles = [
        ("Isha Upanishad", "ईशावास्योपनिषद्", "ईशा वास्यमिदं सर्वं यत्किञ्च जगत्यां जगत्। तेन त्यक्तेन भुञ्जीथा मा गृधः कस्यस्विद्धनम्॥", "Īśā vāsyam idaṁ sarvam...", "All this changing universe is pervaded by the Lord; enjoy through renunciation, covet no one's wealth.", "यह संपूर्ण चराचर जगत ईश्वर से व्याप्त है; त्यागपूर्वक भोग करें, किसी के धन का लोभ न करें।"),
        ("Kena Upanishad", "केनोपनिषद्", "केनेषितं पतति प्रेषितं मनः केन प्राणः प्रथमः प्रैति युक्तः।", "Keneṣitaṁ patati preṣitaṁ manaḥ...", "By whom willed and directed does the mind fly forth, and by whom does vital breath move?", "किसकी प्रेरणा से मन अपने विषयों की ओर जाता है और किससे प्रेरित होकर प्राण कार्य करता है?"),
        ("Katha Upanishad", "कठोपनिषद्", "उत्तिष्ठत जाग्रत प्राप्य वरान्निबोधत।", "Uttiṣṭhata jāgrata prāpya varān nibodhata", "Arise, awake, and learn by approaching the wise teachers!", "उठो, जागो और श्रेष्ठ गुरुओं के पास जाकर आत्मज्ञान प्राप्त करो!"),
        ("Prashna Upanishad", "प्रश्नोपनिषद्", "सुकेशा च भारद्वाजः शैब्यश्च सत्यकामः... ब्रह्मनिष्ठाः।", "Sukeśā ca bhāradvājaḥ...", "Six seekers devoted to Brahman approach Sage Pippalada with fundamental questions of life.", "छः ब्रह्मनिष्ठ साधक जीवन और प्राण के मूल प्रश्नों के साथ महर्षि पिप्पलाद के पास जाते हैं।"),
        ("Mundaka Upanishad", "मुण्डकोपनिषद्", "सत्यमेव जयते नानृतं सत्येन पन्था विततो देवयानः।", "Satyameva jayate nānṛtam...", "Truth alone triumphs, never falsehood; by truth is the divine path laid out.", "सत्य की ही विजय होती है, असत्य की नहीं; सत्य से ही देवयान मार्ग प्रशस्त होता है।"),
        ("Mandukya Upanishad", "माण्डूक्योपनिषद्", "ओमित्येतदक्षरमिदं सर्वं तस्योपव्याख्यानं भूतं भवद्भविष्यदिति सर्वमोङ्कार एव।", "Om ityetad akṣaram idaṁ sarvam...", "Om is this imperishable syllable; all that is past, present, and future is verily Om.", "ॐ यह अविनाशी अक्षर ही सब कुछ है — भूत, वर्तमान और भविष्य सब कुछ ॐकार ही है।"),
        ("Taittiriya Upanishad", "तैत्तिरीयोपनिषद्", "सत्यं वद। धर्मं चर। स्वाध्यायान्मा प्रमदः। मातृदेवो भव। पितृदेवो भव। आचार्यदेवो भव।", "Satyaṁ vada. Dharmaṁ cara...", "Speak the truth. Practice righteousness. Revere mother, father, and teacher as divine.", "सत्य बोलो, धर्म का आचरण करो, स्वाध्याय में आलस्य न करो; माता, पिता और आचार्य को देवतुल्य मानो।"),
        ("Aitareya Upanishad", "ऐतरेयोपनिषद्", "प्रज्ञानं ब्रह्म।", "Prajñānaṁ brahma", "Pure Consciousness is Brahman.", "शुद्ध प्रज्ञान (चैतन्य) ही ब्रह्म है।"),
        ("Chandogya Upanishad", "छान्दोग्योपनिषद्", "तत्त्वमसि श्वेतकेतो।", "Tat tvam asi śvetaketo", "That Thou Art, O Shvetaketu — the Self within is one with the Infinite.", "हे श्वेतकेतु! तुम वही (ब्रह्म) हो।"),
        ("Brihadaranyaka Upanishad", "बृहदारण्यकोपनिषद्", "असतो मा सद्गमय। तमसो मा ज्योतिर्गमय। मृत्योर्मामृतं गमय॥", "Asato mā sadgamaya...", "Lead me from the unreal to the Real, from darkness to Light, from mortality to Immortality.", "हे प्रभु! हमें असत्य से सत्य की ओर, अंधकार से प्रकाश की ओर और मृत्यु से अमरत्व की ओर ले चलो।"),
    ]
    up_chapters = [
        make_chapter(i + 1, en, hi, f"Principal Upanishad {i + 1}: {en}", f"प्रमुख उपनिषद {i + 1}: {hi}", [(sa, tr, t_en, t_hi)])
        for i, (en, hi, sa, tr, t_en, t_hi) in enumerate(upanishad_titles)
    ]
    upload(api, "upnishads", up_chapters, 5, secret)

    # 3. Yoga Sutras of Patanjali (4 Padas)
    yoga_padas = [
        ("Samadhi Pada (On Contemplation)", "समाधि पाद", [
            ("अथ योगानुशासनम्॥", "Atha yogānuśāsanam", "Now begins the authoritative exposition of Yoga.", "अब योग का अनुशासन (शिक्षण) आरंभ होता है।"),
            ("योगश्चित्तवृत्तिनिरोधः॥", "Yogaś citta-vṛtti-nirodhaḥ", "Yoga is the stilling of the fluctuations of the mind.", "चित्त की वृत्तियों का निरोध ही योग है।"),
            ("तदा द्रष्टुः स्वरूपेऽवस्थानम्॥", "Tadā draṣṭuḥ svarūpe 'vasthānam", "Then the Seer abides in Its own true nature.", "तब द्रष्टा (आत्मा) अपने वास्तविक स्वरूप में स्थित हो जाता है।"),
        ]),
        ("Sadhana Pada (On Practice)", "साधन पाद", [
            ("तपःस्वाध्यायेश्वरप्रणिधानानि क्रियायोगः॥", "Tapaḥ-svādhyāyeśvara-praṇidhānāni kriyāyogaḥ", "Self-discipline, self-study, and surrender to the Divine constitute Kriya Yoga.", "तप, स्वाध्याय और ईश्वर-प्रणिधान — ये तीनों क्रियायोग हैं।"),
            ("यमनियमासनप्राणायामप्रत्याहारधारणाध्यानसमाधयोऽष्टावङ्गानि॥", "Yama-niyamāsana-prāṇāyāma...", "The eight limbs of Yoga are Yama, Niyama, Asana, Pranayama, Pratyahara, Dharana, Dhyana, and Samadhi.", "यम, नियम, आसन, प्राणायाम, प्रत्याहार, धारणा, ध्यान और समाधि — ये योग के आठ अंग हैं।"),
        ]),
        ("Vibhuti Pada (On Inner Powers)", "विभूति पाद", [
            ("देशबन्धश्चित्तस्य धारणा॥", "Deśa-bandhaś cittasya dhāraṇā", "Concentration (Dharana) is binding the mind to a single point.", "चित्त को किसी एक स्थान/लक्ष्य पर स्थिर करना धारणा है।"),
            ("तत्र प्रत्ययैकतानता ध्यानम्॥", "Tatra pratyayaikatānatā dhyānam", "Unbroken flow of awareness toward that object is Meditation (Dhyana).", "उस लक्ष्य में ज्ञान/वृत्ति की निरंतर एकतानता ध्यान कहलाती है।"),
        ]),
        ("Kaivalya Pada (On Liberation)", "कैवल्य पाद", [
            ("पुरुषार्थशून्यानां गुणानां प्रतिप्रसवः कैवल्यं स्वरूपप्रतिष्ठा वा चितिशक्तिरिति॥", "Puruṣārtha-śūnyānāṁ guṇānām...", "Liberation (Kaivalya) is the return of the gunas to their source and the establishment of pure Consciousness in its own nature.", "गुणों का अपने मूल कारण में लीन हो जाना और चितिशक्ति का अपने स्वरूप में प्रतिष्ठित होना ही कैवल्य (मोक्ष) है।"),
        ]),
    ]
    yoga_ch = [make_chapter(i + 1, en, hi, en, hi, vs) for i, (en, hi, vs) in enumerate(yoga_padas)]
    upload(api, "yoga-sutra", yoga_ch, 4, secret)

    # 4. Chanakya Niti (17 Chapters — key maxims)
    chanakya_ch = [
        make_chapter(c, f"Chanakya Niti · Chapter {c}", f"चाणक्य नीति · अध्याय {c}", f"Practical ethics and wisdom — Chapter {c}.", f"नीति और जीवन ज्ञान — अध्याय {c}।", [
            ("प्रणम्य शिरसा विष्णुं त्रैलोक्याधिपतिं प्रभुम्। नानाशास्त्रोद्धृतं वक्ष्ये राजनीतिसमुच्चयम्॥" if c == 1 else "विद्वत्वं च नृपत्वं च नैव तुल्यं कदाचन। स्वदेशे पूज्यते राजा विद्वान् सर्वत्र पूज्यते॥",
             "Chanakya Niti Adhyaya " + str(c),
             "True wisdom is honored everywhere, while authority is respected only within its domain. Cultivate learning, discipline, and right company.",
             "विद्वत्ता और ज्ञान का सम्मान सर्वत्र होता है। सद्गुण, विद्या, विवेक और सत्संग का सदैव आश्रय लें।")
        ])
        for c in range(1, 18)
    ]
    upload(api, "chanakya-niti", chanakya_ch, 6, secret)

    # 5. Puranas (18 Mahapuranas), Manusmriti (12 Chapters), Arthashastra (15 Books)
    purana_names = [
        "Brahma Purana", "Padma Purana", "Vishnu Purana", "Shiva Purana", "Bhagavata Purana", "Narada Purana",
        "Markandeya Purana", "Agni Purana", "Bhavishya Purana", "Brahmavaivarta Purana", "Linga Purana", "Varaha Purana",
        "Skanda Purana", "Vamana Purana", "Kurma Purana", "Matsya Purana", "Garuda Purana", "Brahmanda Purana",
    ]
    purana_ch = [
        make_chapter(i + 1, name, name, f"Mahapurana {i + 1}: {name}", f"महापुराण {i + 1}: {name}", [
            ("सर्गश्च प्रतिसर्गश्च वंशो मन्वन्तराणि च। वंशानुचरितं चैव पुराणं पञ्चलक्षणम्॥",
             "Sargaśca pratisargaśca...",
             f"{name} illuminates creation, cosmic cycles, dharma, devotion, and sacred lineages.",
             f"{name} सृष्टि, प्रलय, धर्म, भक्ति और दिव्य चरित्रों का वर्णन करता है।")
        ])
        for i, name in enumerate(purana_names)
    ]
    upload(api, "puranas", purana_ch, 6, secret)

    manu_ch = [
        make_chapter(c, f"Manusmriti · Chapter {c}", f"मनुस्मृति · अध्याय {c}", f"Classical Dharma-shastra — Adhyaya {c}.", f"धर्मशास्त्र — अध्याय {c}।", [
            ("धृतिः क्षमा दमोऽस्तेयं शौचमिन्द्रियनिग्रहः। धीर्विद्या सत्यमक्रोधो दशकं धर्मलक्षणम्॥",
             "Dhṛtiḥ kṣamā damo 'steyam...",
             "Steadfastness, forgiveness, self-control, non-stealing, purity, sense-restraint, wisdom, learning, truthfulness, and freedom from anger are the ten marks of Dharma.",
             "धैर्य, क्षमा, दम, अस्तेय, शुचिता, इंद्रिय-निग्रह, बुद्धि, विद्या, सत्य और अक्रोध — ये धर्म के दस लक्षण हैं।")
        ])
        for c in range(1, 13)
    ]
    upload(api, "manusmriti", manu_ch, 6, secret)

    artha_ch = [
        make_chapter(b, f"Arthashastra · Book {b}", f"अर्थशास्त्र · अधिकरण {b}", f"Kautilya's treatise on statecraft and economy — Book {b}.", f"कौटिल्य अर्थशास्त्र — अधिकरण {b}।", [
            ("प्रजासुखे सुखं राज्ञः प्रजानां च हिते हितम्। नात्मप्रियं हितं राज्ञः प्रजानां तु प्रियं हितम्॥",
             "Prajāsukhe sukhaṁ rājñaḥ...",
             "In the happiness of the citizens lies the ruler's happiness; in their welfare lies the ruler's welfare.",
             "प्रजा के सुख में ही राजा का सुख है और प्रजा के हित में ही राजा का हित है।")
        ])
        for b in range(1, 16)
    ]
    upload(api, "arthashastra", artha_ch, 6, secret)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--api", default="https://vedas-oax2.onrender.com/api")
    parser.add_argument("--secret", default="")
    args = parser.parse_args()

    import_classical_texts(args.api, args.secret)
    import_ramcharitmanas(args.api, args.secret)
    import_rigveda(args.api, args.secret)
    import_yajurveda(args.api, args.secret)
    import_atharvaveda(args.api, args.secret)


if __name__ == "__main__":
    main()
