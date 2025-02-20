import React from 'react';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface SettingsDrawerProps {
  batchSize: number;
  setBatchSize: (value: number) => void;
}

const SettingsDrawer: React.FC<SettingsDrawerProps> = ({ batchSize, setBatchSize }) => {
  return (
    <Drawer>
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
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default SettingsDrawer;
