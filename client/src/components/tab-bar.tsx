import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { X, Plus, Globe } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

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

interface TabBarProps {
  onTabChange: (tab: BrowserTab) => void;
  activeTabId: string | null;
  currentUrl: string;
  currentTitle: string;
}

export function TabBar({ onTabChange, activeTabId, currentUrl, currentTitle }: TabBarProps) {
  const [isDragging, setIsDragging] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch tabs
  const { data: tabs = [] } = useQuery<BrowserTab[]>({
    queryKey: ["/api/tabs"],
  });

  // Create new tab mutation
  const createTabMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/tabs", {
        title: "New Tab",
        url: "",
        favicon: "",
        isActive: true,
        position: tabs.length,
        content: null,
      });
      return response.json() as Promise<BrowserTab>;
    },
    onSuccess: (newTab) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tabs"] });
      onTabChange(newTab);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create new tab",
        variant: "destructive",
      });
    },
  });

  // Close tab mutation
  const closeTabMutation = useMutation({
    mutationFn: async (tabId: string) => {
      const response = await apiRequest("DELETE", `/api/tabs/${tabId}`);
      return response.json();
    },
    onSuccess: (_, tabId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tabs"] });
      
      // If the closed tab was active, switch to another tab
      if (tabId === activeTabId && tabs.length > 1) {
        const remainingTabs = tabs.filter(tab => tab.id !== tabId);
        if (remainingTabs.length > 0) {
          onTabChange(remainingTabs[0]);
        }
      }
    },
    onError: () => {
      toast({
        title: "Error", 
        description: "Failed to close tab",
        variant: "destructive",
      });
    },
  });

  // Activate tab mutation
  const activateTabMutation = useMutation({
    mutationFn: async (tabId: string) => {
      const response = await apiRequest("POST", `/api/tabs/${tabId}/activate`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tabs"] });
    },
  });

  // Update tab mutation
  const updateTabMutation = useMutation({
    mutationFn: async ({ tabId, updates }: { tabId: string; updates: Partial<BrowserTab> }) => {
      const response = await apiRequest("PATCH", `/api/tabs/${tabId}`, updates);
      return response.json() as Promise<BrowserTab>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tabs"] });
    },
  });

  const handleTabClick = (tab: BrowserTab) => {
    if (tab.id !== activeTabId) {
      activateTabMutation.mutate(tab.id);
      onTabChange(tab);
    }
  };

  const handleCloseTab = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    if (tabs.length > 1) {
      closeTabMutation.mutate(tabId);
    } else {
      toast({
        title: "Cannot close tab",
        description: "You must have at least one tab open",
        variant: "destructive",
      });
    }
  };

  const handleNewTab = () => {
    createTabMutation.mutate();
  };

  // Update current tab when URL or title changes
  if (activeTabId && (currentUrl || currentTitle)) {
    const activeTab = tabs.find(tab => tab.id === activeTabId);
    if (activeTab && (activeTab.url !== currentUrl || activeTab.title !== currentTitle)) {
      updateTabMutation.mutate({
        tabId: activeTabId,
        updates: {
          url: currentUrl,
          title: currentTitle || "Untitled",
        },
      });
    }
  }

  const sortedTabs = tabs.sort((a, b) => a.position - b.position);

  return (
    <div className="bg-card border-b border-border">
      <div className="flex items-center">
        {/* Tab list */}
        <div className="flex-1 flex items-center overflow-x-auto scrollbar-hide">
          {sortedTabs.map((tab) => (
            <div
              key={tab.id}
              className={cn(
                "group flex items-center gap-2 px-3 py-2 min-w-[200px] max-w-[280px] border-r border-border cursor-pointer select-none transition-colors",
                tab.isActive || tab.id === activeTabId
                  ? "bg-background"
                  : "bg-muted/50 hover:bg-muted",
                isDragging && "opacity-50"
              )}
              onClick={() => handleTabClick(tab)}
              data-testid={`tab-${tab.id}`}
            >
              {/* Favicon */}
              <div className="w-4 h-4 flex-shrink-0">
                {tab.favicon ? (
                  <img src={tab.favicon} alt="" className="w-full h-full rounded-sm" />
                ) : (
                  <Globe className="w-4 h-4 text-muted-foreground" />
                )}
              </div>

              {/* Tab title */}
              <span className="flex-1 truncate text-sm">
                {tab.title || "New Tab"}
              </span>

              {/* Close button */}
              {sortedTabs.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-4 h-4 p-0 opacity-0 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive transition-all"
                  onClick={(e) => handleCloseTab(e, tab.id)}
                  data-testid={`close-tab-${tab.id}`}
                >
                  <X className="w-3 h-3" />
                </Button>
              )}
            </div>
          ))}
        </div>

        {/* New tab button */}
        <Button
          variant="ghost"
          size="sm"
          className="px-3 py-2 border-r border-border hover:bg-muted"
          onClick={handleNewTab}
          disabled={createTabMutation.isPending}
          data-testid="button-new-tab"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}