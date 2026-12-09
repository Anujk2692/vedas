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
import { SubscriptionComponent } from './pages/subscription/subscription.component';
import { KundliComponent } from './pages/kundli/kundli.component';
import { PanchangMuhuratComponent } from './pages/panchang-muhurat/panchang-muhurat.component';
import { PujaBookingComponent } from './pages/puja-booking/puja-booking.component';
import { LiveConsultationComponent } from './pages/live-consultation/live-consultation.component';
import { LoginComponent } from './pages/login/login.component';
import { authGuard } from './core/guards/auth.guard';
import { subscriptionGuard } from './core/guards/subscription.guard';

export const routes: Routes = [
  {
    path: '',
    component: ShellComponent,
    children: [
      { path: '', component: HomeComponent, canActivate: [authGuard] },
      { path: 'login', component: LoginComponent },
      { path: 'signup', component: LoginComponent },
      { path: 'scriptures', component: ScripturesComponent, canActivate: [authGuard] },
      { path: 'scriptures/:slug', component: VedaDetailComponent, canActivate: [authGuard] },
      { path: 'chapter/:id', component: ChapterComponent, canActivate: [authGuard] },
      { path: 'gyan', component: GyanComponent, canActivate: [authGuard] },
      { path: 'gyan/path/:slug', component: StudyPathComponent, canActivate: [authGuard] },
      { path: 'gyan/topic/:slug', component: TopicComponent, canActivate: [authGuard] },
      { path: 'clarity', component: ClarityComponent, canActivate: [authGuard] },
      { path: 'child-names', component: ChildNamesComponent, data: { moduleCode: 'CHILD_NAMES' }, canActivate: [subscriptionGuard] },
      { path: 'search', component: SearchComponent, canActivate: [authGuard] },
      { path: 'aartis', component: AartisComponent, data: { moduleCode: 'AARTI' }, canActivate: [subscriptionGuard] },
      { path: 'aartis/:slug', component: AartiDetailComponent, data: { moduleCode: 'AARTI' }, canActivate: [subscriptionGuard] },
      { path: 'chalisas', component: DevotionalComponent, data: { mode: 'chalisas', moduleCode: 'CHALISA_BHAJAN' }, canActivate: [subscriptionGuard] },
      { path: 'chalisas/:slug', component: DevotionalComponent, data: { mode: 'chalisas', moduleCode: 'CHALISA_BHAJAN' }, canActivate: [subscriptionGuard] },
      { path: 'bhajans', component: DevotionalComponent, data: { mode: 'bhajans', moduleCode: 'CHALISA_BHAJAN' }, canActivate: [subscriptionGuard] },
      { path: 'bhajans/:slug', component: DevotionalComponent, data: { mode: 'bhajans', moduleCode: 'CHALISA_BHAJAN' }, canActivate: [subscriptionGuard] },
      { path: 'ai-guru', component: AiGuruComponent, data: { moduleCode: 'AI_GURU' }, canActivate: [subscriptionGuard] },
      { path: 'meditation', component: MeditationComponent, data: { moduleCode: 'YOGA' }, canActivate: [subscriptionGuard] },
      { path: 'subscription', component: SubscriptionComponent, canActivate: [authGuard] },
      { path: 'kundli', component: KundliComponent, data: { moduleCode: 'KUNDLI' }, canActivate: [subscriptionGuard] },
      { path: 'panchang-muhurat', component: PanchangMuhuratComponent, canActivate: [authGuard] },
      { path: 'puja-booking', component: PujaBookingComponent, data: { moduleCode: 'PUJA' }, canActivate: [subscriptionGuard] },
      { path: 'live-consultation', component: LiveConsultationComponent, data: { moduleCode: 'LIVE_CONSULT' }, canActivate: [subscriptionGuard] },
      { path: 'quiz', component: QuizComponent, canActivate: [authGuard] },
      { path: 'quiz/:id', component: QuizComponent, canActivate: [authGuard] },
      { path: 'culture', component: CultureComponent, canActivate: [authGuard] },
      { path: 'culture/:kind', component: CultureComponent, canActivate: [authGuard] },
      { path: 'culture/:kind/:slug', component: CultureComponent, canActivate: [authGuard] },
    ],
  },
  { path: '**', redirectTo: '' },
];
