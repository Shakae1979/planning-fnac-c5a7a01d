import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { StoreProvider } from "@/hooks/useStore";
import { I18nProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/hooks/useTheme";
import Login from "./pages/Login.tsx";
import { Loader2 } from "lucide-react";
import { AppFooter } from "@/components/layout/AppFooter";
import { HelmetProvider } from "react-helmet-async";
import { RouteMeta } from "@/components/seo/RouteMeta";

// Pages chargées à la demande : seul l'écran ouvert est téléchargé au lancement.
const Index = React.lazy(() => import("./pages/Index.tsx"));
const EmployeeView = React.lazy(() => import("./pages/EmployeeView.tsx"));
const NotFound = React.lazy(() => import("./pages/NotFound.tsx"));
const TeamDayView = React.lazy(() => import("./pages/TeamDayView.tsx"));
const TeamWeekView = React.lazy(() => import("./pages/TeamWeekView.tsx"));
const CongesView = React.lazy(() => import("./pages/CongesView.tsx"));
const MyAccount = React.lazy(() => import("./pages/MyAccount.tsx"));
const OAuthConsent = React.lazy(() => import("./pages/OAuthConsent.tsx"));
const ChangePassword = React.lazy(() => import("./pages/ChangePassword.tsx"));

const queryClient = new QueryClient();

// Comptes dont on sait déjà qu'ils n'ont pas à changer de mot de passe :
// évite de reposer la question (et de réafficher le sablier) à chaque changement de page.
const passwordOk = new Set<string>();

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
  </div>
);

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { user, role, loading } = useAuth();
  const [mustChange, setMustChange] = React.useState<boolean | null>(
    user?.email && passwordOk.has(user.email) ? false : null,
  );
  const location = useLocation();

  React.useEffect(() => {
    if (!user) {
      setMustChange(null);
      return;
    }
    if (!user.email) {
      setMustChange(false);
      return;
    }
    const email = user.email;
    if (passwordOk.has(email)) {
      setMustChange(false);
      return;
    }
    supabase
      .from("employees")
      .select("must_change_password")
      .eq("email", email)
      .maybeSingle()
      .then(({ data }) => {
        const must = data?.must_change_password === true;
        if (!must) passwordOk.add(email);
        setMustChange(must);
      });
  }, [user?.email]);

  if (loading || (user && role === null) || (user && mustChange === null)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  // Redirect to password change if needed (but not if already on that page)
  if (mustChange === true && location.pathname !== "/changer-mot-de-passe") {
    return <Navigate to="/changer-mot-de-passe" replace />;
  }

  if (adminOnly && role !== "admin" && role !== "editor" && role !== "manager") return <Navigate to="/equipe-du-jour" replace />;

  return <>{children}</>;
}

function safeNext(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

// Téléphone : petit écran + user-agent mobile
function isPhoneDevice(): boolean {
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent || "";
  const mobileUA = /Android|iPhone|iPod|Windows Phone|BlackBerry|Opera Mini|IEMobile/i.test(ua);
  return mobileUA && window.innerWidth < 768;
}


function AppRoutes() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const next = safeNext(new URLSearchParams(location.search).get("next"));
  const defaultHome = isPhoneDevice() ? "/equipe-du-jour" : "/";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <React.Suspense fallback={<PageLoader />}>
    <Routes>
      <Route path="/login" element={user ? <Navigate to={next ?? defaultHome} replace /> : <Login />} />
      <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
      <Route path="/changer-mot-de-passe" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />
      <Route
        path="/"
        element={
          defaultHome !== "/" ? (
            <Navigate to={defaultHome} replace />
          ) : (
            <ProtectedRoute adminOnly><Index /></ProtectedRoute>
          )
        }
      />

      <Route path="/mon-planning/:employeeName" element={<ProtectedRoute><EmployeeView /></ProtectedRoute>} />
      <Route path="/mon-planning" element={<ProtectedRoute><EmployeeView /></ProtectedRoute>} />
      <Route path="/equipe-du-jour" element={<ProtectedRoute><TeamDayView /></ProtectedRoute>} />
      <Route path="/planning-equipe" element={<ProtectedRoute><TeamWeekView /></ProtectedRoute>} />
      <Route path="/conges" element={<ProtectedRoute><CongesView /></ProtectedRoute>} />
      <Route path="/mon-compte" element={<ProtectedRoute><MyAccount /></ProtectedRoute>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    </React.Suspense>
  );
}

const App = () => (
  <HelmetProvider>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <I18nProvider>
          <ThemeProvider>
            <AuthProvider>
              <StoreProvider>
                <RouteMeta />
                <AppRoutes />
                <AppFooter />
              </StoreProvider>
            </AuthProvider>
          </ThemeProvider>
        </I18nProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </HelmetProvider>
);

export default App;
