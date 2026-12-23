import React, { useState, useEffect } from "react";
import { MobileLayout } from "./components/MobileLayout";
import { CookieConsent } from "./components/CookieConsent";
import { LocationConsentModal } from "./components/LocationConsentModal";
import Home from "./pages/Home";
import TournamentHub from "./pages/TournamentHub";
import Looking from "./pages/Looking";
import MyCricket from "./pages/MyCricket";
import Community from "./pages/Community";
import { LiveScoring } from "./components/LiveScoring";
import { MatchStreamer } from "./components/MatchStreamer";
import VideoSegmentation from "./pages/VideoSegmentation";
import { AIAnalytics } from "./components/AIAnalytics";
import { Leaderboard } from "./components/Leaderboard";
import StartMatch from "./pages/StartMatch";
import Profile from "./pages/Profile";
import Chat from "./pages/Chat";
import CoachPortal from "./pages/CoachPortal";
import CalendarView from "./pages/CalendarView";

import StreamlifyAwards from "./pages/StreamlifyAwards";
import AppCode from "./pages/AppCode";
import Clubs from "./pages/Clubs";
import Associations from "./pages/Associations";
import Contact from "./pages/Contact";
import More from "./pages/More";
import RulesHandbook from "./pages/RulesHandbook";
import StreamingSetup from "./pages/StreamingSetup";
import OBSLiveStream from "./pages/OBSLiveStream";
import { AdminPanel } from "./components/AdminPanel";
import PlayerProfile from "./pages/PlayerProfile";
import { ProDashboard } from "./pages/ProDashboard";
import { ProUpgradeModal } from "./components/ProUpgradeModal";
import { useAuth } from "./contexts/AuthContext";
import { ScoreboardOverlay } from "./components/ScoreboardOverlay";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import DeleteAccountPolicy from "./pages/DeleteAccountPolicy";
import RefundPolicy from "./pages/RefundPolicy";
import TermsOfService from "./pages/TermsOfService";
import AboutUs from "./pages/AboutUs";
import HelpCenter from "./pages/HelpCenter";
import { Logo } from "./components/Logo";
import { AdSenseLoader } from "./components/AdSenseLoader";
import Store from "./pages/Store";
import { StoreAdminManager } from "./components/StoreAdminManager";

export default function App() {
  const { user, isPro, isAdmin, loading: authLoading } = useAuth();

  const [showProModal, setShowProModal] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState(() => {
    if (typeof window === "undefined") return "home";
    const searchParams = new URLSearchParams(window.location.search);
    const urlTab = searchParams.get("tab");
    const urlProduct = searchParams.get("product");
    if (urlProduct || urlTab === "store") {
      return "store";
    }
    return localStorage.getItem("last_tab") || "home";
  });

  const getInitialFullScreen = () => {
    if (typeof window === "undefined") return null;
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get("product") || searchParams.get("tab") === "store") {
      return null;
    }
    const urlMatchId =
      searchParams.get("matchId") ||
      searchParams.get("match") ||
      (window.location.pathname.startsWith("/match/")
        ? window.location.pathname.split("/match/")[1]
        : null);

    if (urlMatchId) {
      localStorage.setItem("active_match_id", urlMatchId);
      return searchParams.get("stream") === "true" ? "Match Streamer" : "Match Scoring";
    }
    return localStorage.getItem("last_fullscreen");
  };

  const [fullScreenView, setFullScreenView] = useState<string | null>(getInitialFullScreen);
  const [isProOpen, setIsProOpen] = useState(false);
  const [compactMode, setCompactMode] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<any>(null);

  const proFeatures = [
    "My Performance",
    "Pro Dashboard",
    "Stats",
    "Career Stats",
    "Performance",
    "Tournament Hub",
  ];
  const adminFeatures = ["Store Admin", "Admin Panel"];

  useEffect(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const urlMatchId =
        searchParams.get("matchId") ||
        searchParams.get("match") ||
        (window.location.pathname.startsWith("/match/")
          ? window.location.pathname.split("/match/")[1]
          : null);

      if (urlMatchId) {
        localStorage.setItem("active_match_id", urlMatchId);
        setFullScreenView((prev) =>
          prev || (searchParams.get("stream") === "true" ? "Match Streamer" : "Match Scoring")
        );
      }
    }
  }, []);

  useEffect(() => {
    if (!authLoading && fullScreenView && proFeatures.includes(fullScreenView) && !isPro && !isAdmin) {
      setFullScreenView(null);
    }
    if (!authLoading && fullScreenView && adminFeatures.includes(fullScreenView) && !(user && isAdmin)) {
      setFullScreenView(null);
      if (typeof window !== "undefined") {
        localStorage.removeItem("last_fullscreen");
      }
    }
  }, [authLoading, user, isPro, isAdmin, fullScreenView]);

  useEffect(() => {
    const handleOpenPlayerProfile = (e: Event) => {
      setSelectedPlayer((e as CustomEvent).detail);
    };
    const handleWatchLiveMatch = (e: Event) => {
      const matchId = (e as CustomEvent).detail;
      localStorage.setItem("active_match_id", matchId);
      setFullScreenView("Match Streamer");
    };
    const handleOpenProModal = (e: Event) => {
      setShowProModal((e as CustomEvent).detail || "Streamlify Pro");
    };
    window.addEventListener("openProModal", handleOpenProModal);
    window.addEventListener("openPlayerProfile", handleOpenPlayerProfile);
    window.addEventListener("watchLiveMatch", handleWatchLiveMatch);
    return () => {
      window.removeEventListener("openProModal", handleOpenProModal);
      window.removeEventListener("openPlayerProfile", handleOpenPlayerProfile);
      window.removeEventListener("watchLiveMatch", handleWatchLiveMatch);
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("last_tab", currentTab);
      if (fullScreenView) {
        localStorage.setItem("last_fullscreen", fullScreenView);
      } else {
        localStorage.removeItem("last_fullscreen");
      }
    }
  }, [currentTab, fullScreenView]);

  // All hooks above this line — safe standalone query routes below
  if (typeof window !== "undefined") {
    const query = new URLSearchParams(window.location.search);
    const pageParam = query.get("page");

    if (query.has("overlay")) {
      return <ScoreboardOverlay />;
    }
    if (pageParam === "privacy") {
      return <PrivacyPolicy />;
    }
    if (pageParam === "refund-policy") {
      return <RefundPolicy />;
    }
    if (pageParam === "terms") {
      return <TermsOfService />;
    }
    if (pageParam === "delete-account") {
      return <DeleteAccountPolicy />;
    }
    if (pageParam === "about" || pageParam === "about-us") {
      return <AboutUs />;
    }
    if (["help", "faq", "helpcenter", "help-center", "help-center-faq"].includes(pageParam || "")) {
      return <HelpCenter />;
    }
    if (pageParam === "rules") {
      return (
        <div className="min-h-screen bg-slate-50">
          <div className="bg-[#d11a2a] text-white p-4 flex justify-between items-center shadow-md">
            <div className="flex items-center space-x-3">
              <Logo size={24} className="text-white" />
              <h1 className="font-bold text-lg">Rules Handbook</h1>
            </div>
            <button
              onClick={() => {
                window.location.href = "/";
              }}
              className="text-sm font-semibold bg-white/20 hover:bg-white/30 transition-colors px-3 py-1.5 rounded"
            >
              Back to App
            </button>
          </div>
          <RulesHandbook />
        </div>
      );
    }
  }

  const handleSetFullScreenView = (view: string | null) => {
    if (view && adminFeatures.includes(view) && !(user && isAdmin)) {
      return;
    }
    if (view && proFeatures.includes(view) && !isPro && !isAdmin) {
      setShowProModal(view);
      return;
    }
    setFullScreenView(view);
  };

  const renderContent = () => {
    switch (currentTab) {
      case "home":
        return (
          <Home
            setFullScreenView={handleSetFullScreenView}
            openProModal={() => setIsProOpen(true)}
          />
        );
      case "looking":
        return <Looking />;
      case "mycricket":
        return <MyCricket setFullScreenView={handleSetFullScreenView} />;
      case "community":
        return <Community />;
      case "store":
        return <Store setFullScreenView={handleSetFullScreenView} />;
      default:
        return (
          <Home
            setFullScreenView={handleSetFullScreenView}
            openProModal={() => setIsProOpen(true)}
          />
        );
    }
  };

  if (fullScreenView === "Match Scoring") {
    return (
      <>
        <CookieConsent />
        <AdSenseLoader />
        <LocationConsentModal />
        <div className="font-sans min-h-screen bg-slate-50 flex flex-col relative">
          {!compactMode && (
            <div className="bg-slate-900 text-white p-4 flex justify-between items-center shadow-md z-50">
              <div className="flex items-center space-x-3">
                <Logo size={24} className="text-white" />
                <span className="text-red-500 animate-pulse text-xl">●</span>
                <h1 className="font-bold text-lg">Scoring</h1>
              </div>
              <button
                onClick={() => handleSetFullScreenView(null)}
                className="text-sm font-semibold bg-white/20 hover:bg-white/30 transition-colors px-3 py-1.5 rounded"
              >
                Exit to App
              </button>
            </div>
          )}
          <div className={`flex-1 overflow-y-auto ${compactMode ? "p-0 bg-black" : "p-4"}`}>
            <LiveScoring
              isCompactMode={compactMode}
              setIsCompactMode={setCompactMode}
              setFullScreenView={handleSetFullScreenView}
            />
          </div>
        </div>
        <ProUpgradeModal
          isOpen={!!showProModal}
          onClose={() => setShowProModal(null)}
          featureName={showProModal || "Pro Feature"}
        />
      </>
    );
  }

  if (fullScreenView === "Tournament Hub") {
    return (
      <>
        <CookieConsent />
        <AdSenseLoader />
        <LocationConsentModal />
        <TournamentHub setFullScreenView={handleSetFullScreenView} />
        <ProUpgradeModal
          isOpen={!!showProModal}
          onClose={() => setShowProModal(null)}
          featureName={showProModal || "Pro Feature"}
        />
      </>
    );
  }

  if (fullScreenView === "Match Streamer") {
    return (
      <>
        <CookieConsent />
        <AdSenseLoader />
        <LocationConsentModal />
        <MatchStreamer
          matchId={localStorage.getItem("active_match_id") || ""}
          setFullScreenView={handleSetFullScreenView}
        />
        <ProUpgradeModal
          isOpen={!!showProModal}
          onClose={() => setShowProModal(null)}
          featureName={showProModal || "Pro Feature"}
        />
      </>
    );
  }

  if (fullScreenView === "Help Center & FAQ" || fullScreenView === "Help Center") {
    return <HelpCenter setFullScreenView={handleSetFullScreenView} />;
  }

  if (fullScreenView === "Store Admin" && user && isAdmin) {
    return (
      <>
        <CookieConsent />
        <AdSenseLoader />
        <LocationConsentModal />
        <StoreAdminManager
          onBack={() => handleSetFullScreenView(null)}
          onOpenStorefront={() => {
            handleSetFullScreenView(null);
            setCurrentTab("store");
          }}
        />
      </>
    );
  }

  if (
    [
      "My Performance",
      "Pro Dashboard",
      "Leaderboards",
      "Streamlify Awards",
      "Video Segmentation",
      "Start A Match",
      "Profile",
      "Team Chat",
      "Coach Portal",
      "Calendar & Schedule",
      "App code",
      "Clubs",
      "Associations",
      "Contact",
      "Rules Handbook",
      "More",
      ...(user && isAdmin ? ["Admin Panel"] : []),
      "Store",
      "Streaming Setup",
      "OBS Live Stream",
      "About Us",
    ].includes(fullScreenView || "")
  ) {
    return (
      <>
        <CookieConsent />
        <AdSenseLoader />
        <LocationConsentModal />
        <div className="font-sans min-h-screen bg-slate-50 flex flex-col relative">
          <div className="bg-[#d11a2a] text-white p-4 flex justify-between items-center shadow-md z-50">
            <div className="flex items-center space-x-3">
              <Logo size={24} className="text-white" />
              <h1 className="font-bold text-lg">{fullScreenView}</h1>
            </div>
            <button
              onClick={() => handleSetFullScreenView(null)}
              className="text-sm font-semibold bg-white/20 hover:bg-white/30 transition-colors px-3 py-1.5 rounded"
            >
              Back
            </button>
          </div>
          <div className="p-4 flex-1 overflow-y-auto max-w-7xl mx-auto w-full">
            {fullScreenView === "My Performance" && <AIAnalytics />}
            {fullScreenView === "Leaderboards" && <Leaderboard />}
            {fullScreenView === "Video Segmentation" && <VideoSegmentation />}
            {fullScreenView === "Start A Match" && (
              <StartMatch setFullScreenView={handleSetFullScreenView} />
            )}
            {fullScreenView === "Profile" && (
              <Profile setFullScreenView={handleSetFullScreenView} />
            )}
            {fullScreenView === "Team Chat" && <Chat />}
            {fullScreenView === "Coach Portal" && <CoachPortal />}
            {fullScreenView === "Calendar & Schedule" && <CalendarView />}
            {fullScreenView === "Streamlify Awards" && <StreamlifyAwards />}
            {fullScreenView === "App code" && <AppCode />}
            {fullScreenView === "Pro Dashboard" && (
              <ProDashboard onBack={() => handleSetFullScreenView(null)} />
            )}
            {fullScreenView === "Clubs" && <Clubs />}
            {fullScreenView === "Associations" && <Associations />}
            {fullScreenView === "Contact" && <Contact />}
            {fullScreenView === "Rules Handbook" && <RulesHandbook />}
            {fullScreenView === "More" && <More setFullScreenView={handleSetFullScreenView} />}
            {fullScreenView === "Admin Panel" && user && isAdmin && <AdminPanel />}
            {fullScreenView === "Store" && <Store setFullScreenView={handleSetFullScreenView} />}
            {fullScreenView === "Streaming Setup" && (
              <StreamingSetup setFullScreenView={handleSetFullScreenView} />
            )}
            {fullScreenView === "OBS Live Stream" && (
              <OBSLiveStream setFullScreenView={handleSetFullScreenView} />
            )}
            {fullScreenView === "About Us" && <AboutUs />}
          </div>
        </div>
        <ProUpgradeModal
          isOpen={!!showProModal}
          onClose={() => setShowProModal(null)}
          featureName={showProModal || "Pro Feature"}
        />
      </>
    );
  }

  return (
    <>
      <CookieConsent />
      <AdSenseLoader />
      <LocationConsentModal />
      <div className="font-sans">
        <MobileLayout
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          setFullScreenView={handleSetFullScreenView}
          isProOpen={isProOpen}
          setIsProOpen={setIsProOpen}
        >
          {renderContent()}
        </MobileLayout>
      </div>
      <ProUpgradeModal
        isOpen={!!showProModal}
        onClose={() => setShowProModal(null)}
        featureName={showProModal || "Pro Feature"}
      />
      {selectedPlayer && (
        <div className="fixed inset-0 z-[200] bg-white overflow-y-auto">
          <PlayerProfile player={selectedPlayer} onBack={() => setSelectedPlayer(null)} />
        </div>
      )}
    </>
  );
}
