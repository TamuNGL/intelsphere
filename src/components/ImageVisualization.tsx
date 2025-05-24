"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { ZoomIn, ZoomOut, RefreshCw, Eye, EyeOff, Settings, Image as ImageIcon, FileJson, Download, Search, Move, MousePointer, Info, Copy, Maximize2 } from 'lucide-react';
import useSettings from '@/hooks/useSettings';
import useGeojson from '@/hooks/useGeojson';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Dialog, 
  DialogContent, 
  DialogTitle, 
  DialogTrigger,
  DialogDescription,
  DialogHeader,
  DialogFooter
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ImageVisualizationProps {
  selectedGeojsonFilename: string | null;
  selectedImageFilename: string | null;
}

interface BoundingBox {
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
  class_name: string;
  confidence?: number;
  id?: string;
}

interface ClassCount {
  [className: string]: number;
}

interface ClassColor {
  [className: string]: string;
}

interface UploadedImage {
  filename: string;
  image_url: string;
  thumbnail_url: string;
  file_size: number;
  file_modified_time: number;
}

interface PanState {
  x: number;
  y: number;
}

interface MousePosition {
  x: number;
  y: number;
  imageX?: number;
  imageY?: number;
}

export function ImageVisualization({ selectedGeojsonFilename, selectedImageFilename }: ImageVisualizationProps) {
  const { apiBaseUrl } = useSettings();
  const { geojsonFilesList, fetchGeojsonFilesList, isLoadingGeojsonFiles } = useGeojson();
  const [boundingBoxes, setBoundingBoxes] = useState<BoundingBox[]>([]);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState<number>(1);
  const [pan, setPan] = useState<PanState>({ x: 0, y: 0 });
  const [showBoxes, setShowBoxes] = useState<boolean>(true);
  const [boxOpacity, setBoxOpacity] = useState<number>(0.5);
  const [boxThickness, setBoxThickness] = useState<number>(2);
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [classColors, setClassColors] = useState<ClassColor>({});
  const [highlightedBox, setHighlightedBox] = useState<string | null>(null);
  const [selectedBoxes, setSelectedBoxes] = useState<Set<string>>(new Set());
  const [classCounts, setClassCounts] = useState<ClassCount>({});
  const [colorScheme, setColorScheme] = useState<string>("default");
  const [availableImages, setAvailableImages] = useState<UploadedImage[]>([]);
  const [preprocessedImages, setPreprocessedImages] = useState<UploadedImage[]>([]);
  const [localSelectedImage, setLocalSelectedImage] = useState<string | null>(selectedImageFilename);
  const [localSelectedGeojson, setLocalSelectedGeojson] = useState<string | null>(selectedGeojsonFilename);
  const [isImageSelectorOpen, setIsImageSelectorOpen] = useState<boolean>(false);
  const [isGeojsonSelectorOpen, setIsGeojsonSelectorOpen] = useState<boolean>(false);
  const [isLoadingImages, setIsLoadingImages] = useState<boolean>(false);
  const [activeImageTab, setActiveImageTab] = useState<string>("original");
  const [isPreprocessedImage, setIsPreprocessedImage] = useState<boolean>(false);
  const [usingJpgPreview, setUsingJpgPreview] = useState<boolean>(false);
  const [cacheTimestamp, setCacheTimestamp] = useState<number>(Date.now());
  
  // New interactive states
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [showCrosshair, setShowCrosshair] = useState<boolean>(false);
  const [mousePosition, setMousePosition] = useState<MousePosition>({ x: 0, y: 0 });
  const [selectedBoxDetails, setSelectedBoxDetails] = useState<BoundingBox | null>(null);
  const [isBoxDetailsOpen, setIsBoxDetailsOpen] = useState<boolean>(false);
  const [minConfidence, setMinConfidence] = useState<number>(0);
  const [maxConfidence, setMaxConfidence] = useState<number>(1);
  const [hasMoved, setHasMoved] = useState<boolean>(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const visualizationRef = useRef<HTMLDivElement>(null);
  
  // Constants for interaction
  const DRAG_THRESHOLD = 5; // pixels - minimum movement to be considered a drag

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return; // Don't trigger when typing in inputs
      
      switch (e.key) {
        case '+':
        case '=':
          e.preventDefault();
          handleZoomIn();
          break;
        case '-':
          e.preventDefault();
          handleZoomOut();
          break;
        case '0':
          e.preventDefault();
          handleReset();
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          handleZoomToFit();
          break;
        case 'r':
        case 'R':
          e.preventDefault();
          handleRefresh();
          break;
        case 'b':
        case 'B':
          e.preventDefault();
          setShowBoxes(!showBoxes);
          break;
        case 'c':
        case 'C':
          e.preventDefault();
          setShowCrosshair(!showCrosshair);
          break;
        case 'Escape':
          e.preventDefault();
          setSelectedBoxes(new Set());
          setSelectedBoxDetails(null);
          setIsBoxDetailsOpen(false);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showBoxes, showCrosshair]);

  // Mouse tracking for crosshair and panning
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!containerRef.current || !imageRef.current) return;
    
    const containerRect = containerRef.current.getBoundingClientRect();
    const imageRect = imageRef.current.getBoundingClientRect();
    
    const mouseX = e.clientX - containerRect.left;
    const mouseY = e.clientY - containerRect.top;
    
    // Calculate image coordinates
    const imageX = (e.clientX - imageRect.left) / scale;
    const imageY = (e.clientY - imageRect.top) / scale;
    
    setMousePosition({ 
      x: mouseX, 
      y: mouseY, 
      imageX: imageX >= 0 && imageX <= imageRef.current.naturalWidth ? imageX : undefined,
      imageY: imageY >= 0 && imageY <= imageRef.current.naturalHeight ? imageY : undefined
    });

    // Handle dragging for pan
    if (dragStart) {
      const deltaX = e.clientX - dragStart.x;
      const deltaY = e.clientY - dragStart.y;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
      
      // If we've moved beyond the threshold, start dragging
      if (distance > DRAG_THRESHOLD) {
        setHasMoved(true);
        if (!isDragging) {
          setIsDragging(true);
        }
      }
      
      // Apply pan movement if we're in drag mode
      if (isDragging || distance > DRAG_THRESHOLD) {
        setPan(prev => ({
          x: prev.x + deltaX,
          y: prev.y + deltaY
        }));
        
        setDragStart({ x: e.clientX, y: e.clientY });
      }
    }
  }, [isDragging, dragStart, scale]);

  // Mouse down handler - always allow potential dragging
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setDragStart({ x: e.clientX, y: e.clientY });
    setHasMoved(false);
    setIsDragging(false);
    e.preventDefault();
  }, []);

  // Mouse up handler
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setDragStart(null);
    // Keep hasMoved state briefly to prevent click events
    setTimeout(() => {
      setHasMoved(false);
    }, 50);
  }, []);

  // Listen for preprocessed updates
  useEffect(() => {
    const handlePreprocessedUpdated = () => {
      // Force image refresh with new timestamp when preprocessing completes
      setCacheTimestamp(Date.now());
      
      // If we have a selected image and geojson, refetch data
      if (localSelectedGeojson && localSelectedImage) {
        const fetchImageData = async () => {
          setLoading(true);
          try {
            const response = await axios.get(`${apiBaseUrl}/get-image-data/${localSelectedImage}/`, {
              params: { 
                geojson_filename: localSelectedGeojson,
                t: Date.now() // Add cache-busting parameter
              }
            });
            
            // Determine if we need to use JPG preview instead of original image
            const isTiffImage = localSelectedImage.toLowerCase().endsWith('.tif') || 
                                localSelectedImage.toLowerCase().endsWith('.tiff');
            
            setUsingJpgPreview(isTiffImage);
            
            if (isTiffImage) {
              // For TIFF images, use preview endpoint with cache-busting
              setImageUrl(`${apiBaseUrl}/preview-image/${localSelectedImage}?source=${isPreprocessedImage ? 'preprocessed' : 'original'}&t=${Date.now()}`);
            } else {
              // For non-TIFF images, use the original image URL with cache-busting
              setImageUrl(`${response.data.image_url}?t=${Date.now()}`);
            }
            
            // Set bounding boxes from response
            const boxes = response.data.bboxes;
            setBoundingBoxes(boxes);
            
            // Update confidence range based on available data
            const confidences = boxes.map((box: BoundingBox) => box.confidence || 1).filter(Boolean);
            if (confidences.length > 0) {
              setMinConfidence(Math.min(...confidences));
              setMaxConfidence(Math.max(...confidences));
            }
            
            // Count classes
            const counts: ClassCount = {};
            boxes.forEach((box: BoundingBox) => {
              counts[box.class_name] = (counts[box.class_name] || 0) + 1;
            });
            setClassCounts(counts);
            
            // Generate colors for classes
            const classes = Object.keys(counts);
            setClassColors(generateClassColors(classes, colorScheme));
          } catch (err) {
            console.error('Error refreshing visualization data:', err);
          } finally {
            setLoading(false);
          }
        };
        
        fetchImageData();
      }
    };
    
    window.addEventListener('preprocessedUpdated', handlePreprocessedUpdated);
    return () => {
      window.removeEventListener('preprocessedUpdated', handlePreprocessedUpdated);
    };
  }, [apiBaseUrl, colorScheme, isPreprocessedImage, localSelectedGeojson, localSelectedImage]);

  // Fetch available GeoJSON files when component mounts
  useEffect(() => {
    if (geojsonFilesList.length === 0 && !isLoadingGeojsonFiles) {
      fetchGeojsonFilesList();
    }
  }, [fetchGeojsonFilesList, geojsonFilesList.length, isLoadingGeojsonFiles]);

  // Update local state when prop changes
  useEffect(() => {
    if (selectedGeojsonFilename && selectedGeojsonFilename !== localSelectedGeojson) {
      setLocalSelectedGeojson(selectedGeojsonFilename);
    }
  }, [selectedGeojsonFilename]);

  // Color schemes
  const colorSchemes = {
    default: ["#f43f5e", "#8b5cf6", "#06b6d4", "#22c55e", "#eab308", "#f97316"],
    pastel: ["#fecaca", "#d8b4fe", "#bae6fd", "#bbf7d0", "#fef08a", "#fed7aa"],
    bright: ["#ff0000", "#00ff00", "#0000ff", "#ff00ff", "#ffff00", "#00ffff"],
    grayscale: ["#111111", "#333333", "#555555", "#777777", "#999999", "#bbbbbb"],
    accessibility: ["#0072B2", "#E69F00", "#56B4E9", "#009E73", "#F0E442", "#D55E00"],
  };

  // Load available images for selector
  useEffect(() => {
    const fetchImages = async () => {
      setIsLoadingImages(true);
      try {
        // Fetch original images with cache-busting parameter
        const originalResponse = await fetch(`${apiBaseUrl}/uploaded-images/?page=1&page_size=100&t=${cacheTimestamp}`);
        if (originalResponse.ok) {
          const data = await originalResponse.json();
          setAvailableImages(data.images);
        }
        
        // Fetch preprocessed images with cache-busting parameter
        const preprocessedResponse = await fetch(`${apiBaseUrl}/preprocessed-images/?page=1&page_size=100&t=${cacheTimestamp}`);
        if (preprocessedResponse.ok) {
          const data = await preprocessedResponse.json();
          setPreprocessedImages(data.images);
          
          // Check if current image is a preprocessed image
          if (localSelectedImage) {
            const isPreprocessed = data.images.some((img: UploadedImage) => img.filename === localSelectedImage);
            setIsPreprocessedImage(isPreprocessed);
            setActiveImageTab(isPreprocessed ? "preprocessed" : "original");
          }
        }
      } catch (error) {
        console.error("Error loading images:", error);
      } finally {
        setIsLoadingImages(false);
      }
    };
    
    fetchImages();
    
    // Add an event listener for preprocessed updates to refresh the image lists
    const handlePreprocessedUpdated = () => {
      fetchImages();
    };
    
    window.addEventListener('preprocessedUpdated', handlePreprocessedUpdated);
    return () => {
      window.removeEventListener('preprocessedUpdated', handlePreprocessedUpdated);
    };
  }, [apiBaseUrl, localSelectedImage, cacheTimestamp]);

  // Use either the prop-provided image or locally selected image
  useEffect(() => {
    if (selectedImageFilename) {
      setLocalSelectedImage(selectedImageFilename);
    }
  }, [selectedImageFilename]);

  const generateClassColors = (classes: string[], scheme: string) => {
    const colors = colorSchemes[scheme as keyof typeof colorSchemes] || colorSchemes.default;
    const newClassColors: ClassColor = {};
    
    classes.forEach((className, index) => {
      newClassColors[className] = colors[index % colors.length];
    });
    
    return newClassColors;
  };

  // Fetch the image and bounding boxes when the selected files change
  useEffect(() => {
    const fetchData = async () => {
      if (!localSelectedGeojson || !localSelectedImage) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      
      try {
        // Using the correct endpoint to fetch image data and bounding boxes
        const response = await axios.get(`${apiBaseUrl}/get-image-data/${localSelectedImage}/`, {
          params: { 
            geojson_filename: localSelectedGeojson,
            t: cacheTimestamp // Add cache-busting parameter
          }
        });
        
        // Determine if we need to use JPG preview instead of original image
        const isTiffImage = localSelectedImage.toLowerCase().endsWith('.tif') || 
                            localSelectedImage.toLowerCase().endsWith('.tiff');
        
        setUsingJpgPreview(isTiffImage);
        
        if (isTiffImage) {
          // For TIFF images, use preview endpoint with cache-busting
          setImageUrl(`${apiBaseUrl}/preview-image/${localSelectedImage}?source=${isPreprocessedImage ? 'preprocessed' : 'original'}&t=${cacheTimestamp}`);
        } else {
          // For non-TIFF images, use the original image URL with cache-busting
          setImageUrl(`${response.data.image_url}?t=${cacheTimestamp}`);
        }
        
        // Set bounding boxes from response
        const boxes = response.data.bboxes;
        setBoundingBoxes(boxes);
        
        // Update confidence range based on available data
        const confidences = boxes.map((box: BoundingBox) => box.confidence || 1).filter(Boolean);
        if (confidences.length > 0) {
          setMinConfidence(Math.min(...confidences));
          setMaxConfidence(Math.max(...confidences));
        }
        
        // Count classes
        const counts: ClassCount = {};
        boxes.forEach((box: BoundingBox) => {
          counts[box.class_name] = (counts[box.class_name] || 0) + 1;
        });
        setClassCounts(counts);
        
        // Generate colors for classes
        const classes = Object.keys(counts);
        setClassColors(generateClassColors(classes, colorScheme));
        
      } catch (err) {
        console.error('Error fetching visualization data:', err);
        setError('Failed to load visualization data.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [localSelectedGeojson, localSelectedImage, apiBaseUrl, colorScheme, isPreprocessedImage, cacheTimestamp]);

  // Update colors when color scheme changes
  useEffect(() => {
    if (Object.keys(classCounts).length > 0) {
      setClassColors(generateClassColors(Object.keys(classCounts), colorScheme));
    }
  }, [colorScheme, classCounts]);

  const handleZoomIn = () => {
    setScale(prevScale => Math.min(prevScale + 0.25, 4));
  };

  const handleZoomOut = () => {
    setScale(prevScale => Math.max(prevScale - 0.25, 0.5));
  };

  const handleReset = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  const handleZoomToFit = () => {
    if (!containerRef.current || !imageRef.current) return;
    
    const containerWidth = containerRef.current.clientWidth;
    const containerHeight = containerRef.current.clientHeight;
    const imageWidth = imageRef.current.naturalWidth;
    const imageHeight = imageRef.current.naturalHeight;
    
    const scaleX = containerWidth / imageWidth;
    const scaleY = containerHeight / imageHeight;
    const newScale = Math.min(scaleX, scaleY, 1);
    
    setScale(newScale);
    setPan({ x: 0, y: 0 });
  };

  const handleZoomToBox = (box: BoundingBox) => {
    if (!containerRef.current || !imageRef.current) return;
    
    const containerWidth = containerRef.current.clientWidth;
    const containerHeight = containerRef.current.clientHeight;
    const imageWidth = imageRef.current.naturalWidth;
    const imageHeight = imageRef.current.naturalHeight;
    const boxWidth = box.xmax - box.xmin;
    const boxHeight = box.ymax - box.ymin;
    
    // Calculate scale to fit the box with padding
    const scaleX = containerWidth / (boxWidth * 1.5); // Add some padding
    const scaleY = containerHeight / (boxHeight * 1.5);
    const newScale = Math.min(scaleX, scaleY, 4);
    
    setScale(newScale);
    
    // Calculate the center of the box in image coordinates
    const boxCenterX = (box.xmin + box.xmax) / 2;
    const boxCenterY = (box.ymin + box.ymax) / 2;
    
    // Get the current image dimensions as displayed (at current scale)
    const displayedImageWidth = imageWidth * newScale;
    const displayedImageHeight = imageHeight * newScale;
    
    // Calculate the position where the image would be centered in the container
    const imageLeft = (containerWidth - displayedImageWidth) / 2;
    const imageTop = (containerHeight - displayedImageHeight) / 2;
    
    // Calculate where the box center would appear on screen without panning
    const boxScreenX = imageLeft + (boxCenterX * newScale);
    const boxScreenY = imageTop + (boxCenterY * newScale);
    
    // Calculate how much we need to pan to center the box
    const targetCenterX = containerWidth / 2;
    const targetCenterY = containerHeight / 2;
    
    const panX = targetCenterX - boxScreenX;
    const panY = targetCenterY - boxScreenY;
    
    setPan({
      x: panX,
      y: panY
    });
  };

  const handleRefresh = () => {
    setCacheTimestamp(Date.now());
  };

  const handleImageSelection = (filename: string, isPreprocessed: boolean = false) => {
    setLocalSelectedImage(filename);
    setIsPreprocessedImage(isPreprocessed);
    setActiveImageTab(isPreprocessed ? "preprocessed" : "original");
    setIsImageSelectorOpen(false);
    // Reset view when changing images
    handleReset();
  };

  const handleGeojsonSelection = (filename: string) => {
    setLocalSelectedGeojson(filename);
    setIsGeojsonSelectorOpen(false);
  };

  const handleBoxClick = (box: BoundingBox, boxId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    // Prevent click handling if we've been dragging
    if (hasMoved || isDragging) {
      e.preventDefault();
      return;
    }
    
    if (e.ctrlKey || e.metaKey) {
      // Multi-select with Ctrl/Cmd
      const newSelected = new Set(selectedBoxes);
      if (newSelected.has(boxId)) {
        newSelected.delete(boxId);
      } else {
        newSelected.add(boxId);
      }
      setSelectedBoxes(newSelected);
    } else {
      // Single select
      setSelectedBoxes(new Set([boxId]));
      setSelectedBoxDetails(box);
      setIsBoxDetailsOpen(true);
    }
  };

  const handleBoxDoubleClick = (box: BoundingBox, e: React.MouseEvent) => {
    e.stopPropagation();
    // Prevent double-click handling if we've been dragging
    if (hasMoved || isDragging) {
      e.preventDefault();
      return;
    }
    handleZoomToBox(box);
  };

  const copyBoxDetails = (box: BoundingBox) => {
    const details = `Class: ${box.class_name}
Confidence: ${box.confidence ? (box.confidence * 100).toFixed(1) + '%' : 'N/A'}
Coordinates: (${box.xmin}, ${box.ymin}) to (${box.xmax}, ${box.ymax})
Size: ${box.xmax - box.xmin} × ${box.ymax - box.ymin}`;
    
    navigator.clipboard.writeText(details);
  };

  const exportCurrentView = () => {
    if (!imageRef.current || !imageUrl) return;
    
    // Create a new image with crossOrigin for export to avoid CORS taint
    const exportImage = new Image();
    exportImage.crossOrigin = 'anonymous';
    
    exportImage.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      canvas.width = exportImage.naturalWidth;
      canvas.height = exportImage.naturalHeight;
      
      // Draw image
      ctx.drawImage(exportImage, 0, 0);
      
      // Draw bounding boxes
      if (showBoxes) {
        filteredBoxes.forEach((box, index) => {
          const boxId = box.id || `box-${index}`;
          const isSelected = selectedBoxes.has(boxId);
          
          ctx.strokeStyle = classColors[box.class_name] || '#f43f5e';
          ctx.lineWidth = isSelected ? boxThickness + 2 : boxThickness;
          ctx.globalAlpha = boxOpacity;
          
          ctx.strokeRect(box.xmin, box.ymin, box.xmax - box.xmin, box.ymax - box.ymin);
          
          // Draw label
          ctx.fillStyle = classColors[box.class_name] || '#f43f5e';
          ctx.globalAlpha = 1;
          ctx.font = '12px Arial';
          const text = `${box.class_name} ${box.confidence ? `${(box.confidence * 100).toFixed(0)}%` : ''}`;
          ctx.fillText(text, box.xmin, box.ymin - 5);
        });
      }
      
      try {
        // Download
        const link = document.createElement('a');
        link.download = `${localSelectedImage}_annotated.png`;
        link.href = canvas.toDataURL();
        link.click();
      } catch (error) {
        console.error('Error exporting image:', error);
        // Fallback: show error message to user
        alert('Failed to export image. This may be due to browser security restrictions.');
      }
    };
    
    exportImage.onerror = () => {
      console.error('Failed to load image for export. This might be due to CORS restrictions.');
      alert('Failed to load image for export. Please try again or check your network connection.');
    };
    
    // Load the image with CORS support
    exportImage.src = imageUrl;
  };

  // Filter bounding boxes based on selected class, search term, and confidence
  const filteredBoxes = boundingBoxes.filter(box => {
    // Class filter
    if (selectedClass !== "all" && box.class_name !== selectedClass) return false;
    
    // Search filter
    if (searchTerm && !box.class_name.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    
    // Confidence filter
    if (box.confidence !== undefined) {
      if (box.confidence < minConfidence || box.confidence > maxConfidence) return false;
    }
    
    return true;
  });

  if (loading) {
    return (
      <div className="w-full p-6">
        <Card>
          <CardHeader>
            <CardTitle>Image Visualization</CardTitle>
            <CardDescription>Loading visualization data...</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            <Skeleton className="w-full h-[500px] rounded-md" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full p-6">
        <Card>
          <CardHeader>
            <CardTitle>Image Visualization</CardTitle>
            <CardDescription className="text-red-500">{error}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <span>Image Visualization</span>
              <div className="flex items-center space-x-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsImageSelectorOpen(true)}
                  className="flex items-center"
                >
                  <ImageIcon className="h-3 w-3 mr-1" />
                  {localSelectedImage ? (localSelectedImage.length > 15 ? 
                    `${localSelectedImage.substring(0, 15)}...` : localSelectedImage) : 
                    "Select Image"}
                </Button>
                
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsGeojsonSelectorOpen(true)}
                  className="flex items-center"
                >
                  <FileJson className="h-3 w-3 mr-1" />
                  {localSelectedGeojson ? (localSelectedGeojson.length > 15 ? 
                    `${localSelectedGeojson.substring(0, 15)}...` : localSelectedGeojson) : 
                    "Select GeoJSON"}
                </Button>
              </div>
            </div>
            <div className="flex space-x-2">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" onClick={handleZoomIn}>
                      <ZoomIn className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Zoom In (+)</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" onClick={handleZoomOut}>
                      <ZoomOut className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Zoom Out (-)</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" onClick={handleZoomToFit}>
                      <Maximize2 className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Zoom to Fit (F)</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" onClick={handleReset}>
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Reset View (0)</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant={showCrosshair ? "default" : "outline"} 
                      size="icon"
                      onClick={() => setShowCrosshair(!showCrosshair)}
                    >
                      <MousePointer className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Crosshair (C)</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline" 
                      size="icon"
                      onClick={() => setShowBoxes(!showBoxes)}
                    >
                      {showBoxes ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{showBoxes ? "Hide Boxes" : "Show Boxes"} (B)</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={exportCurrentView}
                      disabled={!imageRef.current}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Export Current View</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleRefresh}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Refresh Visualization (R)</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Settings className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80">
                  <div className="space-y-4">
                    <h4 className="font-medium">Visualization Settings</h4>
                    
                    <div className="space-y-2">
                      <Label htmlFor="boxOpacity">Box Opacity</Label>
                      <Slider
                        id="boxOpacity"
                        defaultValue={[boxOpacity]}
                        min={0.1}
                        max={1}
                        step={0.1}
                        onValueChange={(value) => setBoxOpacity(value[0])}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="boxThickness">Box Thickness</Label>
                      <Slider
                        id="boxThickness"
                        defaultValue={[boxThickness]}
                        min={1}
                        max={5}
                        step={1}
                        onValueChange={(value) => setBoxThickness(value[0])}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="colorScheme">Color Scheme</Label>
                      <Select 
                        value={colorScheme} 
                        onValueChange={setColorScheme}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select a color scheme" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="default">Default</SelectItem>
                          <SelectItem value="pastel">Pastel</SelectItem>
                          <SelectItem value="bright">Bright</SelectItem>
                          <SelectItem value="grayscale">Grayscale</SelectItem>
                          <SelectItem value="accessibility">Accessibility</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {boundingBoxes.some(box => box.confidence !== undefined) && (
                      <div className="space-y-2">
                        <Label>Confidence Range</Label>
                        <div className="px-2">
                          <Slider
                            value={[minConfidence, maxConfidence]}
                            min={0}
                            max={1}
                            step={0.01}
                            onValueChange={(value) => {
                              setMinConfidence(value[0]);
                              setMaxConfidence(value[1]);
                            }}
                            className="w-full"
                          />
                          <div className="flex justify-between text-xs text-muted-foreground mt-1">
                            <span>{(minConfidence * 100).toFixed(0)}%</span>
                            <span>{(maxConfidence * 100).toFixed(0)}%</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </CardTitle>
          <CardDescription>
            {localSelectedImage ? 
              `${localSelectedImage} with ${filteredBoxes.length}/${boundingBoxes.length} bounding boxes from ${localSelectedGeojson}
              ${isPreprocessedImage ? '(Using preprocessed image)' : ''}
              ${selectedBoxes.size > 0 ? ` | ${selectedBoxes.size} selected` : ''}` : 
              'Select an image and GeoJSON file to visualize'}
            {showCrosshair && mousePosition.imageX !== undefined && mousePosition.imageY !== undefined && (
              <span className="ml-2 text-xs">
                | Cursor: ({Math.round(mousePosition.imageX)}, {Math.round(mousePosition.imageY)})
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!localSelectedGeojson || !localSelectedImage ? (
            <div className="text-center py-8">
              <div className="flex flex-col items-center space-y-4">
                <p className="text-muted-foreground">Please select both an image and a GeoJSON file to visualize</p>
                <div className="flex space-x-4">
                  <Button onClick={() => setIsImageSelectorOpen(true)}>
                    <ImageIcon className="mr-2 h-4 w-4" />
                    Select an Image
                  </Button>
                  <Button onClick={() => setIsGeojsonSelectorOpen(true)}>
                    <FileJson className="mr-2 h-4 w-4" />
                    Select a GeoJSON File
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <Tabs defaultValue="visualization" className="w-full">
              <TabsList>
                <TabsTrigger value="visualization">Visualization</TabsTrigger>
                <TabsTrigger value="analytics">Analytics</TabsTrigger>
              </TabsList>
              
              <TabsContent value="visualization" className="space-y-4">
                {/* Search and filter controls */}
                <div className="flex items-center space-x-4 mb-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search classes..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-8"
                      />
                    </div>
                  </div>
                  {selectedBoxes.size > 0 && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setSelectedBoxes(new Set())}
                    >
                      Clear Selection ({selectedBoxes.size})
                    </Button>
                  )}
                </div>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge 
                    variant={selectedClass === "all" ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => setSelectedClass("all")}
                  >
                    All ({filteredBoxes.length})
                  </Badge>
                  
                  {Object.keys(classCounts).map((className) => {
                    const filteredCount = filteredBoxes.filter(box => box.class_name === className).length;
                    return (
                      <Badge 
                        key={className}
                        variant={selectedClass === className ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setSelectedClass(className)}
                        style={{
                          backgroundColor: selectedClass === className ? classColors[className] : 'transparent',
                          borderColor: classColors[className],
                          color: selectedClass === className ? 'white' : undefined
                        }}
                      >
                        {className} ({filteredCount})
                      </Badge>
                    );
                  })}
                </div>
                
                <div 
                  ref={containerRef}
                  className="relative overflow-hidden border rounded-md bg-muted/30 cursor-grab active:cursor-grabbing"
                  style={{ 
                    maxWidth: '100%',
                    height: '80vh', // Increased from 70vh to 80vh
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center'
                  }}
                  onMouseMove={handleMouseMove}
                  onMouseDown={handleMouseDown}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                >
                  {usingJpgPreview && (
                    <div className="absolute top-2 left-2 right-2 bg-black/80 text-white p-2 rounded-md text-xs z-10">
                      Viewing JPG preview. TIFF images cannot be displayed directly in browsers. 
                      <a 
                        href={isPreprocessedImage ? 
                          `${apiBaseUrl}/download-preprocessed-image/${localSelectedImage}?t=${cacheTimestamp}` : 
                          `${apiBaseUrl}/download-image/${localSelectedImage}?t=${cacheTimestamp}`} 
                        download={localSelectedImage}
                        className="text-blue-400 hover:underline ml-1"
                      >
                        Download original
                      </a>
                    </div>
                  )}
                  
                  {/* Crosshair */}
                  {showCrosshair && (
                    <>
                      <div 
                        className="absolute pointer-events-none z-20 bg-red-500"
                        style={{
                          left: `${mousePosition.x}px`,
                          top: 0,
                          width: '1px',
                          height: '100%',
                          opacity: 0.5
                        }}
                      />
                      <div 
                        className="absolute pointer-events-none z-20 bg-red-500"
                        style={{
                          left: 0,
                          top: `${mousePosition.y}px`,
                          width: '100%',
                          height: '1px',
                          opacity: 0.5
                        }}
                      />
                    </>
                  )}
                  
                  <div 
                    ref={visualizationRef}
                    className="relative inline-block origin-center" 
                    style={{ 
                      transform: `scale(${scale}) translate(${pan.x / scale}px, ${pan.y / scale}px)`,
                      transformOrigin: 'center',
                      margin: 'auto'
                    }}
                  >
                    {imageUrl && (
                      <img
                        ref={imageRef}
                        src={imageUrl}
                        alt="Selected image"
                        className="max-w-none object-contain"
                        onLoad={() => setLoading(false)}
                        draggable={false}
                        crossOrigin="anonymous"
                      />
                    )}
                    
                    {showBoxes && !loading && imageRef.current && (
                      <>
                        {filteredBoxes.map((box, index) => {
                          const boxId = box.id || `box-${index}`;
                          const isHighlighted = highlightedBox === boxId;
                          const isSelected = selectedBoxes.has(boxId);
                          
                          return (
                            <div
                              key={boxId}
                              className="absolute border-2 pointer-events-auto transition-all duration-200 cursor-pointer"
                              style={{
                                left: `${box.xmin}px`,
                                top: `${box.ymin}px`,
                                width: `${box.xmax - box.xmin}px`,
                                height: `${box.ymax - box.ymin}px`,
                                borderColor: classColors[box.class_name] || '#f43f5e',
                                borderWidth: isSelected ? `${boxThickness + 3}px` : isHighlighted ? `${boxThickness + 2}px` : `${boxThickness}px`,
                                backgroundColor: `${classColors[box.class_name] || '#f43f5e'}${Math.floor((isSelected ? boxOpacity + 0.2 : boxOpacity) * 255).toString(16).padStart(2, '0')}`,
                                opacity: isHighlighted || isSelected ? 0.9 : 1,
                                boxShadow: isSelected ? `0 0 10px ${classColors[box.class_name] || '#f43f5e'}` : 'none'
                              }}
                              onMouseEnter={() => setHighlightedBox(boxId)}
                              onMouseLeave={() => setHighlightedBox(null)}
                              onClick={(e) => handleBoxClick(box, boxId, e)}
                              onDoubleClick={(e) => handleBoxDoubleClick(box, e)}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                setSelectedBoxDetails(box);
                                setIsBoxDetailsOpen(true);
                              }}
                            />
                          );
                        })}
                        
                        {filteredBoxes.map((box, index) => {
                          const boxId = box.id || `box-${index}`;
                          const isSelected = selectedBoxes.has(boxId);
                          
                          return (
                            <div
                              key={`label-${boxId}`}
                              className="absolute px-1 text-xs text-white rounded-sm pointer-events-auto cursor-pointer"
                              style={{
                                left: `${box.xmin}px`,
                                top: `${box.ymin - 20}px`,
                                backgroundColor: classColors[box.class_name] || '#f43f5e',
                                fontWeight: isSelected ? 'bold' : 'normal'
                              }}
                              onMouseEnter={() => setHighlightedBox(boxId)}
                              onMouseLeave={() => setHighlightedBox(null)}
                              onClick={(e) => handleBoxClick(box, boxId, e)}
                              onDoubleClick={(e) => handleBoxDoubleClick(box, e)}
                            >
                              {box.class_name} {box.confidence ? `${(box.confidence * 100).toFixed(0)}%` : ''}
                            </div>
                          );
                        })}
                      </>
                    )}
                  </div>
                </div>
                
                {/* Keyboard shortcuts info */}
                <div className="text-xs text-muted-foreground mt-2">
                  <strong>Shortcuts:</strong> +/- (zoom), 0 (reset), F (fit), B (toggle boxes), C (crosshair), R (refresh), Ctrl+Click (multi-select), Double-click box (zoom to), Right-click box (details), Click+Drag (pan)
                </div>
              </TabsContent>
              
              <TabsContent value="analytics">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Class Distribution</h3>
                  
                  <div className="space-y-2">
                    {Object.keys(classCounts).map((className) => {
                      const filteredCount = filteredBoxes.filter(box => box.class_name === className).length;
                      return (
                        <div key={className} className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div 
                              className="w-4 h-4 mr-2 rounded-full" 
                              style={{ backgroundColor: classColors[className] }}
                            />
                            <span>{className}</span>
                          </div>
                          <div className="flex items-center">
                            <span className="mr-2">{filteredCount}/{classCounts[className]}</span>
                            <div className="w-32 bg-muted rounded-full h-2 overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${(filteredCount / filteredBoxes.length) * 100}%` }}
                                transition={{ duration: 0.5 }}
                                className="h-full rounded-full"
                                style={{ backgroundColor: classColors[className] }}
                              />
                            </div>
                            <span className="ml-2">
                              {filteredBoxes.length > 0 ? ((filteredCount / filteredBoxes.length) * 100).toFixed(1) : 0}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  {selectedBoxes.size > 0 && (
                    <div className="mt-6">
                      <h4 className="font-medium mb-2">Selected Boxes ({selectedBoxes.size})</h4>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {Array.from(selectedBoxes).map(boxId => {
                          const boxIndex = parseInt(boxId.replace('box-', ''));
                          const box = filteredBoxes[boxIndex];
                          if (!box) return null;
                          
                          return (
                            <div key={boxId} className="flex items-center justify-between text-sm p-2 bg-muted rounded">
                              <span>{box.class_name}</span>
                              <span>{box.confidence ? `${(box.confidence * 100).toFixed(1)}%` : 'N/A'}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>

      {/* Box details dialog */}
      <Dialog open={isBoxDetailsOpen} onOpenChange={setIsBoxDetailsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bounding Box Details</DialogTitle>
            <DialogDescription>
              Detailed information about the selected bounding box.
            </DialogDescription>
          </DialogHeader>
          
          {selectedBoxDetails && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Class</Label>
                  <div className="flex items-center mt-1">
                    <div 
                      className="w-4 h-4 mr-2 rounded-full" 
                      style={{ backgroundColor: classColors[selectedBoxDetails.class_name] }}
                    />
                    <span className="font-medium">{selectedBoxDetails.class_name}</span>
                  </div>
                </div>
                
                <div>
                  <Label>Confidence</Label>
                  <p className="font-medium">
                    {selectedBoxDetails.confidence ? 
                      `${(selectedBoxDetails.confidence * 100).toFixed(1)}%` : 
                      'N/A'}
                  </p>
                </div>
                
                <div>
                  <Label>Top-Left</Label>
                  <p className="font-medium">({selectedBoxDetails.xmin}, {selectedBoxDetails.ymin})</p>
                </div>
                
                <div>
                  <Label>Bottom-Right</Label>
                  <p className="font-medium">({selectedBoxDetails.xmax}, {selectedBoxDetails.ymax})</p>
                </div>
                
                <div>
                  <Label>Width × Height</Label>
                  <p className="font-medium">
                    {selectedBoxDetails.xmax - selectedBoxDetails.xmin} × {selectedBoxDetails.ymax - selectedBoxDetails.ymin}
                  </p>
                </div>
                
                <div>
                  <Label>Area</Label>
                  <p className="font-medium">
                    {(selectedBoxDetails.xmax - selectedBoxDetails.xmin) * (selectedBoxDetails.ymax - selectedBoxDetails.ymin)} pixels²
                  </p>
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button 
              variant="outline"
              onClick={() => selectedBoxDetails && copyBoxDetails(selectedBoxDetails)}
            >
              <Copy className="w-4 h-4 mr-2" />
              Copy Details
            </Button>
            <Button 
              variant="outline"
              onClick={() => selectedBoxDetails && handleZoomToBox(selectedBoxDetails)}
            >
              <ZoomIn className="w-4 h-4 mr-2" />
              Zoom to Box
            </Button>
            <Button onClick={() => setIsBoxDetailsOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image selector dialog */}
      <Dialog open={isImageSelectorOpen} onOpenChange={setIsImageSelectorOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Select an Image</DialogTitle>
            <DialogDescription>
              Choose an image to visualize with the selected GeoJSON file.
            </DialogDescription>
          </DialogHeader>
          
          {isLoadingImages ? (
            <div className="flex justify-center py-8">
              <Skeleton className="h-32 w-32 rounded" />
            </div>
          ) : (
            <Tabs defaultValue="original" value={activeImageTab} onValueChange={setActiveImageTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="original">Original Images</TabsTrigger>
                <TabsTrigger value="preprocessed">Preprocessed Images</TabsTrigger>
              </TabsList>
              
              <TabsContent value="original">
                <ScrollArea className="h-[50vh]">
                  <div className="grid grid-cols-3 gap-4 p-4">
                    {availableImages.map((image) => (
                      <div
                        key={image.filename}
                        className={`relative cursor-pointer border rounded-md overflow-hidden ${
                          localSelectedImage === image.filename && activeImageTab === "original" ? "ring-2 ring-primary" : ""
                        }`}
                        onClick={() => handleImageSelection(image.filename, false)}
                      >
                        <img
                          src={`${image.thumbnail_url || `${apiBaseUrl}/static/images/thumbnails/${image.filename.split('.')[0]}.jpg`}?t=${cacheTimestamp}`}
                          alt={image.filename}
                          className="w-full h-24 object-cover"
                        />
                        <div className="text-xs p-1 truncate bg-background/80 absolute bottom-0 w-full">
                          {image.filename}
                        </div>
                      </div>
                    ))}
                    {availableImages.length === 0 && (
                      <div className="col-span-3 text-center p-4 text-muted-foreground">
                        No images available. Please upload images first.
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>
              
              <TabsContent value="preprocessed">
                <ScrollArea className="h-[50vh]">
                  <div className="grid grid-cols-3 gap-4 p-4">
                    {preprocessedImages.map((image) => (
                      <div
                        key={image.filename}
                        className={`relative cursor-pointer border rounded-md overflow-hidden ${
                          localSelectedImage === image.filename && activeImageTab === "preprocessed" ? "ring-2 ring-primary" : ""
                        }`}
                        onClick={() => handleImageSelection(image.filename, true)}
                      >
                        <img
                          src={`${apiBaseUrl}/static/preprocessed-images/thumbnails/${image.filename.split('.')[0]}.jpg?t=${cacheTimestamp}`}
                          alt={image.filename}
                          className="w-full h-24 object-cover"
                        />
                        <div className="text-xs p-1 truncate bg-background/80 absolute bottom-0 w-full">
                          {image.filename}
                        </div>
                      </div>
                    ))}
                    {preprocessedImages.length === 0 && (
                      <div className="col-span-3 text-center p-4 text-muted-foreground">
                        No preprocessed images available
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          )}
          
          <DialogFooter>
            <Button onClick={() => setIsImageSelectorOpen(false)}>Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* GeoJSON selector dialog */}
      <Dialog open={isGeojsonSelectorOpen} onOpenChange={setIsGeojsonSelectorOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Select a GeoJSON File</DialogTitle>
            <DialogDescription>
              Choose a GeoJSON file to visualize with the selected image.
            </DialogDescription>
          </DialogHeader>
          
          {isLoadingGeojsonFiles ? (
            <div className="flex justify-center py-8">
              <Skeleton className="h-32 w-32 rounded" />
            </div>
          ) : (
            <ScrollArea className="h-[60vh]">
              <div className="space-y-2 p-4">
                {geojsonFilesList.length > 0 ? (
                  geojsonFilesList.map((filename) => (
                    <div
                      key={filename}
                      className={`p-2 border rounded-md cursor-pointer hover:bg-muted transition-colors ${
                        localSelectedGeojson === filename ? "bg-primary/10 border-primary" : ""
                      }`}
                      onClick={() => handleGeojsonSelection(filename)}
                    >
                      <div className="flex items-center">
                        <FileJson className="h-4 w-4 mr-2 text-primary" />
                        <span>{filename}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center p-4 text-muted-foreground">
                    No GeoJSON files available
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => fetchGeojsonFilesList()}
              disabled={isLoadingGeojsonFiles}
            >
              {isLoadingGeojsonFiles ? "Loading..." : "Refresh List"}
            </Button>
            <Button onClick={() => setIsGeojsonSelectorOpen(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
