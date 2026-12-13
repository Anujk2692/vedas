import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LanguageService } from '../../core/services/language.service';

export type LegalPageKind = 'about' | 'privacy' | 'terms' | 'contact';

@Component({
  selector: 'app-legal',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container legal-wrap">
      <article class="legal-card">
        @switch (page()) {
          @case ('about') {
            <h1>{{ isHi ? 'हमारे बारे में — सनातन ज्ञान' : 'About Us — Sanatan Gyan' }}</h1>
            <p class="lead">
              {{ isHi
                ? 'सनातन ज्ञान (sanatan.cosmoshub.in) भारतीय सनातन ग्रंथों, वेदों, उपनिषदों, श्रीमद्भगवद्गीता, रामायण, महाभारत, पुराणों, आरती, चालीसा और पंचांग के प्रामाणिक अध्ययन हेतु एक निःशुल्क शैक्षिक एवं सांस्कृतिक मंच है।'
                : 'Sanatan Gyan (sanatan.cosmoshub.in) is a free educational and cultural platform dedicated to making India’s sacred texts—the Four Vedas, Upanishads, Bhagavad Gita, Ramayana, Mahabharata, Puranas, Aartis, Chalisas, and Panchang—accessible in Sanskrit, Hindi, and English.' }}
            </p>
            <h2>{{ isHi ? 'हमारा उद्देश्य' : 'Our Mission' }}</h2>
            <p>
              {{ isHi
                ? 'हमारा उद्देश्य प्रत्येक पाठक और विद्यार्थी को बिना किसी शुल्क के मूल संस्कृत श्लोक, सरल हिंदी एवं अंग्रेज़ी अनुवाद, अध्ययन पथ (Study Paths), जीवन बोध तथा दैनिक आध्यात्मिक ज्ञान उपलब्ध कराना है।'
                : 'Our mission is to provide students, researchers, and devotees with clean, structured access to original Sanskrit verses, Hindi and English translations, guided study paths, and practical Vedantic wisdom without paywalls.' }}
            </p>
            <h2>{{ isHi ? 'संपर्क जानकारी' : 'Editorial & Support Contact' }}</h2>
            <p>
              {{ isHi ? 'वेबसाइट:' : 'Website:' }} <a href="https://sanatan.cosmoshub.in">https://sanatan.cosmoshub.in</a><br />
              {{ isHi ? 'ईमेल:' : 'Email:' }} <a href="mailto:allservice@cosmoshub.in">allservice&#64;cosmoshub.in</a>
            </p>
          }

          @case ('privacy') {
            <h1>{{ isHi ? 'गोपनीयता नीति (Privacy Policy)' : 'Privacy Policy' }}</h1>
            <p class="meta">{{ isHi ? 'अंतिम अद्यतन: दिसंबर 2026' : 'Last updated: December 2026' }}</p>
            <p>
              {{ isHi
                ? 'सनातन ज्ञान (https://sanatan.cosmoshub.in) आपकी गोपनीयता का सम्मान करता है। यह नीति बताती है कि हम कौन-सी जानकारी एकत्र करते हैं और उसका उपयोग कैसे करते हैं।'
                : 'Sanatan Gyan (https://sanatan.cosmoshub.in) respects your privacy. This Privacy Policy explains what information we collect, how we use it, and your choices.' }}
            </p>
            <h2>{{ isHi ? '1. एकत्रित जानकारी' : '1. Information We Collect' }}</h2>
            <ul>
              <li>
                {{ isHi
                  ? 'खाता जानकारी: यदि आप साइन अप करते हैं या Google Sign-In का उपयोग करते हैं, तो हम आपका नाम, ईमेल पता और वैकल्पिक मोबाइल नंबर सुरक्षित रूप से डेटाबेस में सहेजते हैं।'
                  : 'Account Information: When you sign up or use Google Sign-In, we store your display name, email/account key, and optional phone number solely to authenticate your session and sync bookmarks or bookings.' }}
              </li>
              <li>
                {{ isHi
                  ? 'ब्राउज़र स्टोरेज: भाषा (हिंदी/अंग्रेज़ी) और थीम प्राथमिकता सहेजने हेतु लोकल स्टोरेज का उपयोग होता है।'
                  : 'Browser Storage & Preferences: We store your language (Hindi/English), reading theme, and session token in browser storage.' }}
              </li>
            </ul>
            <h2>{{ isHi ? '2. Google AdSense और कुकीज़' : '2. Google AdSense & Advertising Cookies' }}</h2>
            <p>
              {{ isHi
                ? 'हम अपनी वेबसाइट पर Google AdSense का उपयोग कर सकते हैं। Google सहित तृतीय-पक्ष विक्रेता आपकी पिछली विज़िट के आधार पर विज्ञापन दिखाने के लिए कुकीज़ (जैसे DoubleClick/DART कुकी) का उपयोग करते हैं। आप Google Ads Settings पर जाकर व्यक्तिगत विज्ञापनों (Personalized Ads) को बंद कर सकते हैं।'
                : 'We may use Google AdSense to display advertisements. Third-party vendors, including Google, use cookies (such as the DoubleClick cookie) to serve ads based on your prior visits to this website or other websites. You may opt out of personalized advertising by visiting Google Ads Settings (https://adssettings.google.com) or www.aboutads.info.' }}
            </p>
            <h2>{{ isHi ? '3. डेटा सुरक्षा और संपर्क' : '3. Data Security & Contact' }}</h2>
            <p>
              {{ isHi
                ? 'हम आपकी व्यक्तिगत जानकारी किसी तीसरे पक्ष को नहीं बेचते। गोपनीयता से संबंधित किसी भी प्रश्न के लिए संपर्क करें:'
                : 'We never sell your personal information. For data deletion requests or privacy questions, contact us at' }}
              <a href="mailto:allservice@cosmoshub.in">allservice&#64;cosmoshub.in</a>.
            </p>
          }

          @case ('terms') {
            <h1>{{ isHi ? 'नियम एवं शर्तें (Terms & Disclaimer)' : 'Terms of Use & Disclaimer' }}</h1>
            <p class="meta">{{ isHi ? 'अंतिम अद्यतन: दिसंबर 2026' : 'Last updated: December 2026' }}</p>
            <h2>{{ isHi ? '1. शैक्षिक एवं आध्यात्मिक उद्देश्य' : '1. Educational & Cultural Purpose' }}</h2>
            <p>
              {{ isHi
                ? 'सनातन ज्ञान पर उपलब्ध सभी ग्रंथ, श्लोक, अनुवाद, पंचांग, कुंडली गणना और जीवन बोध सामग्री केवल शैक्षिक, सांस्कृतिक और आध्यात्मिक अध्ययन के लिए है। यह किसी चिकित्सा, कानूनी या वित्तीय सलाह का विकल्प नहीं है।'
                : 'All scriptures, translations, Panchang, Kundli calculations, and Life Clarity articles on Sanatan Gyan are provided for educational, cultural, and spiritual study only. They do not constitute medical, legal, or financial advice.' }}
            </p>
            <h2>{{ isHi ? '2. स्वीकार्य उपयोग' : '2. Acceptable Use' }}</h2>
            <p>
              {{ isHi
                ? 'उपयोगकर्ता इस मंच का उपयोग केवल व्यक्तिगत अध्ययन और वैध कार्यों के लिए करेंगे। स्वचालित स्पैम या दुरुपयोग निषिद्ध है।'
                : 'Users agree to use this platform respectfully for personal study and lawful purposes. Automated abuse or scraping is prohibited.' }}
            </p>
            <h2>{{ isHi ? '3. संपर्क' : '3. Contact' }}</h2>
            <p>
              {{ isHi ? 'किसी भी प्रश्न के लिए लिखें:' : 'Questions regarding these terms may be sent to' }}
              <a href="mailto:allservice@cosmoshub.in">allservice&#64;cosmoshub.in</a>.
            </p>
          }

          @case ('contact') {
            <h1>{{ isHi ? 'संपर्क करें (Contact Us)' : 'Contact Us' }}</h1>
            <p class="lead">
              {{ isHi
                ? 'सनातन ज्ञान से जुड़े किसी भी सुझाव, त्रुटि सुधार, या सहायता के लिए हमसे संपर्क करें।'
                : 'We welcome feedback, scripture corrections, and support inquiries for Sanatan Gyan.' }}
            </p>
            <div class="contact-box">
              <p><strong>{{ isHi ? 'सहायता ईमेल:' : 'Support Email:' }}</strong> <a href="mailto:allservice@cosmoshub.in">allservice&#64;cosmoshub.in</a></p>
              <p><strong>{{ isHi ? 'आधिकारिक वेबसाइट:' : 'Official Website:' }}</strong> <a href="https://sanatan.cosmoshub.in">https://sanatan.cosmoshub.in</a></p>
              <p><strong>{{ isHi ? 'प्रतिक्रिया समय:' : 'Response Time:' }}</strong> {{ isHi ? '24–48 कार्य घंटों के भीतर' : 'Within 24–48 business hours' }}</p>
            </div>
          }
        }

        <div class="legal-links">
          <a routerLink="/about">{{ isHi ? 'हमारे बारे में' : 'About Us' }}</a>
          <a routerLink="/privacy-policy">{{ isHi ? 'गोपनीयता नीति' : 'Privacy Policy' }}</a>
          <a routerLink="/terms">{{ isHi ? 'नियम एवं शर्तें' : 'Terms' }}</a>
          <a routerLink="/contact">{{ isHi ? 'संपर्क करें' : 'Contact Us' }}</a>
        </div>
      </article>
    </div>
  `,
  styles: [`
    .legal-wrap { padding: 1.5rem 0 3rem; }
    .legal-card {
      max-width: 820px;
      margin: 0 auto;
      background: var(--surface, #fffdf8);
      border: 1px solid rgba(196, 81, 0, 0.18);
      border-radius: 16px;
      padding: 2rem;
      line-height: 1.7;
    }
    h1 { margin: 0 0 0.75rem; color: #7a2d00; font-size: 1.75rem; }
    h2 { margin: 1.5rem 0 0.5rem; color: #7a2d00; font-size: 1.15rem; }
    .meta { font-size: 0.85rem; opacity: 0.7; margin-top: 0; }
    .lead { font-size: 1.05rem; opacity: 0.9; }
    .contact-box {
      background: rgba(196, 81, 0, 0.06);
      border: 1px solid rgba(196, 81, 0, 0.2);
      border-radius: 12px;
      padding: 1rem 1.25rem;
      margin: 1rem 0;
    }
    .legal-links {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      margin-top: 2rem;
      padding-top: 1rem;
      border-top: 1px solid rgba(122, 45, 0, 0.15);
      font-size: 0.9rem;
    }
    a { color: #c45100; font-weight: 600; }
  `],
})
export class LegalComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly lang = inject(LanguageService);

  readonly page = signal<LegalPageKind>('about');

  get isHi(): boolean {
    return this.lang.lang() === 'hi';
  }

  ngOnInit(): void {
    const kind = this.route.snapshot.data['page'] as LegalPageKind | undefined;
    if (kind) {
      this.page.set(kind);
    }
  }
}
