"use client"
import React, { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import axios from 'axios';
import useSettings from "@/hooks/useSettings";
import { Configuration, TransformationConfig } from '@/hooks/types';
import 'react-lazy-load-image-component/src/effects/blur.css';
import useDebounce from "@/hooks/useDebounce"
import 'leaflet/dist/leaflet.css';
import useLocalStorage from "@/hooks/useLocalStorage";
import ImageBrowser from '../components/ImageBrowser'
import GeojsonBrowser from '../components/GeojsonBrowser';
import useImages from '@/hooks/useImages';
import useGeojson from '@/hooks/useGeojson';
import 'maplibre-gl/dist/maplibre-gl.css';
import PreprocessedImagesBrowser from '../components/PreprocessedImagesBrowser';
import usePreprocessedImages from '@/hooks/usePreprocessedImages';
import useTransformationOptions from '@/hooks/useTransformationOptions';
import SidebarComponent from '../components/Sidebar';
import SettingsDrawer from '../components/SettingsDrawer';
import NavigationSidebar from '../components/NavigationSidebar';
import { TransformationOptionsProvider } from "@/components/context/TransformationOptionsContext";
import { ClassDistribution } from "@/components/ClassDistribution";
import { ImageVisualization } from "@/components/ImageVisualization";
import Diffusion from "@/components/ModelBasedAugmentation";
import { DatasetStatistics } from "@/components/DatasetStatistics";

// Dynamically import the Map component
const Map = dynamic(() => import('../components/Map'), { ssr: false });

export default function SatelliteImagePreprocessor() {
  return (
    <TransformationOptionsProvider>
      <SatelliteImagePreprocessorInner />
    </TransformationOptionsProvider>
  )
}

function SatelliteImagePreprocessorInner() {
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

  const [activeTabState, setActiveTabState] = useLocalStorage<"database" | "map" | "visualization" | "augmentation" | "diffusion">("activeTab", "database");

  const setActiveTab = (newTab: "database" | "map" | "visualization" | "augmentation" | "diffusion") => {
    setActiveTabState(newTab);
  };

  const [status, setStatus] = useState<string>("")
  const debouncedGeojsonSearchQuery = useDebounce(geojson.geojsonSearchQuery, 500);

  const { apiBaseUrl, pageSize, batchSize, setApiBaseUrl, setPageSize, setBatchSize, applySettings } = useSettings();

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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
      const response = await axios.get(`${apiBaseUrl}/uploaded-images/`, {
        params: { page, page_size: pageSize, search: searchQuery },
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
            scale: [Math.min(affineScaleX, affineScaleY), Math.max(affineScaleX, affineScaleY)],
            shear: [0, 0],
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

      const response = await axios.post(`${apiBaseUrl}/configure/`, config, {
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
      const response = await axios.post(`${apiBaseUrl}/run-preprocessing/`);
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
      const response = await axios.get(`${apiBaseUrl}/status/`);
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
        
        // Clear any browser cache for image thumbnails
        const cacheTimestamp = Date.now();
        
        // Refresh the GeoJSON list
        await geojson.fetchUploadedGeojsonFiles(geojson.currentGeojsonPage);
        
        // Dispatch events to notify components to refresh their lists
        window.dispatchEvent(new Event('geojsonUpdated'));
        window.dispatchEvent(new Event('preprocessedUpdated'));
        
        // Add a small delay to ensure all thumbnails are generated on the server before refreshing
        setTimeout(() => {
          fetchPreprocessedImages(1);
          window.dispatchEvent(new Event('preprocessedUpdated'));
        }, 1000);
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

  // Add event listener for image uploads and deletions
  useEffect(() => {
    const handleImagesUploaded = () => {
      console.log("Images uploaded event detected");
      fetchUploadedImages(1);
    };
    
    const handleImagesDeleted = () => {
      console.log("Images deleted event detected");
      fetchUploadedImages(1);
    };
    
    window.addEventListener('imagesUploaded', handleImagesUploaded);
    window.addEventListener('imagesDeleted', handleImagesDeleted);
    
    return () => {
      window.removeEventListener('imagesUploaded', handleImagesUploaded);
      window.removeEventListener('imagesDeleted', handleImagesDeleted);
    };
  }, []);

  const debouncedSearchQuery = useDebounce(searchQuery, 500)

  useEffect(() => {
    fetchUploadedImages(1)
  }, [debouncedSearchQuery])

  // Define an onApply handler to refresh settings if needed
  const handleApplySettings = () => {
    // Apply settings triggers event emission in the context
    applySettings();
    
    // Explicit refetches with new settings
    fetchUploadedImages(1);
    geojson.fetchUploadedGeojsonFiles(1);
    fetchPreprocessedImages(1);
  };

  // Listen for settings update events
  useEffect(() => {
    const handleSettingsUpdated = (e: CustomEvent) => {
      if (e.detail) {
        // Get updated settings from event detail
        const { apiBaseUrl: newApi } = e.detail;
        
        // Re-fetch data with new settings
        fetchUploadedImages(1);
        geojson.fetchUploadedGeojsonFiles(1);
        fetchPreprocessedImages(1);
      }
    };

    window.addEventListener('settingsUpdated', handleSettingsUpdated as EventListener);
    
    return () => {
      window.removeEventListener('settingsUpdated', handleSettingsUpdated as EventListener);
    };
  }, [fetchUploadedImages, geojson, fetchPreprocessedImages]);

  // Re-fetch when API URL changes
  useEffect(() => {
    fetchUploadedImages(1);
    geojson.fetchUploadedGeojsonFiles(1);
    fetchPreprocessedImages(1);
  }, [apiBaseUrl]); // Dependency on apiBaseUrl ensures re-fetch when URL changes

  if (!mounted) return null;

  return (
    <div className="grid h-screen w-full pl-[56px] bg-background text-foreground relative overflow-hidden">
      <NavigationSidebar isDarkMode={isDarkMode} toggleTheme={toggleTheme} setActiveTab={setActiveTab} activeTab={activeTabState} />
      <div className="flex flex-col h-full overflow-hidden">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-4 border-b bg-background/80 backdrop-blur-sm px-6">
          <h1 className="text-lg font-semibold text-foreground">Satellite Image Preprocessor</h1>
          <SettingsDrawer 
            batchSize={batchSize} 
            setBatchSize={setBatchSize} 
            apiBaseUrl={apiBaseUrl} 
            setApiBaseUrl={setApiBaseUrl} 
            pageSize={pageSize} 
            setPageSize={setPageSize} 
            onApply={handleApplySettings} 
          />
        </header>
        <main className="flex flex-1 overflow-hidden">
          {activeTabState === "augmentation" && (
            <div className="flex border-r bg-background/80 backdrop-blur-sm">
              <SidebarComponent
                isPolling={isPolling}
                progress={progress}
                status={status}
                handleRunPipeline={handleRunPipeline}
                uploadedImagesLength={uploadedImages.length}
                selectedGeojsonFilename={geojson.selectedGeojsonFilename || ""}
              />
            </div>
          )}
          <div className="overflow-auto w-full">
            {activeTabState === "database" && (
              <>
                <ImageBrowser />
                <GeojsonBrowser geojson={geojson} />
                <PreprocessedImagesBrowser />
              </>
            )}
            {activeTabState === "augmentation" && (
              <>
                <GeojsonBrowser geojson={geojson} />
                <PreprocessedImagesBrowser />
              </>
            )}
            {activeTabState === "diffusion" && (
              <>
                <Diffusion selectedGeojsonFilename={geojson.selectedGeojsonFilename} />
              </>
            )}
            {activeTabState === "visualization" && (
              <>
                <div className="p-4">
                  <div className="mb-6">
                    <DatasetStatistics />
                  </div>
                  <div className="mb-6">
                    <ClassDistribution selectedGeojsonFilename={geojson.selectedGeojsonFilename}/>
                  </div>
                  <ImageVisualization 
                    selectedGeojsonFilename={geojson.selectedGeojsonFilename} 
                    selectedImageFilename={selectedImageId} 
                  />
                </div>
              </>
            )}
            {activeTabState === "map" && (
              <div className="h-full border overflow-hidden w-full">
                <Map selectedGeojsonFilename={geojson.selectedGeojsonFilename} />
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  )
}