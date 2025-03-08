"use client"

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AlertCircle, Cloud, AlertTriangle, CloudSnow, Cloudy, Droplets, Paintbrush, Loader2, FileJson, Check, Image as ImageIcon } from "lucide-react";
import useSettings from '@/hooks/useSettings';
import useGeojson from '@/hooks/useGeojson';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface AugmentationStyle {
  prompt: string;
  negative_prompt: string;
  controlnet_conditioning_scale: number[];
  enabled: boolean;
}

interface AugmentationStyles {
  snow: AugmentationStyle;
  autumn: AugmentationStyle;
  flooded: AugmentationStyle;
  [key: string]: AugmentationStyle; // This allows for dynamic keys
}

interface ControlNetParameters {
  [key: string]: any;
}

interface ControlNet {
  type: string;
  model_path: string;
  parameters: ControlNetParameters;
  enabled: boolean;
}

interface DiffusionConfig {
  seed: number;
  base_model_id: string;
  target_size: number[];
  strength: number;
  guidance_scale: number;
  num_inference_steps: number;
  batch_size: number;
  save_control_images: boolean;
  geojson_filename: string | null;
  selected_images: string[]; // Add new property for selected images
  controlnets: ControlNet[];
  augmentation_styles: AugmentationStyles;
}

interface DiffusionProps {
  selectedGeojsonFilename: string | null;
}

export default function Diffusion({ selectedGeojsonFilename }: DiffusionProps) {
  const { apiBaseUrl } = useSettings();
  const { geojsonFilesList, fetchGeojsonFilesList, isLoadingGeojsonFiles } = useGeojson();
  
  // State for diffusion configuration
  const [config, setConfig] = useState<DiffusionConfig>({
    seed: 42,
    base_model_id: "stable-diffusion-v1-5/stable-diffusion-v1-5",
    target_size: [512, 512],
    strength: 0.5,
    guidance_scale: 10.0,
    num_inference_steps: 100,
    batch_size: 1,
    save_control_images: false,
    geojson_filename: selectedGeojsonFilename,
    selected_images: [], // Initialize with empty array
    controlnets: [
      {
        type: "canny",
        model_path: "lllyasviel/sd-controlnet-canny",
        parameters: {
          low_threshold: 100,
          high_threshold: 200,
          blur_size: [5, 5]
        },
        enabled: true
      },
      {
        type: "depth",
        model_path: "lllyasviel/sd-controlnet-depth",
        parameters: {
          lower_percentile: 5,
          upper_percentile: 95
        },
        enabled: true
      }
    ],
    augmentation_styles: {
      snow: {
        prompt: "Satellite image covered in snow, photo-realistic",
        negative_prompt: "low quality, blurry, distorted, noisy",
        controlnet_conditioning_scale: [0.6, 0.8],
        enabled: true
      },
      autumn: {
        prompt: "Satellite image in autumn, fall colors, photo-realistic",
        negative_prompt: "low quality, blurry, distorted, noisy, snow, green vegetation",
        controlnet_conditioning_scale: [0.5, 0.7],
        enabled: true
      },
      flooded: {
        prompt: "Flooded satellite image, water covering parts of the terrain, photo-realistic, detailed",
        negative_prompt: "low quality, blurry, distorted, noisy, dry land",
        controlnet_conditioning_scale: [0.6, 0.8],
        enabled: true
      }
    }
  });

  // State for preprocessed images
  const [availableImages, setAvailableImages] = useState<any[]>([]);
  const [loadingImages, setLoadingImages] = useState<boolean>(false);
  const [imagesPage, setImagesPage] = useState<number>(1);
  const [totalImages, setTotalImages] = useState<number>(0);
  const [imageSearchQuery, setImageSearchQuery] = useState<string>('');
  
  // Add state for original images
  const [originalImages, setOriginalImages] = useState<any[]>([]);
  const [loadingOriginalImages, setLoadingOriginalImages] = useState<boolean>(false);
  const [originalImagesPage, setOriginalImagesPage] = useState<number>(1);
  const [totalOriginalImages, setTotalOriginalImages] = useState<number>(0);
  const [originalImageSearchQuery, setOriginalImageSearchQuery] = useState<string>('');
  
  // Add state to track which image type is selected
  const [imageTypeTab, setImageTypeTab] = useState<'preprocessed' | 'original'>('preprocessed');

  // Load saved styles from localStorage on component mount
  useEffect(() => {
    try {
      const savedStyles = localStorage.getItem('augmentation_styles');
      if (savedStyles) {
        const parsedStyles = JSON.parse(savedStyles);
        // Merge default styles with saved user styles
        const defaultStyles = config.augmentation_styles;
        const mergedStyles = { ...defaultStyles, ...parsedStyles };
        
        setConfig(prevConfig => ({
          ...prevConfig,
          augmentation_styles: mergedStyles
        }));
      }
    } catch (error) {
      console.error('Error loading styles from localStorage:', error);
    }
  }, []);

  // Fetch available GeoJSON files only once when the component mounts
  useEffect(() => {
    // Only fetch if the list is empty
    if (geojsonFilesList.length === 0 && !isLoadingGeojsonFiles) {
      fetchGeojsonFilesList();
    }
  }, [fetchGeojsonFilesList, geojsonFilesList.length, isLoadingGeojsonFiles]);

  // State for running status
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [logMessages, setLogMessages] = useState<string[]>([]);
  const [augmentedImages, setAugmentedImages] = useState<any[]>([]);
  const [selectedTab, setSelectedTab] = useState('config');
  const [error, setError] = useState<string | null>(null);
  
  // Update selected GeoJSON when prop changes
  useEffect(() => {
    if (selectedGeojsonFilename) {
      setConfig(prevConfig => ({
        ...prevConfig,
        geojson_filename: selectedGeojsonFilename
      }));
    }
  }, [selectedGeojsonFilename]);

  // Function to update styles configuration
  const updateStyleConfig = (styleName: string, property: string, value: any) => {
    setConfig(prevConfig => {
      const updatedStyles = {
        ...prevConfig.augmentation_styles,
        [styleName]: {
          ...prevConfig.augmentation_styles[styleName],
          [property]: value
        }
      };
      
      // Save to localStorage
      // Only save custom styles, not default ones
      const defaultStyleNames = ['snow', 'autumn', 'flooded'];
      const customStyles = Object.fromEntries(
        Object.entries(updatedStyles).filter(([name]) => !defaultStyleNames.includes(name))
      );
      localStorage.setItem('augmentation_styles', JSON.stringify(customStyles));
      
      return {
        ...prevConfig,
        augmentation_styles: updatedStyles
      };
    });
  };

  // Function to rename a style
  const renameStyle = (oldName: string, newName: string) => {
    if (!newName.trim() || oldName === newName) return;
    
    setConfig(prevConfig => {
      const updatedStyles = {...prevConfig.augmentation_styles};
      // Create new style with the new name
      updatedStyles[newName] = updatedStyles[oldName];
      // Delete the old style
      delete updatedStyles[oldName];
      
      // Save to localStorage if it's a custom style
      const defaultStyleNames = ['snow', 'autumn', 'flooded'];
      if (!defaultStyleNames.includes(oldName)) {
        const customStyles = Object.fromEntries(
          Object.entries(updatedStyles).filter(([name]) => !defaultStyleNames.includes(name))
        );
        localStorage.setItem('augmentation_styles', JSON.stringify(customStyles));
      }
      
      return {
        ...prevConfig,
        augmentation_styles: updatedStyles
      };
    });
  };

  // Function to remove a style
  const removeStyle = (styleName: string) => {
    // Don't allow removing default styles (optional)
    const defaultStyles = ['snow', 'autumn', 'flooded'];
    if (defaultStyles.includes(styleName)) {
      setError("Cannot remove default styles");
      return;
    }
    
    setConfig(prevConfig => {
      const updatedStyles = {...prevConfig.augmentation_styles};
      delete updatedStyles[styleName];
      
      // Update localStorage to remove the style
      const customStyles = Object.fromEntries(
        Object.entries(updatedStyles).filter(([name]) => !defaultStyles.includes(name))
      );
      localStorage.setItem('augmentation_styles', JSON.stringify(customStyles));
      
      return {
        ...prevConfig,
        augmentation_styles: updatedStyles
      };
    });
  };

  // Function to update controlnet configuration
  const updateControlnetConfig = (index: number, property: string, value: any) => {
    setConfig(prevConfig => {
      const updatedControlnets = [...prevConfig.controlnets];
      updatedControlnets[index] = {
        ...updatedControlnets[index],
        [property]: value
      };
      return {
        ...prevConfig,
        controlnets: updatedControlnets
      };
    });
  };

  // Function to update controlnet parameters
  const updateControlnetParameter = (index: number, paramName: string, value: any) => {
    setConfig(prevConfig => {
      const updatedControlnets = [...prevConfig.controlnets];
      updatedControlnets[index] = {
        ...updatedControlnets[index],
        parameters: {
          ...updatedControlnets[index].parameters,
          [paramName]: value
        }
      };
      return {
        ...prevConfig,
        controlnets: updatedControlnets
      };
    });
  };

  // Handle basic config change
  const handleConfigChange = (property: string, value: any) => {
    setConfig(prevConfig => ({
      ...prevConfig,
      [property]: value
    }));
  };

  // Function to fetch available preprocessed images
  const fetchAvailableImages = async (page = 1) => {
    try {
      setLoadingImages(true);
      const response = await axios.get(`${apiBaseUrl}/preprocessed-images/`, {
        params: { page, page_size: 20, search: imageSearchQuery }
      });
      setAvailableImages(response.data.images || []);
      setTotalImages(response.data.total || 0);
      setImagesPage(page);
    } catch (error) {
      console.error('Error fetching preprocessed images:', error);
      setError('Failed to load preprocessed images.');
    } finally {
      setLoadingImages(false);
    }
  };

  // Function to fetch original uploaded images
  const fetchOriginalImages = async (page = 1) => {
    try {
      setLoadingOriginalImages(true);
      const response = await axios.get(`${apiBaseUrl}/uploaded-images/`, {
        params: { page, page_size: 20, search: originalImageSearchQuery }
      });
      setOriginalImages(response.data.images || []);
      setTotalOriginalImages(response.data.total || 0);
      setOriginalImagesPage(page);
    } catch (error) {
      console.error('Error fetching original images:', error);
      setError('Failed to load original images.');
    } finally {
      setLoadingOriginalImages(false);
    }
  };

  // Fetch both image types on component mount
  useEffect(() => {
    fetchAvailableImages();
    fetchOriginalImages();
  }, [apiBaseUrl]);

  // Fetch preprocessed images when search query changes
  useEffect(() => {
    fetchAvailableImages(1);
  }, [imageSearchQuery]);

  // Fetch original images when search query changes
  useEffect(() => {
    fetchOriginalImages(1);
  }, [originalImageSearchQuery]);

  // Toggle image selection
  const toggleImageSelection = (filename: string) => {
    setConfig(prevConfig => {
      const selectedImages = [...prevConfig.selected_images];
      
      if (selectedImages.includes(filename)) {
        // Remove if already selected
        return {
          ...prevConfig,
          selected_images: selectedImages.filter(name => name !== filename)
        };
      } else {
        // Add if not already selected
        return {
          ...prevConfig,
          selected_images: [...selectedImages, filename]
        };
      }
    });
  };

  // Select or deselect all images based on current tab
  const toggleSelectAll = () => {
    setConfig(prevConfig => {
      if (imageTypeTab === 'preprocessed') {
        if (prevConfig.selected_images.length >= availableImages.length) {
          // Deselect all preprocessed images
          const preprocessedFilenames = availableImages.map(img => img.filename);
          return {
            ...prevConfig,
            selected_images: prevConfig.selected_images.filter(name => !preprocessedFilenames.includes(name))
          };
        } else {
          // Select all preprocessed images
          const currentSelected = prevConfig.selected_images.filter(name => 
            !availableImages.some(img => img.filename === name)
          );
          return {
            ...prevConfig,
            selected_images: [...currentSelected, ...availableImages.map(img => img.filename)]
          };
        }
      } else {
        if (prevConfig.selected_images.length >= originalImages.length) {
          // Deselect all original images
          const originalFilenames = originalImages.map(img => img.filename);
          return {
            ...prevConfig,
            selected_images: prevConfig.selected_images.filter(name => !originalFilenames.includes(name))
          };
        } else {
          // Select all original images
          const currentSelected = prevConfig.selected_images.filter(name => 
            !originalImages.some(img => img.filename === name)
          );
          return {
            ...prevConfig,
            selected_images: [...currentSelected, ...originalImages.map(img => img.filename)]
          };
        }
      }
    });
  };

  // Function to run the diffusion process
  const runDiffusion = async () => {
    if (!config.geojson_filename) {
      setError("Please select a GeoJSON file first");
      return;
    }

    if (config.selected_images.length === 0) {
      setError("Please select at least one image to augment");
      return;
    }
    
    try {
      setIsRunning(true);
      setError(null);
      setProgress(0);
      setStatus('Initializing...');
      setLogMessages(['Starting diffusion process...']);
      
      // Send configuration to backend
      const response = await axios.post(`${apiBaseUrl}/configure-diffusion/`, config);
      setLogMessages(prev => [...prev, 'Configuration sent to server.']);
      
      // Start the diffusion process
      const runResponse = await axios.post(`${apiBaseUrl}/run-diffusion/`);
      setStatus('Processing');
      setLogMessages(prev => [...prev, 'Diffusion process started.']);
      
      // Poll for status updates
      const statusInterval = setInterval(async () => {
        try {
          const statusResponse = await axios.get(`${apiBaseUrl}/diffusion-status/`);
          const { progress: currentProgress, status: currentStatus, message } = statusResponse.data;
          
          setProgress(currentProgress);
          setStatus(currentStatus);
          
          if (message && !logMessages.includes(message)) {
            setLogMessages(prev => [...prev, message]);
          }
          
          if (currentStatus === 'Completed' || currentStatus === 'Failed') {
            clearInterval(statusInterval);
            if (currentStatus === 'Completed') {
              loadAugmentedImages();
            }
            setIsRunning(false);
          }
        } catch (error) {
          console.error('Error fetching status:', error);
        }
      }, 2000);
      
    } catch (error) {
      console.error('Error running diffusion:', error);
      setError('Failed to run diffusion. Check the console for details.');
      setIsRunning(false);
    }
  };

  // Function to load the augmented images
  const loadAugmentedImages = async () => {
    try {
      const response = await axios.get(`${apiBaseUrl}/augmented-images/`);
      setAugmentedImages(response.data.images || []);
      setLogMessages(prev => [...prev, `Loaded ${response.data.images?.length || 0} augmented images.`]);
    } catch (error) {
      console.error('Error loading augmented images:', error);
      setError('Failed to load augmented images.');
    }
  };

  // Load augmented images on component mount
  useEffect(() => {
    loadAugmentedImages();
  }, [apiBaseUrl]);

  // Add a new style with localStorage persistence
  const addNewStyle = () => {
    // Generate the next style number
    const existingStyles = Object.keys(config.augmentation_styles);
    const customStyleNumbers = existingStyles
      .filter(name => name.startsWith('style_'))
      .map(name => {
        const num = parseInt(name.replace('style_', ''));
        return isNaN(num) ? 0 : num;
      });
    
    // Find the next available number (starting from 1)
    let nextNum = 1;
    if (customStyleNumbers.length > 0) {
      nextNum = Math.max(...customStyleNumbers) + 1;
    }
    
    const styleName = `style_${nextNum}`;
    
    setConfig(prevConfig => {
      const updatedStyles = {
        ...prevConfig.augmentation_styles,
        [styleName]: {
          prompt: "Satellite image, photo-realistic, detailed",
          negative_prompt: "low quality, blurry, distorted, noisy",
          controlnet_conditioning_scale: [0.6, 0.8],
          enabled: true
        }
      };
      
      // Save custom styles to localStorage
      const defaultStyleNames = ['snow', 'autumn', 'flooded'];
      const customStyles = Object.fromEntries(
        Object.entries(updatedStyles).filter(([name]) => !defaultStyleNames.includes(name))
      );
      localStorage.setItem('augmentation_styles', JSON.stringify(customStyles));
      
      return {
        ...prevConfig,
        augmentation_styles: updatedStyles
      };
    });
  };

  return (
    <div className="w-full p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Diffusion-based Image Augmentation</h2>
        
        <div className="flex items-center space-x-4">
          {isRunning && (
            <div className="w-32">
              <Progress value={progress} className="h-2" />
            </div>
          )}
          <Button 
            onClick={runDiffusion} 
            disabled={isRunning || !config.geojson_filename}
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Running...
              </>
            ) : (
              <>Run Diffusion</>
            )}
          </Button>
        </div>
      </div>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          <span>{error}</span>
        </div>
      )}
      
      {!selectedGeojsonFilename && (
        <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-700 px-4 py-3 rounded">
          <div className="flex">
            <AlertTriangle className="h-5 w-5 mr-2" />
            <p>Please select a GeoJSON file first before running the diffusion process.</p>
          </div>
        </div>
      )}
      
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="min-h-[650px]">
        <TabsList className="mb-4">
          <TabsTrigger value="config">Configuration</TabsTrigger>
          <TabsTrigger value="styles">Augmentation Styles</TabsTrigger>
          <TabsTrigger value="controlnets">ControlNet Models</TabsTrigger>
          <TabsTrigger value="images">Images</TabsTrigger>
          <TabsTrigger value="results">Results</TabsTrigger>
          <TabsTrigger value="logs">Logs</TabsTrigger>
        </TabsList>
        
        <div className="h-full">
          <TabsContent value="config" className="mt-0 h-full">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Basic Configuration</CardTitle>
                <CardDescription>Configure the basic parameters for the diffusion process.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Add GeoJSON file selection at the top */}
                <div className="space-y-2 pb-4 border-b mb-2">
                  <Label htmlFor="geojson-file" className="flex items-center">
                    <FileJson className="mr-2 h-4 w-4" />
                    GeoJSON File:
                  </Label>
                  <Select 
                    value={config.geojson_filename || "none"}
                    onValueChange={(value) => handleConfigChange('geojson_filename', value === "none" ? null : value)}
                  >
                    <SelectTrigger id="geojson-file" className="w-full">
                      <SelectValue placeholder="Select GeoJSON file" />
                    </SelectTrigger>
                    <SelectContent>
                      {geojsonFilesList.length === 0 ? (
                        <SelectItem value="none">No GeoJSON files available</SelectItem>
                      ) : (
                        geojsonFilesList.map((filename) => (
                          <SelectItem key={filename} value={filename}>{filename}</SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground flex items-center">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-6 px-2 text-xs"
                      disabled={isLoadingGeojsonFiles} 
                      onClick={() => {
                        // Prevent spamming the refresh button
                        if (!isLoadingGeojsonFiles) {
                          fetchGeojsonFilesList();
                        }
                      }}
                    >
                      {isLoadingGeojsonFiles ? 'Loading...' : 'Refresh list'}
                    </Button>
                    {geojsonFilesList.length === 0 && " No GeoJSON files found. Please upload one first."}
                  </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="seed">Random Seed:</Label>
                    <Input 
                      id="seed" 
                      type="number" 
                      value={config.seed} 
                      onChange={(e) => handleConfigChange('seed', parseInt(e.target.value))}
                    />
                    <p className="text-sm text-muted-foreground">Use the same seed for reproducible results</p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="batch-size">Batch Size:</Label>
                    <Input 
                      id="batch-size" 
                      type="number" 
                      min={1}
                      max={4}
                      value={config.batch_size} 
                      onChange={(e) => handleConfigChange('batch_size', parseInt(e.target.value))}
                    />
                    <p className="text-sm text-muted-foreground">Number of images to process in parallel</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="model">Base Model:</Label>
                    <Select 
                      value={config.base_model_id} 
                      onValueChange={(value) => handleConfigChange('base_model_id', value)}
                    >
                      <SelectTrigger id="model">
                        <SelectValue placeholder="Select model" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="stable-diffusion-v1-5/stable-diffusion-v1-5">Stable Diffusion v1.5</SelectItem>
                        <SelectItem value="stabilityai/stable-diffusion-2-1">Stable Diffusion v2.1</SelectItem>
                        <SelectItem value="CompVis/stable-diffusion-v1-4">Stable Diffusion v1.4</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="target-size">Target Size:</Label>
                    <Select 
                      value={String(config.target_size[0])} 
                      onValueChange={(value) => handleConfigChange('target_size', [parseInt(value), parseInt(value)])}
                    >
                      <SelectTrigger id="target-size">
                        <SelectValue placeholder="Select size" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="256">256 x 256</SelectItem>
                        <SelectItem value="512">512 x 512</SelectItem>
                        <SelectItem value="768">768 x 768</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Strength: {config.strength.toFixed(2)}</Label>
                    <Slider 
                      min={0.1} 
                      max={1.0} 
                      step={0.05} 
                      value={[config.strength]}
                      onValueChange={([value]) => handleConfigChange('strength', value)} 
                    />
                    <p className="text-sm text-muted-foreground">Controls how much the original image is changed</p>
                  </div>

                  <div className="space-y-2">
                    <Label>Guidance Scale: {config.guidance_scale.toFixed(1)}</Label>
                    <Slider 
                      min={1.0} 
                      max={20.0} 
                      step={0.5} 
                      value={[config.guidance_scale]}
                      onValueChange={([value]) => handleConfigChange('guidance_scale', value)} 
                    />
                    <p className="text-sm text-muted-foreground">How closely the image follows the prompt</p>
                  </div>

                  <div className="space-y-2">
                    <Label>Inference Steps: {config.num_inference_steps}</Label>
                    <Slider 
                      min={20} 
                      max={150} 
                      step={5} 
                      value={[config.num_inference_steps]}
                      onValueChange={([value]) => handleConfigChange('num_inference_steps', value)} 
                    />
                    <p className="text-sm text-muted-foreground">More steps = higher quality but slower</p>
                  </div>

                  <div className="flex items-center space-x-2 pt-4">
                    <Switch 
                      checked={config.save_control_images}
                      onCheckedChange={(value) => handleConfigChange('save_control_images', value)}
                      id="save-control-images"
                    />
                    <Label htmlFor="save-control-images">Save Control Images</Label>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="styles" className="mt-0 h-full">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Augmentation Styles</CardTitle>
                <CardDescription>Configure the different augmentation styles to apply to the images.</CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {Object.entries(config.augmentation_styles).map(([styleName, styleConfig], index) => (
                    <AccordionItem key={styleName} value={styleName} className="border-b">
                      <div className="flex items-center justify-between">
                        <AccordionTrigger className="flex-1">
                          <div className="flex items-center">
                            {styleName === 'snow' && <CloudSnow className="h-5 w-5 mr-2" />}
                            {styleName === 'autumn' && <Paintbrush className="h-5 w-5 mr-2" />}
                            {styleName === 'flooded' && <Droplets className="h-5 w-5 mr-2" />}
                            <span className="capitalize">{styleName}</span>
                          </div>
                        </AccordionTrigger>
                        <div className="flex items-center px-4 space-x-2">
                          <Switch 
                            checked={styleConfig.enabled}
                            onCheckedChange={(value) => updateStyleConfig(styleName, 'enabled', value)}
                            id={`enable-${styleName}`}
                          />
                          {/* Edit button that opens rename dialog */}
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <span className="sr-only">Edit style name</span>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                                </svg>
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[425px]">
                              <DialogHeader>
                                <DialogTitle>Rename Style</DialogTitle>
                                <DialogDescription>
                                  Enter a new name for this augmentation style
                                </DialogDescription>
                              </DialogHeader>
                              <div className="py-4">
                                <RenameStyleForm 
                                  styleName={styleName} 
                                  onRename={(newName) => renameStyle(styleName, newName)} 
                                />
                              </div>
                            </DialogContent>
                          </Dialog>
                          
                          {/* Delete button */}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => removeStyle(styleName)}
                            disabled={['snow', 'autumn', 'flooded'].includes(styleName)} // Prevent removing default styles
                          >
                            <span className="sr-only">Remove style</span>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </Button>
                        </div>
                      </div>
                      <AccordionContent>
                        <div className="space-y-4 pt-2">
                          <div className="space-y-2">
                            <Label htmlFor={`${styleName}-prompt`}>Prompt:</Label>
                            <Input
                              id={`${styleName}-prompt`}
                              value={styleConfig.prompt}
                              onChange={(e) => updateStyleConfig(styleName, 'prompt', e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`${styleName}-negative`}>Negative Prompt:</Label>
                            <Input
                              id={`${styleName}-negative`}
                              value={styleConfig.negative_prompt}
                              onChange={(e) => updateStyleConfig(styleName, 'negative_prompt', e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>ControlNet Conditioning Scale:</Label>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <Label>Canny Scale: {styleConfig.controlnet_conditioning_scale[0].toFixed(2)}</Label>
                                <Slider 
                                  min={0.1} 
                                  max={1.0} 
                                  step={0.05} 
                                  value={[styleConfig.controlnet_conditioning_scale[0]]}
                                  onValueChange={([value]) => {
                                    const newScales = [...styleConfig.controlnet_conditioning_scale];
                                    newScales[0] = value;
                                    updateStyleConfig(styleName, 'controlnet_conditioning_scale', newScales);
                                  }} 
                                />
                              </div>
                              <div>
                                <Label>Depth Scale: {styleConfig.controlnet_conditioning_scale[1].toFixed(2)}</Label>
                                <Slider 
                                  min={0.1} 
                                  max={1.0} 
                                  step={0.05} 
                                  value={[styleConfig.controlnet_conditioning_scale[1]]}
                                  onValueChange={([value]) => {
                                    const newScales = [...styleConfig.controlnet_conditioning_scale];
                                    newScales[1] = value;
                                    updateStyleConfig(styleName, 'controlnet_conditioning_scale', newScales);
                                  }} 
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
                <div className="mt-4">
                  <Button 
                    variant="outline" 
                    onClick={addNewStyle}
                  >
                    Add New Style
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="controlnets" className="mt-0 h-full">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>ControlNet Models</CardTitle>
                <CardDescription>Configure ControlNet models for guided image generation.</CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {config.controlnets.map((controlnet, index) => (
                    <AccordionItem key={index} value={`controlnet-${index}`} className="border-b">
                      <div className="flex items-center justify-between">
                        <AccordionTrigger className="flex-1">
                          <div className="flex items-center">
                            <span className="capitalize">{controlnet.type} ControlNet</span>
                          </div>
                        </AccordionTrigger>
                        <div className="flex items-center px-4">
                          <Switch 
                            checked={controlnet.enabled}
                            onCheckedChange={(value) => updateControlnetConfig(index, 'enabled', value)}
                            id={`enable-controlnet-${index}`}
                          />
                        </div>
                      </div>
                      <AccordionContent>
                        <div className="space-y-4 pt-2">
                          <div className="space-y-2">
                            <Label htmlFor={`controlnet-${index}-model`}>Model Path:</Label>
                            <Input
                              id={`controlnet-${index}-model`}
                              value={controlnet.model_path}
                              onChange={(e) => updateControlnetConfig(index, 'model_path', e.target.value)}
                            />
                          </div>
                          
                          {controlnet.type === 'canny' && (
                            <div className="space-y-4">
                              <div>
                                <Label>Low Threshold: {controlnet.parameters.low_threshold}</Label>
                                <Slider 
                                  min={50} 
                                  max={200} 
                                  step={5} 
                                  value={[controlnet.parameters.low_threshold ?? 100]}
                                  onValueChange={([value]) => updateControlnetParameter(index, 'low_threshold', value)} 
                                />
                              </div>
                              <div>
                                <Label>High Threshold: {controlnet.parameters.high_threshold}</Label>
                                <Slider 
                                  min={100} 
                                  max={300} 
                                  step={5} 
                                  value={[controlnet.parameters.high_threshold ?? 200]}
                                  onValueChange={([value]) => updateControlnetParameter(index, 'high_threshold', value)} 
                                />
                              </div>
                            </div>
                          )}
                          
                          {controlnet.type === 'depth' && (
                            <div className="space-y-4">
                              <div>
                                <Label>Lower Percentile: {controlnet.parameters.lower_percentile}</Label>
                                <Slider 
                                  min={0} 
                                  max={20} 
                                  step={1} 
                                  value={[controlnet.parameters.lower_percentile]}
                                  onValueChange={([value]) => updateControlnetParameter(index, 'lower_percentile', value)} 
                                />
                              </div>
                              <div>
                                <Label>Upper Percentile: {controlnet.parameters.upper_percentile}</Label>
                                <Slider 
                                  min={80} 
                                  max={100} 
                                  step={1} 
                                  value={[controlnet.parameters.upper_percentile]}
                                  onValueChange={([value]) => updateControlnetParameter(index, 'upper_percentile', value)} 
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="images" className="mt-0 h-full">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Select Images to Augment</CardTitle>
                <CardDescription>Choose which images to apply augmentation styles to</CardDescription>
              </CardHeader>
              <CardContent>
                {/* Add tabs to toggle between preprocessed and original images */}
                <Tabs 
                  value={imageTypeTab} 
                  onValueChange={(v) => setImageTypeTab(v as 'preprocessed' | 'original')}
                  className="mb-4"
                >
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="preprocessed">Preprocessed Images</TabsTrigger>
                    <TabsTrigger value="original">Original Images</TabsTrigger>
                  </TabsList>
                </Tabs>

                <div className="flex items-center justify-between mb-4">
                  <div className="relative w-full max-w-sm">
                    <Input
                      placeholder="Search images..."
                      value={imageTypeTab === 'preprocessed' ? imageSearchQuery : originalImageSearchQuery}
                      onChange={(e) => {
                        if (imageTypeTab === 'preprocessed') {
                          setImageSearchQuery(e.target.value);
                        } else {
                          setOriginalImageSearchQuery(e.target.value);
                        }
                      }}
                      className="pr-8"
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                      <svg className="w-4 h-4 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="11" cy="11" r="8" />
                        <path d="M21 21l-4.35-4.35" />
                      </svg>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    onClick={toggleSelectAll}
                    className="ml-2"
                  >
                    {((imageTypeTab === 'preprocessed' && config.selected_images.length >= availableImages.length && availableImages.length > 0) ||
                      (imageTypeTab === 'original' && config.selected_images.length >= originalImages.length && originalImages.length > 0))
                      ? "Deselect All"
                      : "Select All"}
                  </Button>
                </div>

                {/* Show images based on selected tab */}
                {imageTypeTab === 'preprocessed' ? (
                  // Preprocessed Images
                  loadingImages ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                      <span className="ml-2 text-muted-foreground">Loading preprocessed images...</span>
                    </div>
                  ) : availableImages.length === 0 ? (
                    <div className="text-center py-12 border rounded-lg bg-muted/30">
                      <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                      <p className="text-lg font-medium">No preprocessed images found</p>
                      <p className="text-sm text-muted-foreground mt-2">Preprocess some images first before augmentation</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                      {availableImages.map((image) => (
                        <div
                          key={image.filename}
                          className={`relative rounded-lg overflow-hidden border cursor-pointer transition-all ${
                            config.selected_images.includes(image.filename)
                              ? "ring-2 ring-primary border-primary"
                              : "hover:border-muted-foreground/50"
                          }`}
                          onClick={() => toggleImageSelection(image.filename)}
                        >
                          <div className="aspect-square relative">
                            <img
                              src={image.image_url}
                              alt={image.filename}
                              className="object-cover w-full h-full"
                            />
                            {config.selected_images.includes(image.filename) && (
                              <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
                                <Check className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <div className="p-2 text-xs truncate">{image.filename}</div>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  // Original Images
                  loadingOriginalImages ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                      <span className="ml-2 text-muted-foreground">Loading original images...</span>
                    </div>
                  ) : originalImages.length === 0 ? (
                    <div className="text-center py-12 border rounded-lg bg-muted/30">
                      <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                      <p className="text-lg font-medium">No original images found</p>
                      <p className="text-sm text-muted-foreground mt-2">Upload some images first before augmentation</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                      {originalImages.map((image) => (
                        <div
                          key={image.filename}
                          className={`relative rounded-lg overflow-hidden border cursor-pointer transition-all ${
                            config.selected_images.includes(image.filename)
                              ? "ring-2 ring-primary border-primary"
                              : "hover:border-muted-foreground/50"
                          }`}
                          onClick={() => toggleImageSelection(image.filename)}
                        >
                          <div className="aspect-square relative">
                            <img
                              src={image.image_url}
                              alt={image.filename}
                              className="object-cover w-full h-full"
                            />
                            {config.selected_images.includes(image.filename) && (
                              <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
                                <Check className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <div className="p-2 text-xs truncate">{image.filename}</div>
                        </div>
                      ))}
                    </div>
                  )
                )}

                {/* Pagination for preprocessed images */}
                {imageTypeTab === 'preprocessed' && totalImages > availableImages.length && (
                  <div className="flex justify-center mt-4 space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fetchAvailableImages(imagesPage - 1)}
                      disabled={imagesPage === 1 || loadingImages}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fetchAvailableImages(imagesPage + 1)}
                      disabled={imagesPage * 20 >= totalImages || loadingImages}
                    >
                      Next
                    </Button>
                  </div>
                )}

                {/* Pagination for original images */}
                {imageTypeTab === 'original' && totalOriginalImages > originalImages.length && (
                  <div className="flex justify-center mt-4 space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fetchOriginalImages(originalImagesPage - 1)}
                      disabled={originalImagesPage === 1 || loadingOriginalImages}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fetchOriginalImages(originalImagesPage + 1)}
                      disabled={originalImagesPage * 20 >= totalOriginalImages || loadingOriginalImages}
                    >
                      Next
                    </Button>
                  </div>
                )}

                {config.selected_images.length > 0 && (
                  <div className="mt-4 p-3 bg-muted rounded-lg">
                    <p className="text-sm font-medium">
                      {config.selected_images.length} image{config.selected_images.length !== 1 && 's'} selected
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="results" className="mt-0 h-full">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Augmented Images</CardTitle>
                <CardDescription>Results from the diffusion process</CardDescription>
              </CardHeader>
              <CardContent>
                {augmentedImages.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {augmentedImages.map((image, index) => (
                      <Card key={index} className="overflow-hidden">
                        <div className="aspect-square relative">
                          <img 
                            src={image.image_url} 
                            alt={`Augmented image ${image.style}`}
                            className="object-cover w-full h-full"
                          />
                        </div>
                        <CardFooter className="p-2 flex justify-between">
                          <span className="capitalize font-medium">{image.style}</span>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" onClick={() => window.open(image.image_url)}>
                                  <Cloud className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>View full size</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <AlertTriangle className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-lg font-medium">No augmented images generated yet</p>
                    <p className="text-sm text-muted-foreground mt-2">Run the diffusion process to create augmented satellite images</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="logs" className="mt-0 h-full">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Process Logs</CardTitle>
                <CardDescription>View the logs from the diffusion process</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-muted p-4 rounded-lg h-[400px] overflow-y-auto font-mono text-sm">
                  {logMessages.length > 0 ? logMessages.map((message, index) => (
                    <div key={index} className="pb-1">
                      <span className="text-muted-foreground">[{new Date().toLocaleTimeString()}]</span> {message}
                    </div>
                  )) : (
                    <div className="text-muted-foreground">No logs yet. Run the diffusion process to see logs here.</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </div>
      </Tabs>

      {status && (
        <div className="mt-4 flex items-center">
          <div className="text-sm font-medium mr-2">Status:</div>
          <div className="text-sm">{status}</div>
        </div>
      )}
    </div>
  );
}

// Add this component for renaming styles
// Add this component after the main Diffusion component
function RenameStyleForm({ styleName, onRename }: { styleName: string, onRename: (newName: string) => void }) {
  const [newName, setNewName] = useState(styleName);
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRename(newName);
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="new-style-name">Style Name</Label>
        <Input 
          id="new-style-name"
          value={newName} 
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Enter new style name" 
        />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={!newName.trim() || newName === styleName}>
          Save Changes
        </Button>
      </DialogFooter>
    </form>
  );
}