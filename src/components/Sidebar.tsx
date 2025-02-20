import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
} from "@/components/ui/sidebar"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Play } from "lucide-react"
import TransformationOptions from './TransformationOptions';

interface SidebarComponentProps {
  isPolling: boolean;
  progress: number;
  status: string;
  handleRunPipeline: () => void;
  uploadedImagesLength: number;
  selectedGeojsonFilename: string;
}

export default function SidebarComponent({
  isPolling,
  progress,
  status,
  handleRunPipeline,
  uploadedImagesLength,
  selectedGeojsonFilename,
}: SidebarComponentProps) {
  return (
    <Sidebar className="flex flex-col h-full">
      <div className="flex-grow overflow-auto">
        <Tabs defaultValue="preprocessing" className="w-full overflow-auto">
          <SidebarHeader>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="preprocessing" className="rounded-lg">
                Preprocessing
              </TabsTrigger>
              <TabsTrigger value="transformation" className="rounded-lg">
                Transformation
              </TabsTrigger>
            </TabsList>
          </SidebarHeader>
          <SidebarContent>
            <TabsContent value="preprocessing" className="mt-0">
              <div className="flex-1 overflow-auto p-4">
                {/* ...existing content... */}
              </div>
            </TabsContent>
            <TabsContent value="transformation" className="mt-0">
              <div className="flex-1 overflow-auto p-4">
                <TransformationOptions />
              </div>
            </TabsContent>
          </SidebarContent>
        </Tabs>
      </div>
      <SidebarFooter>
        <div className="border-t p-4">
          {isPolling && (
            <div className="mb-4">
              <Progress value={progress} />
              <p className="mt-2 text-center">{status} - {progress}%</p>
            </div>
          )}
          <Button
            className="w-full gap-2"
            onClick={handleRunPipeline}
            disabled={uploadedImagesLength === 0 || !selectedGeojsonFilename}
          >
            <Play className="h-4 w-4" />
            Run Preprocessing Pipeline
          </Button>
          {status && !isPolling && <p className="mt-2 text-center">{status}</p>}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
