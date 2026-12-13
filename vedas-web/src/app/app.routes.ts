import { Routes } from '@angular/router';
import { ShellComponent } from './layout/shell/shell.component';
import { HomeComponent } from './pages/home/home.component';
import { ScripturesComponent } from './pages/scriptures/scriptures.component';
import { VedaDetailComponent } from './pages/veda-detail/veda-detail.component';
import { ChapterComponent } from './pages/chapter/chapter.component';
import { GyanComponent } from './pages/gyan/gyan.component';
import { StudyPathComponent } from './pages/study-path/study-path.component';
import { TopicComponent } from './pages/topic/topic.component';
import { SearchComponent } from './pages/search/search.component';
import { AartisComponent } from './pages/aartis/aartis.component';
import { AartiDetailComponent } from './pages/aarti-detail/aarti-detail.component';
import { AiGuruComponent } from './pages/ai-guru/ai-guru.component';
import { MeditationComponent } from './pages/meditation/meditation.component';
import { QuizComponent } from './pages/quiz/quiz.component';
import { CultureComponent } from './pages/culture/culture.component';
import { ClarityComponent } from './pages/clarity/clarity.component';
import { ChildNamesComponent } from './pages/child-names/child-names.component';
import { DevotionalComponent } from './pages/devotional/devotional.component';
// import { SubscriptionComponent } from './pages/subscription/subscription.component';
import { KundliComponent } from './pages/kundli/kundli.component';
import { PanchangMuhuratComponent } from './pages/panchang-muhurat/panchang-muhurat.component';
import { PujaBookingComponent } from './pages/puja-booking/puja-booking.component';
import { LiveConsultationComponent } from './pages/live-consultation/live-consultation.component';
import { LoginComponent } from './pages/login/login.component';
import { LegalComponent } from './pages/legal/legal.component';
import { authGuard } from './core/guards/auth.guard';
// import { subscriptionGuard } from './core/guards/subscription.guard';

export const routes: Routes = [
  {
    path: '',
    component: ShellComponent,
    children: [
      { path: '', component: HomeComponent },
      { path: 'login', component: LoginComponent },
      { path: 'signup', component: LoginComponent },
      { path: 'about', component: LegalComponent, data: { page: 'about' } },
      { path: 'privacy-policy', component: LegalComponent, data: { page: 'privacy' } },
      { path: 'terms', component: LegalComponent, data: { page: 'terms' } },
      { path: 'contact', component: LegalComponent, data: { page: 'contact' } },
      { path: 'scriptures', component: ScripturesComponent },
      { path: 'scriptures/:slug', component: VedaDetailComponent },
      { path: 'chapter/:id', component: ChapterComponent },
      { path: 'gyan', component: GyanComponent },
      { path: 'gyan/path/:slug', component: StudyPathComponent },
      { path: 'gyan/topic/:slug', component: TopicComponent },
      { path: 'clarity', component: ClarityComponent },
      { path: 'child-names', component: ChildNamesComponent, data: { moduleCode: 'CHILD_NAMES' }, canActivate: [authGuard] },
      { path: 'search', component: SearchComponent },
      { path: 'aartis', component: AartisComponent, data: { moduleCode: 'AARTI' } },
      { path: 'aartis/:slug', component: AartiDetailComponent, data: { moduleCode: 'AARTI' } },
      { path: 'chalisas', component: DevotionalComponent, data: { mode: 'chalisas', moduleCode: 'CHALISA_BHAJAN' } },
      { path: 'chalisas/:slug', component: DevotionalComponent, data: { mode: 'chalisas', moduleCode: 'CHALISA_BHAJAN' } },
      { path: 'bhajans', component: DevotionalComponent, data: { mode: 'bhajans', moduleCode: 'CHALISA_BHAJAN' } },
      { path: 'bhajans/:slug', component: DevotionalComponent, data: { mode: 'bhajans', moduleCode: 'CHALISA_BHAJAN' } },
      { path: 'ai-guru', component: AiGuruComponent, data: { moduleCode: 'AI_GURU' }, canActivate: [authGuard] },
      { path: 'meditation', component: MeditationComponent, data: { moduleCode: 'YOGA' }, canActivate: [authGuard] },
      // { path: 'subscription', component: SubscriptionComponent, canActivate: [authGuard] },
      { path: 'kundli', component: KundliComponent, data: { moduleCode: 'KUNDLI' }, canActivate: [authGuard] },
      { path: 'panchang-muhurat', component: PanchangMuhuratComponent },
      { path: 'puja-booking', component: PujaBookingComponent, data: { moduleCode: 'PUJA' }, canActivate: [authGuard] },
      { path: 'live-consultation', component: LiveConsultationComponent, data: { moduleCode: 'LIVE_CONSULT' }, canActivate: [authGuard] },
      { path: 'quiz', component: QuizComponent },
      { path: 'quiz/:id', component: QuizComponent },
      { path: 'culture', component: CultureComponent },
      { path: 'culture/:kind', component: CultureComponent },
      { path: 'culture/:kind/:slug', component: CultureComponent },
    ],
  },
  { path: '**', redirectTo: '' },
];
