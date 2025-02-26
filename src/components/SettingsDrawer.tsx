import React, { useState, useEffect } from 'react';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger, DrawerClose } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from 'sonner';

interface SettingsDrawerProps {
  batchSize: number;
  setBatchSize: (value: number) => void;
  apiBaseUrl: string;
  setApiBaseUrl: (value: string) => void;
  pageSize: number;
  setPageSize: (value: number) => void;
  onApply: () => void;
}

const SettingsDrawer: React.FC<SettingsDrawerProps> = ({ batchSize, setBatchSize, apiBaseUrl, setApiBaseUrl, pageSize, setPageSize, onApply }) => {
  // Create local state to track form values
  const [localBatchSize, setLocalBatchSize] = useState(batchSize);
  const [localApiBaseUrl, setLocalApiBaseUrl] = useState(apiBaseUrl);
  const [localPageSize, setLocalPageSize] = useState(pageSize);
  const [isOpen, setIsOpen] = useState(false);

  // Update local state when props change or drawer opens
  useEffect(() => {
    if (isOpen) {
      setLocalBatchSize(batchSize);
      setLocalApiBaseUrl(apiBaseUrl);
      setLocalPageSize(pageSize);
    }
  }, [batchSize, apiBaseUrl, pageSize, isOpen]);

  // Handle the apply action
  const handleApply = () => {
    // Update the actual settings
    setBatchSize(localBatchSize);
    setApiBaseUrl(localApiBaseUrl);
    setPageSize(localPageSize);
    
    // Call the onApply callback
    onApply();
    
    // Show confirmation toast
    toast.success('Settings applied successfully');
    
    // Close the drawer
    setIsOpen(false);
  };

  return (
    <Drawer open={isOpen} onOpenChange={setIsOpen}>
      <DrawerTrigger asChild>
        <Button variant="outline" size="sm" className="ml-auto gap-1.5">
          <Settings className="h-4 w-4" />
          Settings
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="text-foreground">Preprocessor Settings</DrawerTitle>
          <DrawerDescription className="text-muted-foreground">
            Configure global settings for the image preprocessor.
          </DrawerDescription>
        </DrawerHeader>
        <div className="grid gap-4 p-4">
          <div className="grid gap-2">
            <Label htmlFor="batch-size" className="text-foreground">Batch Size</Label>
            <Input
              id="batch-size"
              type="number"
              value={localBatchSize}
              onChange={(e) => setLocalBatchSize(Number(e.target.value))}
              min={1}
              className="text-foreground"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="api-base-url" className="text-foreground">API Base URL</Label>
            <Input
              id="api-base-url"
              type="text"
              value={localApiBaseUrl}
              onChange={(e) => setLocalApiBaseUrl(e.target.value)}
              className="text-foreground"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="page-size" className="text-foreground">Page Size</Label>
            <Input
              id="page-size"
              type="number"
              value={localPageSize}
              onChange={(e) => setLocalPageSize(Number(e.target.value))}
              min={1}
              className="text-foreground"
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleApply} variant="default" className="flex-1">
              Apply
            </Button>
            <DrawerClose asChild>
              <Button variant="outline" className="flex-1">
                Cancel
              </Button>
            </DrawerClose>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default SettingsDrawer;
