"use client"
import React, { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import axios from 'axios';
import { API_BASE_URL, PAGE_SIZE } from "../constants";
import {
  Image as ImageIcon,
  Layers,
  Zap,
  Sun,
  Settings,
  HelpCircle,
  User,
  Play,
  Moon,
  ScanEye,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Configuration, TransformationConfig } from '@/hooks/types';
import 'react-lazy-load-image-component/src/effects/blur.css';
import useDebounce from "@/hooks/useDebounce"
import 'leaflet/dist/leaflet.css';
import useLocalStorage from "@/hooks/useLocalStorage";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar"
import { toggleSidebarExternally } from "@/components/ui/sidebarControl"
import ImageBrowser from '../components/ImageBrowser'
import GeojsonBrowser from '../components/GeojsonBrowser';
import useImages from '@/hooks/useImages';
import useGeojson from '@/hooks/useGeojson';
import 'maplibre-gl/dist/maplibre-gl.css';
import PreprocessedImagesBrowser from '../components/PreprocessedImagesBrowser';
import usePreprocessedImages from '@/hooks/usePreprocessedImages';
import TransformationOptions from '../components/TransformationOptions';
import useTransformationOptions from '@/hooks/useTransformationOptions';

// Dynamically import the Map component
const Map = dynamic(() => import('../components/Map'), { ssr: false });

export default function SatelliteImagePreprocessor() {
  const {
    searchQuery,
    uploadedImages, 
    setUploadedImages,
    setTotalImages,
    setCurrentPage,
    setIsLoading,
    setErrorMessage,
    selectedImageId, 
    setSelectedImageId,
    setSelectedImage,
    setThumbnailUrls
  } = useImages();

  const geojson = useGeojson(); // <-- single instance here

  const {
    setPreprocessedImages,
    fetchPreprocessedImages,
  } = usePreprocessedImages();

  const {
    enableCropping,
    cropSize,
    enableResize,
    resizeImageSize,
    brightnessValue,
    contrastValue,
    saturationValue,
    hueValue,
    rotationMinValue,
    rotationMaxValue,
    scaleMinValue,
    scaleMaxValue,
    affineDegrees,
    affineTranslateX,
    affineTranslateY,
    affineScaleX,
    affineScaleY,
    blurSigma,
    gaussianBlurKernel,
    horizontalFlipProbability,
    verticalFlipProbability,
    colorJitterProbability,
    rotationProbability,
    randomResizedCropProbability,
    randomAffineProbability,
    randomGrayscaleProbability,
    gaussianBlurProbability,
    enableHorizontalFlip,
    enableVerticalFlip,
    enableColorJitter,
    enableRotation,
    enableRandomResizedCrop,
    enableRandomAffine,
    enableRandomGrayscale,
    enableGaussianBlur,
    enableNormalization,
  } = useTransformationOptions();
  
  const [isDarkMode, setIsDarkMode] = useLocalStorage<boolean>("isDarkMode", false);

  const [progress, setProgress] = useState<number>(0)
  const [isPolling, setIsPolling] = useState<boolean>(false)
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null)

  const [showMap, setShowMap] = useLocalStorage<boolean>("showMap", true);
  const [batchSize, setBatchSize] = useLocalStorage<number>("batchSize", 32);
  const [status, setStatus] = useState<string>("")
  const debouncedGeojsonSearchQuery = useDebounce(geojson.geojsonSearchQuery, 500);


  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDarkMode]);

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode)
  }

  useEffect(() => {
    fetchUploadedImages();
  }, []);

  useEffect(() => {
    geojson.fetchUploadedGeojsonFiles();
  }, []);

  useEffect(() => {
    geojson.fetchUploadedGeojsonFiles(1);
  }, [debouncedGeojsonSearchQuery]);

  const fetchUploadedImages = async (page = 1) => {
    setIsLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/uploaded-images/`, {
        params: { page, page_size: PAGE_SIZE, search: searchQuery },
      });
      const { images, total } = response.data;
      setUploadedImages(images);
      setTotalImages(total);
      setCurrentPage(page);
      // Set the selected image if not already set
      if (!selectedImageId && images.length > 0) {
        setSelectedImageId(images[0].filename);
        setSelectedImage(images[0].image_url);
      }
    } catch (error) {
      setErrorMessage('Failed to load images.');
      console.error('Error fetching uploaded images:', error);
    } finally {
      setIsLoading(false);
    }
  };


  const configurePreprocessor = async () => {
    try {
      const transformationConfig: { [key: string]: TransformationConfig } = {
        random_horizontal_flip: {
          enabled: enableHorizontalFlip,
          probability: horizontalFlipProbability,
          parameters: {},
        },
        random_vertical_flip: {
          enabled: enableVerticalFlip,
          probability: verticalFlipProbability,
          parameters: {},
        },
        color_jitter: {
          enabled: enableColorJitter,
          probability: colorJitterProbability,
          parameters: {
            brightness: brightnessValue,
            contrast: contrastValue,
            saturation: saturationValue,
            hue: hueValue,
          },
        },
        random_rotation: {
          enabled: enableRotation,
          probability: rotationProbability,
          parameters: {
            min_degree: rotationMinValue,
            max_degree: rotationMaxValue,
          },
        },
        random_resized_crop: {
          enabled: enableRandomResizedCrop,
          probability: randomResizedCropProbability,
          parameters: {
            size: resizeImageSize,
            scale: [scaleMinValue, scaleMaxValue],
            ratio: [0.75, 1.3333],
          },
        },
        random_affine: {
          enabled: enableRandomAffine,
          probability: randomAffineProbability,
          parameters: {
            degrees: affineDegrees,
            translate: [affineTranslateX, affineTranslateY],
            scale: [affineScaleX, affineScaleY],
          },
        },
        random_grayscale: {
          enabled: enableRandomGrayscale,
          probability: randomGrayscaleProbability,
          parameters: {},
        },
        gaussian_blur: {
          enabled: enableGaussianBlur,
          probability: gaussianBlurProbability,
          parameters: {
            kernel_size: gaussianBlurKernel,
            sigma: blurSigma,
          },
        },
      };

      const config: Configuration = {
        batch_size: batchSize,
        enable_cropping: enableCropping,
        crop_size: cropSize,
        enable_resize: enableResize,
        resize_image_size: resizeImageSize,
        use_normalization: enableNormalization,
        random_horizontal_flip: transformationConfig.random_horizontal_flip,
        random_vertical_flip: transformationConfig.random_vertical_flip,
        color_jitter: transformationConfig.color_jitter,
        random_rotation: transformationConfig.random_rotation,
        random_resized_crop: transformationConfig.random_resized_crop,
        random_affine: transformationConfig.random_affine,
        random_grayscale: transformationConfig.random_grayscale,
        gaussian_blur: transformationConfig.gaussian_blur,
        geojson_filename: geojson.selectedGeojsonFilename || "",
      };

      const response = await axios.post(`${API_BASE_URL}/configure/`, config, {
        headers: { "Content-Type": "application/json" },
      });
      console.log(response.data);
    } catch (error) {
      console.error(error);
      alert("Failed to update configuration. Check the console for details.");
    }
  };

  const runPreprocessing = async () => {
    try {
      const response = await axios.post(`${API_BASE_URL}/run-preprocessing/`);
      console.log(response.data);
      setStatus(response.data.status);
      setProgress(0); // Reset progress
      startPolling(); // Start polling for progress updates
    } catch (error) {
      console.error(error);
      setStatus('Preprocessing failed');
    }
  };

  const handleRunPipeline = async () => {
    await configurePreprocessor();
    await runPreprocessing();

    // Clear existing thumbnail URLs and preprocessed images
    setThumbnailUrls([]);
    setPreprocessedImages([]);

    // Start polling for status updates
    startPolling();
  };

  // Function to fetch the current status and progress
  const fetchStatus = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/status/`);
      const data = response.data;
      const progressStr: string = data.progress; // e.g., "50%"
      const statusStr: string = data.status; // e.g., "Running", "Completed"

      // Parse the progress string to extract the numerical value
      const progressValue = parseInt(progressStr.replace('%', ''), 10);
      setProgress(isNaN(progressValue) ? 0 : progressValue);
      setStatus(statusStr);

      // Stop polling if completed or failed
      if (statusStr === 'Completed' || statusStr === 'Failed') {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
        setIsPolling(false);

        // Fetch preprocessed images to update thumbnails
        await fetchPreprocessedImages(1);
        // Refresh the GeoJSON list
        await geojson.fetchUploadedGeojsonFiles(geojson.currentGeojsonPage);
        // Dispatch events to notify components to refresh their lists
        window.dispatchEvent(new Event('geojsonUpdated'));
        window.dispatchEvent(new Event('preprocessedUpdated'));
      }
    } catch (error) {
      console.error('Error fetching status:', error);
    }
  };

  // Function to start polling
  const startPolling = () => {
    if (pollingIntervalRef.current) return; // Already polling
    pollingIntervalRef.current = setInterval(fetchStatus, 2000); // Poll every 2 seconds
    setIsPolling(true);
  };

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  const debouncedSearchQuery = useDebounce(searchQuery, 500)

  useEffect(() => {
    fetchUploadedImages(1)
  }, [debouncedSearchQuery])

  return (
    <div className="grid h-screen w-full pl-[56px] bg-background text-foreground relative overflow-hidden">
      <aside className="fixed inset-y-0 left-0 z-20 flex h-full w-14 flex-col border-r bg-background/80 backdrop-blur-sm">
        <div className="border-b p-2">
          <Button variant="outline" size="icon" aria-label="Home">
            <ImageIcon className="h-5 w-5 fill-foreground" />
          </Button>
        </div>
          <nav className="grid gap-1 p-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-lg bg-muted"
                  aria-label="Preprocessor"
                  onClick={toggleSidebarExternally}
                >
                  <Layers className="h-5 w-5" />
                </Button>

              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                Preprocessor
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-lg"
                  aria-label="Transformation"
                >
                  <Zap className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                Model
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-lg"
                  aria-label="Classification"
                >
                  <ScanEye className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                Classification
              </TooltipContent>
            </Tooltip>
          </nav>
          <nav className="mt-auto grid gap-1 p-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="mt-auto rounded-lg"
                  aria-label="Help"
                >
                  <HelpCircle className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                Help
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="mt-auto rounded-lg"
                  aria-label="Account"
                >
                  <User className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                Account
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="mt-auto rounded-lg"
                  aria-label="Toggle Theme"
                  onClick={toggleTheme}
                >
                  {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                Toggle Theme
              </TooltipContent>
            </Tooltip>
          </nav>
      </aside>

      <div className="flex flex-col h-full overflow-hidden">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-4 border-b bg-background/80 backdrop-blur-sm px-6">
          <h1 className="text-lg font-semibold text-foreground">Satellite Image Preprocessor</h1>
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
        </header>
        <main className="flex flex-1 overflow-hidden">
          <div className="flex border-r bg-background/80 backdrop-blur-sm">
              <Sidebar className="flex flex-col h-full">
                <div className="flex-grow overflow-auto">
                  <Tabs defaultValue="preprocessing" className="w-full overflow-auto">
                    <SidebarHeader>
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="preprocessing" className="rounded-lg">Preprocessing</TabsTrigger>
                        <TabsTrigger value="transformation" className="rounded-lg">Transformation</TabsTrigger>
                      </TabsList>
                    </SidebarHeader>
                    <SidebarContent>
                      <TabsContent value="preprocessing" className="mt-0">
                        <div className="flex-1 overflow-auto p-4">
                        </div>
                      </TabsContent>
                      <TabsContent value="transformation" className="mt-0">
                        <div className="flex-1 overflow-auto p-4">
                          <TransformationOptions/>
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
                      disabled={uploadedImages.length === 0 || !geojson.selectedGeojsonFilename}
                    >
                      <Play className="h-4 w-4" />
                      Run Preprocessing Pipeline
                    </Button>
                    {status && !isPolling && <p className="mt-2 text-center">{status}</p>}
                  </div>
                </SidebarFooter>
              </Sidebar>
          </div>


          <div className="flex-1 overflow-auto">

            {showMap && (
              <div className="h-3/4 border overflow-hidden w-full">
                <Map />
              </div>
            )}

            <ImageBrowser />
            <GeojsonBrowser geojson={geojson} />  {/* pass the geojson object */}
            <PreprocessedImagesBrowser />
          </div>
        </main>
      </div>
    </div>
  )
}