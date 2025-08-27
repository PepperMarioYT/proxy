import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BrowserHeader } from "@/components/browser-header";
import { TabBar } from "@/components/tab-bar";
import { SettingsModal } from "@/components/settings-modal";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Globe, Shield, Zap, TriangleAlert, Home as HomeIcon, RotateCcw } from "lucide-react";

interface ProxyResponse {
  content: string;
  contentType: string;
  title?: string;
  url: string;
}

interface ProxySettings {
  id: string;
  blockAds: boolean;
  javascriptEnabled: boolean;
  loadImages: boolean;
  proxyServer: string;
}

interface BrowserTab {
  id: string;
  title: string;
  url: string;
  favicon: string | null;
  isActive: boolean;
  position: number;
  content: string | null;
  timestamp: Date;
}

export default function Home() {
  const [currentUrl, setCurrentUrl] = useState("");
  const [currentTitle, setCurrentTitle] = useState("New Tab");
  const [activeTab, setActiveTab] = useState<BrowserTab | null>(null);
  const [showWelcome, setShowWelcome] = useState(true);
  const [showContent, setShowContent] = useState(false);
  const [showError, setShowError] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [proxyContent, setProxyContent] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch tabs
  const { data: tabs = [] } = useQuery<BrowserTab[]>({
    queryKey: ["/api/tabs"],
  });

  // Set active tab on initial load
  useEffect(() => {
    if (tabs.length > 0 && !activeTab) {
      const activeTabFromServer = tabs.find(tab => tab.isActive) || tabs[0];
      setActiveTab(activeTabFromServer);
      if (activeTabFromServer.url) {
        setCurrentUrl(activeTabFromServer.url);
        setCurrentTitle(activeTabFromServer.title);
        if (activeTabFromServer.content) {
          setProxyContent(activeTabFromServer.content);
          setShowWelcome(false);
          setShowContent(true);
        }
      }
    }
  }, [tabs, activeTab]);

  // Fetch proxy settings
  const { data: settings } = useQuery<ProxySettings>({
    queryKey: ["/api/proxy/settings"],
  });

  // Proxy fetch mutation
  const proxyMutation = useMutation({
    mutationFn: async (data: { url: string; userAgent?: string }) => {
      const response = await apiRequest("POST", "/api/proxy/fetch", data);
      return response.json() as Promise<ProxyResponse>;
    },
    onSuccess: (data) => {
      setProxyContent(data.content);
      setCurrentTitle(data.title || "Untitled");
      setShowWelcome(false);
      setShowContent(true);
      setShowError(false);
      
      // Update history
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(data.url);
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
      
      toast({
        title: "Success",
        description: `Loaded ${data.title || data.url}`,
      });
    },
    onError: (error: any) => {
      setShowWelcome(false);
      setShowContent(false);
      setShowError(true);
      setErrorMessage(error.message || "Failed to load website");
      
      toast({
        title: "Error",
        description: error.message || "Failed to load website",
        variant: "destructive",
      });
    },
  });

  const handleUrlSubmit = (url: string) => {
    if (!url.trim()) return;
    
    setCurrentUrl(url);
    proxyMutation.mutate({
      url: url,
      userAgent: navigator.userAgent,
    });
  };

  const handlePopularSite = (url: string) => {
    setCurrentUrl(url);
    handleUrlSubmit(url);
  };

  const handleGoBack = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      const prevUrl = history[prevIndex];
      setHistoryIndex(prevIndex);
      setCurrentUrl(prevUrl);
      proxyMutation.mutate({
        url: prevUrl,
        userAgent: navigator.userAgent,
      });
    }
  };

  const handleGoForward = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      const nextUrl = history[nextIndex];
      setHistoryIndex(nextIndex);
      setCurrentUrl(nextUrl);
      proxyMutation.mutate({
        url: nextUrl,
        userAgent: navigator.userAgent,
      });
    }
  };

  const handleRefresh = () => {
    if (currentUrl) {
      proxyMutation.mutate({
        url: currentUrl,
        userAgent: navigator.userAgent,
      });
    }
  };

  const handleGoHome = () => {
    setShowWelcome(true);
    setShowContent(false);
    setShowError(false);
    setCurrentUrl("");
    setCurrentTitle("New Tab");
    setProxyContent("");
  };

  const handleTabChange = (tab: BrowserTab) => {
    setActiveTab(tab);
    setCurrentUrl(tab.url || "");
    setCurrentTitle(tab.title || "New Tab");
    
    if (tab.content) {
      setProxyContent(tab.content);
      setShowWelcome(false);
      setShowContent(true);
      setShowError(false);
    } else if (tab.url) {
      // Load the URL if tab has URL but no content
      proxyMutation.mutate({
        url: tab.url,
        userAgent: navigator.userAgent,
      });
    } else {
      // Show welcome for empty tabs
      setShowWelcome(true);
      setShowContent(false);
      setShowError(false);
    }
  };

  const handleRetryLoad = () => {
    if (currentUrl) {
      handleUrlSubmit(currentUrl);
    }
  };

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < history.length - 1;

  return (
    <div className="flex flex-col h-screen bg-background">
      <TabBar
        onTabChange={handleTabChange}
        activeTabId={activeTab?.id || null}
        currentUrl={currentUrl}
        currentTitle={currentTitle}
      />
      
      <BrowserHeader
        currentUrl={currentUrl}
        onUrlChange={setCurrentUrl}
        onUrlSubmit={handleUrlSubmit}
        onGoBack={handleGoBack}
        onGoForward={handleGoForward}
        onRefresh={handleRefresh}
        onGoHome={handleGoHome}
        onToggleSettings={() => setShowSettings(true)}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        isLoading={proxyMutation.isPending}
        statusMessage={proxyMutation.isPending ? "Loading..." : "Ready"}
      />

      <main className="flex-1 flex flex-col">
        {/* Welcome Screen */}
        {showWelcome && (
          <div className="flex-1 flex items-center justify-center p-8" data-testid="welcome-screen">
            <div className="max-w-2xl mx-auto text-center fade-in">
              <div className="mb-8">
                <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Globe className="w-12 h-12 text-primary" />
                </div>
                <h1 className="text-3xl font-bold mb-4">WebProxy Browser</h1>
                <p className="text-muted-foreground text-lg">
                  Browse the web securely through our proxy service. Enter any URL in the address bar above to get started.
                </p>
              </div>

              {/* Quick Start */}
              <div className="grid md:grid-cols-2 gap-6 mb-8">
                <Card className="p-6">
                  <Shield className="w-8 h-8 text-green-500 mb-3 mx-auto" />
                  <h3 className="font-semibold mb-2">Secure Browsing</h3>
                  <p className="text-sm text-muted-foreground">
                    Your traffic is routed through our secure proxy servers, protecting your privacy and bypassing restrictions.
                  </p>
                </Card>
                <Card className="p-6">
                  <Zap className="w-8 h-8 text-yellow-500 mb-3 mx-auto" />
                  <h3 className="font-semibold mb-2">Fast Performance</h3>
                  <p className="text-sm text-muted-foreground">
                    Optimized content delivery ensures fast loading times for all websites and resources.
                  </p>
                </Card>
              </div>

              {/* Popular Sites */}
              <Card className="p-6">
                <h3 className="font-semibold mb-4">Popular Destinations</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Button
                    variant="secondary"
                    className="h-16 flex flex-col gap-1"
                    onClick={() => handlePopularSite("https://www.google.com")}
                    data-testid="button-popular-google"
                  >
                    <span className="text-lg">🔍</span>
                    <span className="text-sm">Google</span>
                  </Button>
                  <Button
                    variant="secondary"
                    className="h-16 flex flex-col gap-1"
                    onClick={() => handlePopularSite("https://www.github.com")}
                    data-testid="button-popular-github"
                  >
                    <span className="text-lg">👨‍💻</span>
                    <span className="text-sm">GitHub</span>
                  </Button>
                  <Button
                    variant="secondary"
                    className="h-16 flex flex-col gap-1"
                    onClick={() => handlePopularSite("https://www.wikipedia.org")}
                    data-testid="button-popular-wikipedia"
                  >
                    <span className="text-lg">📚</span>
                    <span className="text-sm">Wikipedia</span>
                  </Button>
                  <Button
                    variant="secondary"
                    className="h-16 flex flex-col gap-1"
                    onClick={() => handlePopularSite("https://www.reddit.com")}
                    data-testid="button-popular-reddit"
                  >
                    <span className="text-lg">💬</span>
                    <span className="text-sm">Reddit</span>
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* Content Frame */}
        {showContent && (
          <div className="flex-1" data-testid="content-frame">
            <iframe
              className="w-full h-full border-0"
              srcDoc={proxyContent}
              sandbox="allow-scripts allow-forms allow-popups allow-same-origin"
              title="Proxied Content"
            />
          </div>
        )}

        {/* Error State */}
        {showError && (
          <div className="flex-1 flex items-center justify-center p-8" data-testid="error-state">
            <div className="max-w-md mx-auto text-center">
              <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <TriangleAlert className="w-8 h-8 text-destructive" />
              </div>
              <h2 className="text-xl font-semibold mb-4">Unable to Load Website</h2>
              <p className="text-muted-foreground mb-6" data-testid="text-error-message">
                {errorMessage}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  onClick={handleRetryLoad}
                  disabled={proxyMutation.isPending}
                  data-testid="button-retry"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Try Again
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleGoHome}
                  data-testid="button-home"
                >
                  <HomeIcon className="w-4 h-4 mr-2" />
                  Go Home
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Settings Modal */}
      <SettingsModal
        open={showSettings}
        onOpenChange={setShowSettings}
        settings={settings}
        onSettingsUpdate={() => {
          queryClient.invalidateQueries({ queryKey: ["/api/proxy/settings"] });
        }}
      />

      {/* Mobile Navigation */}
      <div className="md:hidden bg-card border-t border-border p-3">
        <div className="flex items-center justify-around">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleGoBack}
            disabled={!canGoBack}
            data-testid="button-mobile-back"
          >
            ←
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleGoForward}
            disabled={!canGoForward}
            data-testid="button-mobile-forward"
          >
            →
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            data-testid="button-mobile-refresh"
          >
            ↻
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleGoHome}
            data-testid="button-mobile-home"
          >
            🏠
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowSettings(true)}
            data-testid="button-mobile-settings"
          >
            ⚙️
          </Button>
        </div>
      </div>
    </div>
  );
}
