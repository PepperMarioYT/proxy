import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InstallButton } from "@/components/install-button";
import { ArrowLeft, ArrowRight, RotateCcw, Home, Globe, Settings, Loader2 } from "lucide-react";

interface BrowserHeaderProps {
  currentUrl: string;
  onUrlChange: (url: string) => void;
  onUrlSubmit: (url: string) => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onRefresh: () => void;
  onGoHome: () => void;
  onToggleSettings: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  isLoading: boolean;
  statusMessage: string;
}

export function BrowserHeader({
  currentUrl,
  onUrlChange,
  onUrlSubmit,
  onGoBack,
  onGoForward,
  onRefresh,
  onGoHome,
  onToggleSettings,
  canGoBack,
  canGoForward,
  isLoading,
  statusMessage,
}: BrowserHeaderProps) {
  const [inputUrl, setInputUrl] = useState(currentUrl);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      onUrlSubmit(inputUrl);
    }
  };

  const handleGoClick = () => {
    onUrlSubmit(inputUrl);
  };

  return (
    <header className="bg-card border-b border-border shadow-sm">
      <div className="flex items-center px-4 py-3 gap-3">
        {/* Navigation Controls */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={onGoBack}
            disabled={!canGoBack}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onGoForward}
            disabled={!canGoForward}
            data-testid="button-forward"
          >
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={isLoading}
            data-testid="button-refresh"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onGoHome}
            data-testid="button-home"
          >
            <Home className="w-4 h-4" />
          </Button>
        </div>

        {/* Address Bar */}
        <div className="flex-1 flex items-center">
          <div className="flex-1 flex items-center bg-secondary border border-border rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
            <Globe className="w-4 h-4 text-muted-foreground mr-3" />
            <Input
              type="url"
              placeholder="Enter website URL (e.g., https://example.com)"
              className="flex-1 bg-transparent border-0 outline-none shadow-none focus-visible:ring-0"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              onKeyPress={handleKeyPress}
              data-testid="input-url"
            />
            <Button
              size="sm"
              onClick={handleGoClick}
              disabled={isLoading || !inputUrl.trim()}
              data-testid="button-go"
            >
              Go
            </Button>
          </div>
        </div>

        {/* Additional Controls */}
        <div className="flex items-center gap-2">
          {isLoading && (
            <div className="loading-indicator" data-testid="loading-indicator">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
            </div>
          )}
          
          <InstallButton />
          
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleSettings}
            data-testid="button-settings"
          >
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Status Bar */}
      <div className="px-4 py-1 bg-muted/50 border-t border-border text-xs text-muted-foreground flex items-center justify-between">
        <span data-testid="text-status">{statusMessage}</span>
        <span className="flex items-center gap-1" data-testid="text-connection">
          <span className="w-2 h-2 bg-green-500 rounded-full"></span>
          Secure Connection
        </span>
      </div>
    </header>
  );
}
