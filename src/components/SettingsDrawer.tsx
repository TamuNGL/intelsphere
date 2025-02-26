import React, { useState } from 'react';
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
  const [isOpen, setIsOpen] = useState(false);
  
  const handleApply = () => {
    onApply();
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
              value={batchSize}
              onChange={(e) => setBatchSize(Number(e.target.value))}
              min={1}
              className="text-foreground"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="api-base-url" className="text-foreground">API Base URL</Label>
            <Input
              id="api-base-url"
              type="text"
              value={apiBaseUrl}
              onChange={(e) => setApiBaseUrl(e.target.value)}
              className="text-foreground"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="page-size" className="text-foreground">Page Size</Label>
            <Input
              id="page-size"
              type="number"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              min={1}
              className="text-foreground"
            />
          </div>
          <DrawerClose asChild>
            <Button onClick={handleApply} variant="outline" className="w-full">
              Apply
            </Button>
          </DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default SettingsDrawer;
