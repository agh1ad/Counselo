import RemovedPage from "@/pages/removed";
import { ABDULLAH_PROFILE_PATHS, BAGHDADI_LAW_PROFILE_PATHS, COUNSELO_ABOUT_PATHS, OMAR_ABDULLAH_PROFILE_PATHS, UAE_SYRIA_CONSULTATION_PATHS, isRetiredPublicPath } from "@workspace/api-zod/browser";
import "@/components/legal/public-readability.css";
import { legalUpdatesData, type LegalUpdatesData } from "@workspace/api-zod/browser";
import {
  Switch,
  Route,
  Router as WouterRouter,
  useLocation,
  Redirect,
  Link,
} from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { WhatsAppFloat } from "@/components/layout/whatsapp-float";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { RegionProvider, RegionPreferenceSync, useRegion } from "@/contexts/RegionContext";
import { lazy, Suspense, useEffect } from "react";
import { LazyMotion, domAnimation } from "framer-motion";
import { ErrorBoundary } from "@/components/error-boundary";
import { Helmet } from "react-helmet-async";
import { trackEvent, trackPageview, injectGTM } from "@/lib/analytics";
import type { WorkSamplePublic } from "@/lib/work-samples";
import type { LegalUpdate } from "@workspace/api-zod/browser";
import { blogPath } from "@workspace/api-zod/browser";
import { resolveUnqualifiedBlogPath } from "@/lib/blog-route-policy";

import {
  About,
  AbdullahProfile,
  BaghdadiLawProfile,
  OmarAbdullahProfile,
  ArRegionPicker,
  Blog,
  BlogPost,
  Contact,
  GlobalAbout,
  Home,
  LegalLibrary,
  LegalProblemDetail,
  NotFound,
  OurWork,
  PrivacyPolicy,
  RegionPicker,
  ServiceDetail,
  Services,
  TermsOfService,
  UaeSyriaConsultation,
  UrgentLegalAssistance,
  WorkSample,
} from "@/route-pages";

const queryClient = new QueryClient();
const AdminCMS = lazy(() => import("@/pages/admin"));

export interface InitialBlogPost {
  id: number;
  slug: string;
  date: string;
  categoryEn: string;
  categoryAr: string;
  readTime: number;
  titleEn: string;
  titleAr: string;
  excerptEn: string;
  excerptAr: string;
  seoTitleEn?: string;
  seoTitleAr?: string;
  seoDescriptionEn?: string;
  seoDescriptionAr?: string;
  bodyEn?: string;
  bodyAr?: string;
  contentEn?: Array<{ body?: string }>;
  contentAr?: Array<{ body?: string }>;
  /** Pre-computed by the prerender/server so the collection page can determine
   *  correct article URLs without needing the full body fields in discovery data. */
  bilingual?: boolean;
  published: boolean;
  jurisdiction?: string | null;
  relatedServiceSlugs?: string[];
  relatedBlogSlugs?: string[];
  relatedWorkSlugs?: string[];
}

function createSsrQueryClient(posts: InitialBlogPost[], workSamples: WorkSamplePublic[], updates: LegalUpdatesData | LegalUpdate[], path: string): QueryClient {
  const client = new QueryClient();
  client.setQueryData(["legal-updates", path], legalUpdatesData(path, updates));
  client.setQueryData(["blog-posts"], posts);
  client.setQueryData(["work-samples"], workSamples);
  for (const post of posts) {
    client.setQueryData(["blog-post", post.slug], post);
  }
  for (const sample of workSamples) {
    client.setQueryData(["work-sample", sample.slug], sample);
  }
  return client;
}

function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    const fragment = window.location.hash;
    if (fragment) {
      document.getElementById(fragment.slice(1))?.scrollIntoView({ behavior: "instant" });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    return trackPageview(location);
  }, [location]);
  return null;
}

function GAInit() {
  useEffect(() => {
    injectGTM();
  }, []);
  return null;
}

function InteractionTracking() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const rawTarget = event.target;
      if (!(rawTarget instanceof Element)) return;
      const element = rawTarget.closest<HTMLElement>("a,button,input,select,textarea,[role='button']");
      if (!element) return;
      const anchor = element.closest<HTMLAnchorElement>("a[href]");
      const href = anchor?.getAttribute("href") ?? "";
      const details = {
        element_tag: element.tagName.toLowerCase(),
        link_url: href.slice(0, 300),
        outbound: Boolean(anchor?.origin && anchor.origin !== window.location.origin),
        cta: element.dataset.cta,
        conversion_position: element.dataset.conversionPosition,
        region: element.dataset.region,
        language: element.dataset.lang,
      };
      trackEvent("click", window.location.pathname, details);
      if (/wa\.me|whatsapp/i.test(href) || element.dataset.cta === "whatsapp") {
        trackEvent("whatsapp_click", window.location.pathname, details);
      } else if (href.startsWith("tel:")) {
        trackEvent("phone_click", window.location.pathname, details);
      } else if (href.startsWith("mailto:")) {
        trackEvent("email_click", window.location.pathname, details);
      } else if (element.dataset.cta === "contact" || /\/contact(?:\?|$)/.test(href)) {
        trackEvent("consultation_click", window.location.pathname, details);
      }
      if (anchor?.hasAttribute("download") || /[?&]download=1/.test(href)) {
        trackEvent("file_download", window.location.pathname, details);
      }
    };
    const onSubmit = (event: SubmitEvent) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      trackEvent("form_submit_attempt", window.location.pathname, {
        form_id: form.id.slice(0, 80),
        form_name: form.getAttribute("name")?.slice(0, 80),
      });
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, []);
  return null;
}

function RegionIdentityBar() {
  const [location] = useLocation();
  const { region, lang } = useRegion();
  if (!/^\/(sa|syr|uae)(?:\/|$)/.test(location)) return null;

  const details = {
    sa: {
      en: "CounselO Legal Saudi Arabia",
      ar: "كاونسلو للاستشارات القانونية المملكة العربية السعودية",
      flag: "/images/optimized/saudi-arabia-flag.webp",
    },
    syr: {
      en: "CounselO Legal Syria",
      ar: "كاونسلو للاستشارات القانونية سوريا",
      flag: "/images/optimized/syria-flag.webp",
    },
    uae: {
      en: "CounselO Legal United Arab Emirates",
      ar: "كاونسلو للاستشارات القانونية الإمارات العربية المتحدة",
      flag: "/images/optimized/uae-flag.svg",
    },
  } as const;
  const current = details[region];

  return (
    <div className={`region-identity-bar region-identity-bar--${region}`} aria-label={lang === "ar" ? "الاختصاص الحالي" : "Current jurisdiction"}>
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="region-identity-bar__inner">
          <span>
            <img src={current.flag} alt="" width="24" height="16" />
            <strong>{current[lang]}</strong>
            <small>{lang === "ar" ? "محتوى وخدمات وفق قانون هذه الدولة" : "Country-specific legal content and services"}</small>
          </span>
          <Link href={lang === "ar" ? "/ar" : "/"}>{lang === "ar" ? "تغيير الاختصاص" : "Change jurisdiction"}</Link>
        </div>
      </div>
    </div>
  );
}

// Every region + language combination gets its own real URL prefix, e.g.
// "/sa/ar/about", so Arabic is a genuinely distinct, crawlable page rather
// than a client-only toggle sharing the English URL.
const REGION_LANG_PREFIXES = ["/sa", "/sa/ar", "/syr", "/syr/ar", "/uae", "/uae/ar"];

function buildRegionRoutes() {
  return REGION_LANG_PREFIXES.flatMap((prefix) => [
    <Route key={`${prefix}-urgent`} path={`${prefix}/services/urgent-legal-assistance`} component={UrgentLegalAssistance} />,
    <Route
      key={`${prefix}-services-id`}
      path={`${prefix}/services/:id`}
      component={ServiceDetail}
    />,
    <Route
      key={`${prefix}-services-problem`}
      path={`${prefix}/services/:id/:problem`}
      component={LegalProblemDetail}
    />,
    <Route
      key={`${prefix}-services`}
      path={`${prefix}/services`}
      component={Services}
    />,
    <Route
      key={`${prefix}-about`}
      path={`${prefix}/about`}
      component={About}
    />,
    <Route
      key={`${prefix}-contact`}
      path={`${prefix}/contact`}
      component={Contact}
    />,
    <Route
      key={`${prefix}-tos`}
      path={`${prefix}/terms-of-service`}
      component={TermsOfService}
    />,
    <Route
      key={`${prefix}-privacy`}
      path={`${prefix}/privacy-policy`}
      component={PrivacyPolicy}
    />,
    <Route key={`${prefix}-home`} path={prefix} component={Home} />,
  ]);
}

function buildRegionRedirects() {
  return REGION_LANG_PREFIXES.flatMap((prefix) => [
    <Route
      key={`${prefix}-services-redirect`}
      path={`${prefix}/services/:id/:rest*`}
    >
      {(params: { id: string }) => (
        <Redirect to={`${prefix}/services/${params.id}`} replace />
      )}
    </Route>,
    <Route key={`${prefix}-blog-redirect`} path={`${prefix}/blog/:slug/:rest*`}>
      {(params: { slug: string }) => (
        <Redirect to={blogPath(params.slug, prefix.includes("/ar") ? "ar" : "en")} replace />
      )}
    </Route>,
    <Route key={`${prefix}-blog-slug-redirect`} path={`${prefix}/blog/:slug`}>
      {(params: { slug: string }) => (
        <Redirect to={blogPath(params.slug, prefix.includes("/ar") ? "ar" : "en")} replace />
      )}
    </Route>,
    <Route key={`${prefix}-blog-redirect-index`} path={`${prefix}/blog`}>
      {() => <Redirect to={prefix.includes("/ar") ? "/blog/ar" : "/blog"} replace />}
    </Route>,
    <Route key={`${prefix}-work-detail-redirect`} path={`${prefix}/our-work/:slug`}>
      {(params: { slug: string }) => <Redirect to={`${prefix.includes("/ar") ? "/ar" : ""}/our-work/${params.slug}`} replace />}
    </Route>,
    <Route key={`${prefix}-work-redirect`} path={`${prefix}/our-work`}>
      {() => <Redirect to={`${prefix.includes("/ar") ? "/ar" : ""}/our-work`} replace />}
    </Route>,
  ]);
}

function Router() {
  const [location] = useLocation();
  const isAdmin = location.startsWith("/counselo-admin");

  if (isRetiredPublicPath(location)) return <RemovedPage />;

  if (isAdmin) {
    return (
      <>
        <ScrollToTop />
        <Switch>
          <Route path="/counselo-admin">
            <Suspense
              fallback={<div className="min-h-screen" aria-live="polite" />}
            >
              <AdminCMS />
            </Suspense>
          </Route>
        </Switch>
      </>
    );
  }

  return (
    <ErrorBoundary>
      <Suspense fallback={<div className="min-h-[60vh]" aria-live="polite" />}>
      <ScrollToTop />
      <Switch>
        {/* Region picker — English (x-default) and Arabic */}
        <Route path="/" component={RegionPicker} />
        <Route path="/ar" component={ArRegionPicker} />
        <Route path={COUNSELO_ABOUT_PATHS.en} component={GlobalAbout} />
        <Route path={COUNSELO_ABOUT_PATHS.ar} component={GlobalAbout} />
        <Route path={UAE_SYRIA_CONSULTATION_PATHS.en} component={UaeSyriaConsultation} />
        <Route path={UAE_SYRIA_CONSULTATION_PATHS.ar} component={UaeSyriaConsultation} />
        <Route path="/urgent-legal-assistance" component={UrgentLegalAssistance} />
        <Route path="/ar/urgent-legal-assistance" component={UrgentLegalAssistance} />

        {/* SA + Syria routes, English and Arabic */}
        {Object.values(ABDULLAH_PROFILE_PATHS).map(path => <Route key={path} path={path} component={AbdullahProfile} />)}
        {Object.values(BAGHDADI_LAW_PROFILE_PATHS).map(path => <Route key={path} path={path} component={BaghdadiLawProfile} />)}
        {Object.values(OMAR_ABDULLAH_PROFILE_PATHS).map(path => <Route key={path} path={path} component={OmarAbdullahProfile} />)}
        {buildRegionRoutes()}

        {/* Legacy routes (no prefix → defaults to SA/English) */}
        <Route path="/services/:id" component={ServiceDetail} />
        <Route path="/services" component={Services} />
        <Route path="/blog/ar" component={Blog} />
        <Route path="/ar/blog/:slug">
          {(params: { slug: string }) => <Redirect to={blogPath(params.slug, "ar")} replace />}
        </Route>
        <Route path="/ar/blog"><Redirect to="/blog/ar" replace /></Route>
        <Route path="/blog/en/:slug" component={BlogPost} />
        <Route path="/blog/ar/:slug" component={BlogPost} />
        <Route path="/blog/:slug">
          {(params: { slug: string }) => <Redirect to={resolveUnqualifiedBlogPath(params.slug)} replace />}
        </Route>
        <Route path="/ar/our-work/:slug" component={WorkSample} />
        <Route path="/ar/our-work" component={OurWork} />
        <Route path="/our-work/:slug" component={WorkSample} />
        <Route path="/our-work" component={OurWork} />
        <Route path="/ar/legal-library" component={LegalLibrary} />
        <Route path="/legal-library" component={LegalLibrary} />
        <Route path="/blog" component={Blog} />
        <Route path="/contact" component={Contact} />
        <Route path="/terms-of-service" component={TermsOfService} />
        <Route path="/privacy-policy" component={PrivacyPolicy} />

        {/* Catch-all: redirect old sub-area URLs to their parent service/blog page */}
        {buildRegionRedirects()}
        <Route path="/services/:id/:rest*">
          {(params) => <Redirect to={`/services/${params.id}`} replace />}
        </Route>
        <Route path="/blog/en/:slug/:rest*">
          {(params) => <Redirect to={blogPath(params.slug, "en")} replace />}
        </Route>
        <Route path="/blog/ar/:slug/:rest*">
          {(params) => <Redirect to={blogPath(params.slug, "ar")} replace />}
        </Route>
        <Route path="/blog/:slug/:rest*">
          {(params) => <Redirect to={blogPath(params.slug, "en")} replace />}
        </Route>

        <Route component={NotFound} />
      </Switch>
      <RegionPreferenceSync />
      </Suspense>
    </ErrorBoundary>
  );
}

function AppShell() {
  const { lang } = useRegion();
  const isRTL = lang === "ar";
  const [location] = useLocation();
  const isAdmin = location.startsWith("/counselo-admin");
  const isRegionPicker = location === "/" || location === "/ar";

  if (isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Helmet>
          <title>CounselO Legal Admin</title>
          <meta name="robots" content="noindex, nofollow, noarchive" />
        </Helmet>
        <Router />
      </div>
    );
  }

  if (isRegionPicker) {
    return (
      <div className="public-readable-site">
        <Router />
        <WhatsAppFloat />
      </div>
    );
  }

  return (
    <div className="public-readable-site min-h-screen flex flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-background focus:text-foreground focus:px-4 focus:py-2 focus:border focus:border-border"
      >
        {isRTL ? "تجاوز إلى المحتوى الرئيسي" : "Skip to main content"}
      </a>
      <Navbar />
      <main className="flex-grow pt-21" id="main-content">
        <RegionIdentityBar />
        <Router />
      </main>
      <Footer />
      {!/^\/(?:sa\/|syr\/|uae\/)?(?:ar\/)?about(?:\/|$)/.test(location) && <WhatsAppFloat />}
    </div>
  );
}


function RoutedLanguageBoundary() {
  const [location] = useLocation();
  const app = (
    <>
      <GAInit />
      <InteractionTracking />
      <AppShell />
    </>
  );

  // The bilingual jurisdiction pickers contain their own localized copy and
  // do not consume the large regional translation dictionaries. Keeping them
  // outside LanguageProvider avoids downloading a 200+ KiB compressed locale
  // bundle before visitors can choose a jurisdiction.
  if (location === "/" || location === "/ar") return app;
  return <LanguageProvider>{app}</LanguageProvider>;
}

interface AppProps {
  /**
   * SSR-only: the URL being rendered server-side. When provided, wouter uses a
   * static location hook instead of the browser's window.location, so the
   * component tree renders correctly during renderToString in the prerender
   * pipeline. Leave undefined on the client (default wouter behaviour applies).
   */
  ssrUrl?: string;
  /** Published posts supplied by the prerender pipeline for first-byte HTML. */
  initialBlogPosts?: InitialBlogPost[];
  initialLegalUpdates?: LegalUpdatesData | LegalUpdate[];
  /** Published work samples supplied for crawlable discovery links. */
  initialWorkSamples?: WorkSamplePublic[];
}

function App({ ssrUrl, initialBlogPosts = [], initialWorkSamples = [], initialLegalUpdates = [] }: AppProps = {}) {
  const activeQueryClient = ssrUrl
    ? createSsrQueryClient(initialBlogPosts, initialWorkSamples, initialLegalUpdates, ssrUrl || "/")
    : queryClient;
  return (
    <QueryClientProvider client={activeQueryClient}>
      <LazyMotion features={domAnimation} strict>
        {/*
          ssrPath tells wouter which URL to use during server-side rendering.
          On the client ssrPath is undefined so wouter uses window.location.
          This is wouter's official SSR API (v3.10+).
        */}
        <WouterRouter
          base={(import.meta.env?.BASE_URL ?? "/").replace(/\/$/, "")}
          ssrPath={ssrUrl}
        >
          <RegionProvider>
            <Suspense fallback={<div className="min-h-screen bg-background" aria-live="polite" />}>
              <RoutedLanguageBoundary />
            </Suspense>
          </RegionProvider>
        </WouterRouter>
      </LazyMotion>
    </QueryClientProvider>
  );
}

export default App;
