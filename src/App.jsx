import { Suspense, lazy, useLayoutEffect, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { TooltipProvider } from './components/ui/tooltip';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SiteSettingsProvider } from './context/SiteSettingsContext';
import { ToastProvider } from './context/ToastContext';
import './styles/globals.css';
import SiteLoadingScreen from './components/storefront/SiteLoadingScreen';
import GlobalErrorBoundary from './components/common/GlobalErrorBoundary';
import logger from './utils/logger';
import CookieConsentBanner from './components/common/CookieConsentBanner';
import CurrentOfferPopup from './components/storefront/CurrentOfferPopup';

const Home = lazy(() => import('./pages/storefront/Home').then((module) => ({ default: module.Home })));
const Buy = lazy(() => import('./pages/storefront/Buy'));
const AuthPage = lazy(() => import('./pages/auth/AuthPage'));
const loadCatalogAdmin = () => import('./pages/admin/CatalogAdmin');
const CatalogAdmin = lazy(loadCatalogAdmin);
const CourseAccess = lazy(() => import('./pages/storefront/CourseAccess'));
const NewsletterUnsubscribe = lazy(() => import('./pages/storefront/NewsletterUnsubscribe'));

const ThankYou = lazy(() => import('./pages/storefront/ThankYou').then((module) => ({ default: module.ThankYou })));
const PrivacyPolicyPage = lazy(() => import('./pages/storefront/LegalPages').then((module) => ({ default: module.PrivacyPolicyPage })));
const TermsOfServicePage = lazy(() => import('./pages/storefront/LegalPages').then((module) => ({ default: module.TermsOfServicePage })));
const CookiePolicyPage = lazy(() => import('./pages/storefront/LegalPages').then((module) => ({ default: module.CookiePolicyPage })));
const ErrorPage = lazy(() => import('./pages/storefront/ErrorPage').then((module) => ({ default: module.ErrorPage })));

function RouteScrollController() {
  const location = useLocation();

  useEffect(() => {
    const path = location.pathname;
    const pageName = path.startsWith('/admin') ? 'Admin' :
      path.startsWith('/sign-in') ? 'Sign in' :
      path.startsWith('/sign-up') ? 'Create account' :
      path.startsWith('/courses/access') ? 'Course access' :
      path.startsWith('/buy') ? 'Shop' :
      path.startsWith('/offerings') ? 'Programs' :
      path === '/privacy-policy' ? 'Privacy policy' :
      path === '/terms-of-service' ? 'Terms of service' :
      path === '/cookie-policy' ? 'Cookie policy' :
      path === '/unsubscribe' ? 'Newsletter preferences' :
      path === '/thank-you' ? 'Thank you' :
      path === '/' ? 'Home' : 'Page not found';
    document.title = `${pageName} | Nehal Patel`;
  }, [location.pathname]);

  useLayoutEffect(() => {
    const shouldResetScroll =
      location.pathname.startsWith('/buy') ||
      location.pathname.startsWith('/offerings') ||
      location.pathname === '/privacy-policy' ||
      location.pathname === '/terms-of-service' ||
      location.pathname === '/cookie-policy' ||
      location.pathname === '/sign-in' ||
      location.pathname === '/sign-up';

    if (!shouldResetScroll) {
      return;
    }

    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const resetToTop = () => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    resetToTop();
    const rafId = requestAnimationFrame(resetToTop);
    const timeoutId = setTimeout(resetToTop, 50);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
    };
  }, [location.pathname, location.search]);

  return null;
}

function LoggerContextBinder() {
  const { user } = useAuth();
  const location = useLocation();

  // Sync user details to logger/Sentry
  useEffect(() => {
    logger.setUser(user);
  }, [user]);

  // Log page navigation breadcrumbs
  useEffect(() => {
    logger.info(`Navigation to: ${location.pathname}${location.search}`, {
      pathname: location.pathname,
      search: location.search,
    });
  }, [location.pathname, location.search]);

  return null;
}

function App() {
  return (
    <AuthProvider>
      <SiteSettingsProvider>
        <ToastProvider>
          <TooltipProvider>
            <GlobalErrorBoundary>
              <Router>
                <RouteScrollController />
                <LoggerContextBinder />
                <div className="flex flex-col min-h-screen">
                  <a className="skip-link" href="#main-content">Skip to main content</a>
                  <CookieConsentBanner />
                  <CurrentOfferPopup />
                  <div id="main-content" tabIndex={-1} className="flex-1">
                    <Routes>
                    <Route
                      path="/"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <Home />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/offerings/:sectionId"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <Buy />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/buy/:productId/:status"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <Buy />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/buy/:productId"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <Buy />
                        </Suspense>
                      }
                    />

                    <Route
                      path="/courses/access/:token"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <CourseAccess />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/sign-in"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <AuthPage mode="signin" />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/sign-up"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <AuthPage mode="signup" />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/admin"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <CatalogAdmin />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/unsubscribe"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <NewsletterUnsubscribe />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/thank-you"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <ThankYou />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/privacy-policy"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <PrivacyPolicyPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/terms-of-service"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <TermsOfServicePage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/cookie-policy"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <CookiePolicyPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="*"
                      element={
                        <Suspense fallback={<SiteLoadingScreen />}>
                          <ErrorPage />
                        </Suspense>
                      }
                    />
                  </Routes>
                  </div>
              </div>
            </Router>
          </GlobalErrorBoundary>
        </TooltipProvider>
      </ToastProvider>
    </SiteSettingsProvider>
  </AuthProvider>
  );
}

export default App;
