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
import { Play, CheckCircle2, AlertCircle, Loader2 } from "lucide-react"
import TransformationOptions from './TransformationOptions';
import { cn } from '@/lib/utils';

interface SidebarComponentProps {
  isPolling: boolean;
  progress: number;
  status: string;
  handleRunPipeline: () => void;
  uploadedImagesLength: number;
  selectedGeojsonFilename: string;
}

// Progress step mapping
const getProgressStep = (progress: number): { step: string; description: string } => {
  if (progress < 10) {
    return { step: "Initializing", description: "Loading dataset..." };
  } else if (progress < 30) {
    return { step: "Processing data", description: "Cleaning and organizing data..." };
  } else if (progress < 50) {
    return { step: "Extracting features", description: "Extracting bounding boxes..." };
  } else if (progress < 60) {
    return { step: "Categorizing", description: "Categorizing objects..." };
  } else if (progress < 70) {
    return { step: "Processing images", description: "Cropping and updating images..." };
  } else if (progress < 80) {
    return { step: "Preparing dataset", description: "Preparing final dataset..." };
  } else if (progress < 85) {
    return { step: "Creating DataLoader", description: "Organizing data for processing..." };
  } else if (progress < 95) {
    return { step: "Saving results", description: "Saving preprocessed images..." };
  } else {
    return { step: "Finalizing", description: "Creating thumbnails and completing..." };
  }
};

export default function SidebarComponent({
  isPolling,
  progress,
  status,
  handleRunPipeline,
  uploadedImagesLength,
  selectedGeojsonFilename,
}: SidebarComponentProps) {
  // Get the current step information based on progress
  const progressInfo = getProgressStep(progress);
  const [isInitiating, setIsInitiating] = React.useState(false);
  
  // Determine status icon
  const StatusIcon = () => {
    if (status === "Completed") return <CheckCircle2 className="h-5 w-5" />;
    if (status === "Failed") return <AlertCircle className="h-5 w-5 text-red-500" />;
    if (isPolling || isInitiating) return <Loader2 className="h-5 w-5 animate-spin" />;
    return null;
  };

  const onRunPipeline = async () => {
    setIsInitiating(true);
    try {
      await handleRunPipeline();
    } finally {
      // We'll keep isInitiating true until isPolling becomes true in the parent
      // which will happen once the backend responds and polling starts
    }
  };

  // When isPolling becomes true, we can reset isInitiating
  React.useEffect(() => {
    if (isPolling) {
      setIsInitiating(false);
    }
  }, [isPolling]);

  const isProcessing = isPolling || isInitiating;
  const initialProgressDisplay = isInitiating && !isPolling ? (
    <div className="mb-4 space-y-2">
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-medium">Preparing</span>
        <span className="text-sm font-medium">0%</span>
      </div>
      <Progress 
        value={0} 
        className="h-2.5 transition-all duration-300 bg-muted"
      />
      <div className="flex items-center gap-2">
        <Loader2 className="h-5 w-5 animate-spin" />
        <div className="space-y-0.5">
          <p className="text-sm font-medium">Initializing</p>
          <p className="text-xs text-muted-foreground">Configuring pipeline...</p>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <Sidebar className="flex flex-col h-full">
      <div className="flex-grow overflow-auto">
        <Tabs defaultValue="transformation" className="w-full overflow-auto">
          <SidebarContent>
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
            <div className="mb-4 space-y-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">{progressInfo.step}</span>
                <span className="text-sm font-medium">{progress}%</span>
              </div>
              <Progress 
                value={progress} 
                className={cn(
                  "h-2.5 transition-all duration-300",
                  progress < 50 ? "bg-muted" : "bg-muted-foreground/30",
                  status === "Failed" && "bg-destructive/20"
                )}
              />
              <div className="flex items-center gap-2">
                <StatusIcon />
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">{status}</p>
                  <p className="text-xs text-muted-foreground">{progressInfo.description}</p>
                </div>
              </div>
            </div>
          )}
          
          {initialProgressDisplay}
          
          <Button
            className="w-full gap-2"
            onClick={onRunPipeline}
            disabled={uploadedImagesLength === 0 || !selectedGeojsonFilename || isProcessing}
          >
            {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {isInitiating ? "Configuring..." : isPolling ? "Processing..." : "Run Preprocessing Pipeline"}
          </Button>
          {status && !isProcessing && (
            <div className="mt-2 flex items-center justify-center gap-1.5">
              <StatusIcon />
              <p className="text-center text-sm">{status}</p>
            </div>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
