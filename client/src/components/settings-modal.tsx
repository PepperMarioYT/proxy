import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { X } from "lucide-react";

interface ProxySettings {
  id: string;
  blockAds: boolean;
  javascriptEnabled: boolean;
  loadImages: boolean;
  proxyServer: string;
}

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings?: ProxySettings;
  onSettingsUpdate: () => void;
}

export function SettingsModal({
  open,
  onOpenChange,
  settings,
  onSettingsUpdate,
}: SettingsModalProps) {
  const [localSettings, setLocalSettings] = useState({
    blockAds: settings?.blockAds ?? true,
    javascriptEnabled: settings?.javascriptEnabled ?? true,
    loadImages: settings?.loadImages ?? true,
    proxyServer: settings?.proxyServer ?? "auto",
  });

  const { toast } = useToast();

  const updateSettingsMutation = useMutation({
    mutationFn: async (newSettings: Omit<ProxySettings, "id">) => {
      const response = await apiRequest("PATCH", "/api/proxy/settings", newSettings);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Settings Updated",
        description: "Your proxy settings have been saved successfully.",
      });
      onSettingsUpdate();
      onOpenChange(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update settings. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateSettingsMutation.mutate(localSettings);
  };

  const handleClose = () => {
    // Reset to original settings
    if (settings) {
      setLocalSettings({
        blockAds: settings.blockAds,
        javascriptEnabled: settings.javascriptEnabled,
        loadImages: settings.loadImages,
        proxyServer: settings.proxyServer,
      });
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Proxy Settings</DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              data-testid="button-close-settings"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label htmlFor="proxy-server">Proxy Server</Label>
            <Select
              value={localSettings.proxyServer}
              onValueChange={(value) =>
                setLocalSettings({ ...localSettings, proxyServer: value })
              }
              data-testid="select-proxy-server"
            >
              <SelectTrigger>
                <SelectValue placeholder="Select proxy server" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Auto (Recommended)</SelectItem>
                <SelectItem value="us-east">US East Coast</SelectItem>
                <SelectItem value="us-west">US West Coast</SelectItem>
                <SelectItem value="europe">Europe</SelectItem>
                <SelectItem value="asia">Asia Pacific</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="block-ads">Block Ads</Label>
              <Switch
                id="block-ads"
                checked={localSettings.blockAds}
                onCheckedChange={(checked) =>
                  setLocalSettings({ ...localSettings, blockAds: checked })
                }
                data-testid="switch-block-ads"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="javascript-enabled">JavaScript Enabled</Label>
              <Switch
                id="javascript-enabled"
                checked={localSettings.javascriptEnabled}
                onCheckedChange={(checked) =>
                  setLocalSettings({ ...localSettings, javascriptEnabled: checked })
                }
                data-testid="switch-javascript"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="load-images">Load Images</Label>
              <Switch
                id="load-images"
                checked={localSettings.loadImages}
                onCheckedChange={(checked) =>
                  setLocalSettings({ ...localSettings, loadImages: checked })
                }
                data-testid="switch-load-images"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button
            variant="secondary"
            onClick={handleClose}
            data-testid="button-cancel-settings"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={updateSettingsMutation.isPending}
            data-testid="button-save-settings"
          >
            {updateSettingsMutation.isPending ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
