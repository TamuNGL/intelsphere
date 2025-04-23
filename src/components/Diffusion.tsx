"use client"

import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { 
  AlertCircle, 
  Cloud, 
  AlertTriangle, 
  CloudSnow, 
  Cloudy, 
  Droplets, 
  Paintbrush, 
  Loader2, 
  FileJson, 
  Check, 
  Image as ImageIcon, 
  GridIcon, 
  ListIcon, 
  Download as DownloadIcon, 
  XIcon, 
  ChevronDownIcon, 
  ChevronUpIcon, 
  MaximizeIcon, 
  MoreVerticalIcon,
  Trash as TrashIcon,
  CheckSquare as CheckSquareIcon,
  ChevronRight as ChevronRightIcon,
  File as FileIcon,
  Layers,
  Mountain,
  StopCircle,
  Info as InfoIcon
} from "lucide-react";
import useSettings from '@/hooks/useSettings';
import useGeojson from '@/hooks/useGeojson';
import useImages from '@/hooks/useImages';
import useLocalStorage from '@/hooks/useLocalStorage';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from '@/hooks/use-toast';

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
  flux_model_path?: string; // Added for FLUX support
  adapter_name?: string; // Added for FLUX support
  adapter_weight?: number; // Added for FLUX support
  parameters: ControlNetParameters;
  enabled: boolean;
}

interface DiffusionConfig {
  seed: number;
  base_model_id: string;
  model_type: string; // Added for distinguishing between 'stable-diffusion' and 'flux'
  target_size: number[];
  strength: number;
  guidance_scale: number;
  num_inference_steps: number;
  batch_size: number;
  max_sequence_length?: number; // Added for FLUX models
  save_control_images: boolean;
  geojson_filename: string | null;
  selected_images: string[];
  multi_gpu: boolean;
  controlnets: ControlNet[];
  augmentation_styles: AugmentationStyles;
}

interface DiffusionProps {
  selectedGeojsonFilename: string | null;
}

export default function Diffusion({ selectedGeojsonFilename }: DiffusionProps) {
  const { apiBaseUrl } = useSettings();
  const { geojsonFilesList, fetchGeojsonFilesList, isLoadingGeojsonFiles } = useGeojson();
  
  // State for diffusion configuration - using useLocalStorage instead of useState
  const [config, setConfig] = useLocalStorage<DiffusionConfig>("diffusion_config", {
    seed: 42,
    base_model_id: "stable-diffusion-v1-5/stable-diffusion-v1-5",
    model_type: "stable-diffusion",
    target_size: [512, 512],
    strength: 0.5,
    guidance_scale: 10.0,
    num_inference_steps: 100,
    batch_size: 1,
    max_sequence_length: 256,
    save_control_images: false,
    geojson_filename: null, // Initialize as null and load from localStorage
    selected_images: [],
    multi_gpu: true,
    controlnets: [
      {
        type: "canny",
        model_path: "lllyasviel/sd-controlnet-canny",
        flux_model_path: "black-forest-labs/FLUX.1-Canny-dev",
        adapter_name: "canny",
        adapter_weight: 0.85,
        parameters: {
          low_threshold: 30,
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

  // Helper function to safely access config properties
  const safeConfigAccess = {
    getSelectedImages: () => config?.selected_images || [],
    getControlnets: () => config?.controlnets || [],
    getAugmentationStyles: () => config?.augmentation_styles || {},
    getGeojsonFilename: () => config?.geojson_filename || null,
    // Add more safe accessors as needed
  };
  
  // Validate the config structure to ensure all required properties exist
  useEffect(() => {
    let needsUpdate = false;
    const updatedConfig = { ...config };
    
    // Ensure selected_images is always an array
    if (!updatedConfig.selected_images) {
      console.log("selected_images is undefined, initializing to empty array");
      updatedConfig.selected_images = [];
      needsUpdate = true;
    }
    
    // Ensure controlnets is always an array
    if (!updatedConfig.controlnets || !Array.isArray(updatedConfig.controlnets)) {
      console.log("controlnets is undefined or not an array, initializing with defaults");
      updatedConfig.controlnets = [
        {
          type: "canny",
          model_path: "lllyasviel/sd-controlnet-canny",
          flux_model_path: "black-forest-labs/FLUX.1-Canny-dev",
          adapter_name: "canny",
          adapter_weight: 0.85,
          parameters: {
            low_threshold: 30,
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
      ];
      needsUpdate = true;
    }
    
    // Ensure augmentation_styles exists
    if (!updatedConfig.augmentation_styles) {
      console.log("augmentation_styles is undefined, initializing with defaults");
      updatedConfig.augmentation_styles = {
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
      };
      needsUpdate = true;
    }
    
    // Update the config if any property was undefined
    if (needsUpdate) {
      console.log("Updating config with validated structure:", updatedConfig);
      setConfig(updatedConfig);
    }
  }, [config, setConfig]);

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
  const [imageTypeTab, setImageTypeTab] = useLocalStorage<'preprocessed' | 'original'>('imageTypeTab', 'preprocessed');

  // Logs tracking state
  const [logMessages, setLogMessages] = useState<string[]>([]);
  const seenLogsRef = useRef<Set<string>>(new Set<string>());
  
  // Other state variables
  const [selectedTab, setSelectedTab] = useLocalStorage<string>("diffusionSelectedTab", "config");

  // Use a ref to track if initial load is complete
  const initialLoadCompleteRef = useRef<boolean>(false);

  // Set up state for the selected GeoJSON file using useLocalStorage
  const [selectedGeojsonFile, setSelectedGeojsonFile] = useLocalStorage<string | null>("selectedGeojsonFile", null);

  // Use useLocalStorage for the overwrite toggle to persist across refreshes
  const [overwrite, setOverwrite] = useLocalStorage<boolean>("diffusionOverwrite", false);

  // Add these new state variables for augmented image management
  const [fullScreenImage, setFullScreenImage] = useState<string | null>(null);
  const [selectedAugmentedImages, setSelectedAugmentedImages] = useState<string[]>([]);
  const [styleFilter, setStyleFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<string>("newest");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{show: boolean, style?: string, filename?: string}>({ show: false });
  const [groupByStyle, setGroupByStyle] = useState<boolean>(true);
  const [expandedStyles, setExpandedStyles] = useState<Set<string>>(new Set());

  // Add these state variables for download progress tracking
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [downloadFileName, setDownloadFileName] = useState<string>("");
  const [downloadingImage, setDownloadingImage] = useState<{ style: string, filename: string } | null>(null);

  // Load saved config from localStorage on component mount
  useEffect(() => {
    try {
      console.log("Loading configuration from localStorage");
      
      // Don't run loading logic more than once
      if (initialLoadCompleteRef.current) {
        console.log("Initial load already complete, skipping");
        return;
      }
      
      // GeoJSON handling is now done in a separate dedicated useEffect
      
      // Load styles
      const savedStyles = localStorage.getItem('augmentation_styles');
      if (savedStyles) {
        console.log("Found saved styles:", savedStyles);
        
        try {
          const parsedStyles = JSON.parse(savedStyles);
          // Merge default styles with saved user styles while preserving enabled state
          const defaultStyles = config.augmentation_styles;
          const mergedStyles = Object.keys(defaultStyles).reduce((acc, styleName) => {
            if (parsedStyles[styleName]) {
              acc[styleName] = {
                ...defaultStyles[styleName],
                ...parsedStyles[styleName]
              };
            } else {
              acc[styleName] = defaultStyles[styleName];
            }
            return acc;
          }, {} as AugmentationStyles);
          
          // Add any additional custom styles
          Object.keys(parsedStyles).forEach(styleName => {
            if (!defaultStyles[styleName]) {
              mergedStyles[styleName] = parsedStyles[styleName];
            }
          });
          
          console.log("Merged styles:", mergedStyles);
          
          setConfig(prevConfig => ({
            ...prevConfig,
            augmentation_styles: mergedStyles
          }));
        } catch (parseError) {
          console.error("Error parsing saved styles:", parseError);
        }
      } else {
        console.log("No saved styles found, initializing defaults");
        
        // Ensure default styles are enabled/disabled as desired
        setConfig(prevConfig => {
          const defaultStyles = {
            ...prevConfig.augmentation_styles,
            snow: {
              ...prevConfig.augmentation_styles.snow,
              enabled: true
            },
            autumn: {
              ...prevConfig.augmentation_styles.autumn,
              enabled: false
            },
            flooded: {
              ...prevConfig.augmentation_styles.flooded,
              enabled: false
            }
          };
          
          return {
            ...prevConfig,
            augmentation_styles: defaultStyles
          };
        });
        
        // Save these defaults to localStorage
        localStorage.setItem('augmentation_styles', JSON.stringify(config.augmentation_styles));
      }
      
      // Load general config
      const savedConfig = localStorage.getItem('diffusion_config');
      if (savedConfig) {
        console.log("Found saved config:", savedConfig);
        
        try {
          const parsedConfig = JSON.parse(savedConfig);
          
          // Create a merged config that preserves the proper structure
          setConfig(prevConfig => {
            const newConfig = {
              ...prevConfig,
              seed: parsedConfig.seed ?? prevConfig.seed,
              base_model_id: parsedConfig.base_model_id ?? prevConfig.base_model_id,
              target_size: parsedConfig.target_size ?? prevConfig.target_size,
              strength: parsedConfig.strength ?? prevConfig.strength,
              guidance_scale: parsedConfig.guidance_scale ?? prevConfig.guidance_scale,
              num_inference_steps: parsedConfig.num_inference_steps ?? prevConfig.num_inference_steps,
              batch_size: parsedConfig.batch_size ?? prevConfig.batch_size,
              save_control_images: parsedConfig.save_control_images ?? prevConfig.save_control_images,
              // Don't update geojson_filename here, it's handled in the dedicated GeoJSON useEffect
              multi_gpu: parsedConfig.multi_gpu ?? prevConfig.multi_gpu,
            };
            
            // Handle controlnets separately to ensure proper structure
            if (parsedConfig.controlnets && Array.isArray(parsedConfig.controlnets)) {
              newConfig.controlnets = parsedConfig.controlnets;
            }
            
            console.log("Merged config:", newConfig);
            return newConfig;
          });
        } catch (parseError) {
          console.error("Error parsing saved config:", parseError);
        }
      } else {
        console.log("No saved config found");
      }
      
      // Mark initial load as complete
      initialLoadCompleteRef.current = true;
      
    } catch (error) {
      console.error("Error loading configuration:", error);
    } finally {
      initialLoadCompleteRef.current = true;
    }
  }, []);

  // Save config to localStorage when it changes
  useEffect(() => {
    try {
      // Don't save during initial render or if initial load hasn't completed
      if (!initialLoadCompleteRef.current || Object.keys(config.augmentation_styles).length === 0) {
        console.log("Skipping save as initial load is not complete or config is empty");
        return;
      }
      
      console.log("Saving configuration to localStorage");
      
      // Save styles
      const stylesToSave = JSON.stringify(config.augmentation_styles);
      localStorage.setItem('augmentation_styles', stylesToSave);
      console.log("Saved styles:", stylesToSave);
      
      // Save general config without selected_images
      const { selected_images, ...configToSave } = config;
      const configString = JSON.stringify(configToSave);
      localStorage.setItem('diffusion_config', configString);
      console.log("Saved config:", configString);
    } catch (error) {
      console.error('Error saving configuration to localStorage:', error);
    }
  }, [config]);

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
  const [processingStage, setProcessingStage] = useState('');
  const [currentStep, setCurrentStep] = useState(0);
  const [totalSteps, setTotalSteps] = useState(0);
  const [currentImage, setCurrentImage] = useState('');
  const [currentStyle, setCurrentStyle] = useState('');
  const [stepProgress, setStepProgress] = useState(0);
  // Add new state variables to track progress across all images and styles
  const [currentStyleIndex, setCurrentStyleIndex] = useState(0);
  const [totalStylesCount, setTotalStylesCount] = useState(0);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [totalImagesCount, setTotalImagesCount] = useState(0);
  const [totalTasksCompleted, setTotalTasksCompleted] = useState(0);
  const [totalTasks, setTotalTasks] = useState(0);
  const [augmentedImages, setAugmentedImages] = useState<any[]>([]);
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

  // Add a useEffect hook to update the config when selectedGeojsonFile changes
  useEffect(() => {
    if (selectedGeojsonFile) {
      console.log(`Updating config with GeoJSON file from localStorage: ${selectedGeojsonFile}`);
      setConfig(prevConfig => ({
        ...prevConfig,
        geojson_filename: selectedGeojsonFile
      }));
    }
  }, [selectedGeojsonFile]);

  // Function to update styles configuration
  const updateStyleConfig = (styleName: string, property: string, value: any) => {
    console.log(`Updating style config: ${styleName}.${property} = `, value);
    
    setConfig((prevConfig: DiffusionConfig) => {
      const updatedStyles = {
        ...prevConfig.augmentation_styles,
        [styleName]: {
          ...prevConfig.augmentation_styles[styleName],
          [property]: value
        }
      };
      
      console.log("Updated styles:", updatedStyles);
      
      // Return the new config with updated styles
      return {
        ...prevConfig,
        augmentation_styles: updatedStyles
      };
    });
  };

  // Function to rename a style
  const renameStyle = (oldName: string, newName: string) => {
    console.log(`Renaming style from ${oldName} to ${newName}`);
    
    if (oldName === newName) {
      console.log("No change in name, skipping");
      return;
    }
    
    setConfig((prevConfig: DiffusionConfig) => {
      // Skip if the new name already exists
      if (prevConfig.augmentation_styles[newName]) {
        console.warn(`Style with name ${newName} already exists, skipping rename`);
        return prevConfig;
      }
      
      const { [oldName]: styleToRename, ...otherStyles } = prevConfig.augmentation_styles;
      
      // Skip if the style to rename doesn't exist
      if (!styleToRename) {
        console.warn(`Style with name ${oldName} doesn't exist, skipping rename`);
        return prevConfig;
      }
      
      // Create updated styles with the new name
      const updatedStyles = {
        ...otherStyles,
        [newName]: styleToRename
      } as AugmentationStyles; // Cast to ensure type safety
      
      console.log("Updated styles after rename:", updatedStyles);
      
      // Return the updated config with proper type
      return {
        ...prevConfig,
        augmentation_styles: updatedStyles
      };
    });
  };

  // Function to remove a style
  const removeStyle = (styleName: string) => {
    console.log(`Removing style: ${styleName}`);
    
    // Don't allow removing default styles
    const defaultStyleNames = ['snow', 'autumn', 'flooded'];
    if (defaultStyleNames.includes(styleName)) {
      console.warn(`Cannot remove default style: ${styleName}`);
      return;
    }
    
    setConfig((prevConfig: DiffusionConfig) => {
      const { [styleName]: styleToRemove, ...updatedStyles } = prevConfig.augmentation_styles;
      
      // Skip if the style doesn't exist
      if (!styleToRemove) {
        console.warn(`Style with name ${styleName} doesn't exist, skipping removal`);
        return prevConfig;
      }
      
      console.log("Updated styles after removal:", updatedStyles);
      
      // Return the updated config with proper type
      return {
        ...prevConfig,
        augmentation_styles: updatedStyles as AugmentationStyles // Cast to ensure type safety
      };
    });
  };

  // Function to update controlnet configuration
  const updateControlnetConfig = (index: number, property: string, value: any) => {
    setConfig((prevConfig: DiffusionConfig) => {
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
    setConfig((prevConfig: DiffusionConfig) => {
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
    // Special handling for geojson_filename to ensure it's saved to localStorage
    if (property === 'geojson_filename') {
      console.log(`Handling GeoJSON file change: ${value}`);
      if (value) {
        // Use the dedicated function to ensure consistent state updates
        handleGeojsonFileSelect(value);
      } else {
        // Clear the GeoJSON file selection
        setSelectedGeojsonFile(null);
        setConfig((prevConfig: DiffusionConfig) => ({
          ...prevConfig,
          geojson_filename: null
        }));
        
        toast({
          title: "GeoJSON File Cleared",
          description: "No GeoJSON file selected"
        });
      }
    } else {
      setConfig((prevConfig: DiffusionConfig) => {
        const updatedConfig = { ...prevConfig, [property]: value };
        
        // When model_type is changed to flux, update base_model_id and controlnet settings
        if (property === 'model_type' && value === 'flux') {
          // For FLUX.1-Canny-dev, we directly use the model without base model + adapters
          updatedConfig.base_model_id = "black-forest-labs/FLUX.1-Canny-dev";
          
          // Update controlnets to ensure only Canny is enabled for FLUX
          updatedConfig.controlnets = updatedConfig.controlnets.map((controlnet: ControlNet) => {
            if (controlnet.type === 'canny') {
              return {
                ...controlnet,
                flux_model_path: 'black-forest-labs/FLUX.1-Canny-dev',
                enabled: true
              };
            } else {
              // Disable other controlnets for FLUX
              return {
                ...controlnet,
                enabled: false
              };
            }
          });
          
          toast({
            title: "Model Updated",
            description: "Changed to FLUX.1-Canny-dev model"
          });
        }
        
        // When model_type is changed to stable-diffusion, update base_model_id if it's a FLUX model
        else if (property === 'model_type' && value === 'stable-diffusion' && 
                 prevConfig.base_model_id.includes('FLUX')) {
          updatedConfig.base_model_id = "stable-diffusion-v1-5/stable-diffusion-v1-5";
          toast({
            title: "Model Updated",
            description: "Changed to Stable Diffusion model"
          });
        }
        
        // When base model is changed to SD 1.5, update controlnets to standard versions
        else if (property === 'base_model_id' && value.includes('stable-diffusion-v1-5')) {
          // SD 1.5 compatible controlnet models
          const sd15ControlnetMap: {[key: string]: string} = {
            'canny': 'lllyasviel/sd-controlnet-canny',
            'depth': 'lllyasviel/sd-controlnet-depth',
            'normal': 'lllyasviel/sd-controlnet-normal',
            'openpose': 'lllyasviel/sd-controlnet-openpose',
            'mlsd': 'lllyasviel/sd-controlnet-mlsd',
            'scribble': 'lllyasviel/sd-controlnet-scribble',
            'seg': 'lllyasviel/sd-controlnet-seg'
          };
          
          // Update each controlnet model path
          const updatedControlnets = updatedConfig.controlnets.map((controlnet: ControlNet) => {
            if (sd15ControlnetMap[controlnet.type]) {
              return {
                ...controlnet,
                model_path: sd15ControlnetMap[controlnet.type]
              };
            }
            return controlnet;
          });
          
          updatedConfig.controlnets = updatedControlnets;
          toast({
            title: "ControlNets Updated",
            description: "Updated to SD 1.5 compatible ControlNet models"
          });
          
          // Also set model_type to stable-diffusion
          updatedConfig.model_type = "stable-diffusion";
        }
        
        // When changing to FLUX model
        else if (property === 'base_model_id' && value.includes('FLUX')) {
          // Set model_type to flux
          updatedConfig.model_type = "flux";
          
          // Update controlnets - only enable canny for FLUX
          updatedConfig.controlnets = updatedConfig.controlnets.map((controlnet: ControlNet) => {
            if (controlnet.type === 'canny') {
              return {
                ...controlnet,
                flux_model_path: 'black-forest-labs/FLUX.1-Canny-dev',
                enabled: true
              };
            } else {
              // Disable non-canny controlnets for FLUX
              return {
                ...controlnet,
                enabled: false
              };
            }
          });
          
          toast({
            title: "Model Type Updated",
            description: "Changed to FLUX model type with appropriate adapters"
          });
        }
        
        return updatedConfig;
      });
    }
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

  // Modify toggleImageSelection to use safe access
  const toggleImageSelection = (filename: string) => {
    setConfig(prevConfig => {
      // Safely get the current selected images, defaulting to an empty array if undefined
      const currentSelected = safeConfigAccess.getSelectedImages();
      
      // Toggle selection
      const isSelected = currentSelected.includes(filename);
      const selectedImages = isSelected 
        ? currentSelected.filter(name => name !== filename)
        : [...currentSelected, filename];
      
      return {
        ...prevConfig,
        selected_images: selectedImages
      };
    });
  };

  // Modify toggleSelectAll to use safe access
  const toggleSelectAll = () => {
    setConfig(prevConfig => {
      // Get current selection safely
      const currentSelected = safeConfigAccess.getSelectedImages();
      
      if (imageTypeTab === 'preprocessed') {
        const preprocessedFilenames = availableImages.map(image => image.filename);
        
        // Check if all preprocessed images are already selected
        if (currentSelected.length >= availableImages.length) {
          // Safely filter selected images to remove all preprocessed ones
          return {
            ...prevConfig,
            selected_images: currentSelected.filter(name => !preprocessedFilenames.includes(name))
          };
        } else {
          // Add all preprocessed images that aren't already selected
          const currentSelectedSet = new Set(currentSelected);
          const newSelected = [...currentSelected];
          
          for (const filename of preprocessedFilenames) {
            if (!currentSelectedSet.has(filename)) {
              newSelected.push(filename);
            }
          }
          
          return {
            ...prevConfig,
            selected_images: newSelected
          };
        }
      } else {
        // Original images tab
        const originalFilenames = originalImages.map(image => image.filename);
        
        // Check if all original images are already selected
        if (currentSelected.length >= originalImages.length) {
          // Safely filter selected images to remove all original ones
          return {
            ...prevConfig,
            selected_images: currentSelected.filter(name => !originalFilenames.includes(name))
          };
        } else {
          // Add all original images that aren't already selected
          const currentSelectedSet = new Set(currentSelected);
          const newSelected = [...currentSelected];
          
          for (const filename of originalFilenames) {
            if (!currentSelectedSet.has(filename)) {
              newSelected.push(filename);
            }
          }
          
          return {
            ...prevConfig,
            selected_images: newSelected
          };
        }
      }
    });
  };

  // Function to run the diffusion process
  const runDiffusion = async () => {
    try {
      setIsRunning(true);
      setLogMessages([]);
      seenLogsRef.current = new Set<string>();
      await fetchGeojsonFilesList();
      
      // Safely access selected_images
      const selectedImages = safeConfigAccess.getSelectedImages();
      if (selectedImages.length === 0) {
        toast({
          title: 'No Images Selected',
          description: 'Please select at least one image to run the diffusion on.',
          variant: 'destructive'
        });
        setIsRunning(false);
        return;
      }
      
      // Validate FLUX adapter settings if using FLUX model
      if (config.model_type === 'flux') {
        const missingAdapterSettings = config.controlnets
          .filter(c => c.enabled)
          .some(c => !c.adapter_name || !c.flux_model_path);
        
        if (missingAdapterSettings) {
          // Set default adapter values based on controlnet type
          const fluxAdapterMap: {[key: string]: {adapter_name: string, flux_model_path: string}} = {
            'canny': {
              adapter_name: 'canny',
              flux_model_path: 'black-forest-labs/FLUX.1-Canny-dev'
            },
            'depth': {
              adapter_name: 'depth',
              flux_model_path: 'black-forest-labs/FLUX.1-Depth-dev-lora'
            }
          };
          
          // Update config with default values for any missing settings
          setConfig(prevConfig => {
            const updatedControlnets = prevConfig.controlnets.map(controlnet => {
              if (controlnet.enabled && (!controlnet.adapter_name || !controlnet.flux_model_path) && fluxAdapterMap[controlnet.type]) {
                return {
                  ...controlnet,
                  adapter_name: fluxAdapterMap[controlnet.type].adapter_name,
                  flux_model_path: fluxAdapterMap[controlnet.type].flux_model_path,
                  adapter_weight: controlnet.adapter_weight || 0.85
                };
              }
              return controlnet;
            });
            
            return {
              ...prevConfig,
              controlnets: updatedControlnets
            };
          });
          
          toast({
            title: "FLUX Adapters Updated",
            description: "Missing adapter settings have been automatically configured",
            variant: "default"
          });
        }
      }
      
      try {
        setSelectedTab("logs");
        setLogMessages([]);
        seenLogsRef.current.clear();
        
        // Create optimized config for backend
        const optimizedConfig = {
          ...config,
          selected_images: selectedImages, // Use the safely accessed value
          controlnets: config.controlnets.filter(c => c.enabled).map(controlnet => {
            // For FLUX models, include adapter-specific fields
            if (config.model_type === 'flux') {
              return {
                type: controlnet.type,
                model_path: controlnet.model_path || "black-forest-labs/FLUX.1-schnell", // Set a default model_path for FLUX
                flux_model_path: controlnet.flux_model_path,
                adapter_name: controlnet.adapter_name,
                adapter_weight: controlnet.adapter_weight || 0.85,
                parameters: controlnet.parameters
              };
            }
            // For standard Stable Diffusion models
            return {
              type: controlnet.type,
              model_path: controlnet.model_path,
              parameters: controlnet.parameters
            };
          }),
          augmentation_styles: Object.fromEntries(
            Object.entries(config.augmentation_styles)
              .filter(([_, styleConfig]) => styleConfig.enabled)
          )
        };
        
        console.log("Running diffusion with config:", optimizedConfig);
        
        setIsRunning(true);
        setError(null);
        // Explicitly reset progress to 0 when starting
        setProgress(0);
        setStatus('Initializing...');
        setProcessingStage('Configuration');
        setCurrentStep(0);
        setTotalSteps(0);
        setCurrentImage('');
        setCurrentStyle('');
        setStepProgress(0);
        // Reset multi-image/style tracking variables
        setCurrentStyleIndex(0);
        setTotalStylesCount(0);
        setCurrentImageIndex(0);
        setTotalImagesCount(0);
        setTotalTasksCompleted(0);
        setTotalTasks(0);
        
        // Calculate total tasks based on selected images and enabled styles
        const selectedImagesCount = selectedImages.length;
        const enabledStylesCount = Object.values(config.augmentation_styles)
          .filter(style => style.enabled).length;
        const calculatedTotalTasks = selectedImagesCount * enabledStylesCount;
        setTotalTasks(calculatedTotalTasks);
        setTotalImagesCount(selectedImagesCount);
        setTotalStylesCount(enabledStylesCount);
        
        setLogMessages(['Starting diffusion process...']);
        
        // Reset the seen logs reference
        seenLogsRef.current = new Set<string>(['Starting diffusion process...']);
        
        // Send configuration to backend
        console.log("Sending configuration:", optimizedConfig);
        const response = await axios.post(`${apiBaseUrl}/configure-diffusion/`, optimizedConfig);
        
        // Add message if it's not a duplicate
        const configSentMsg = 'Configuration sent to server.';
        if (!seenLogsRef.current.has(configSentMsg)) {
          seenLogsRef.current.add(configSentMsg);
          setLogMessages(prev => [...prev, configSentMsg]);
        }
        
        // Start the diffusion process
        const runResponse = await axios.post(`${apiBaseUrl}/run-diffusion/`, {
          force: overwrite
        });
        setStatus('Processing');
        setProcessingStage('Initializing models');
        
        // Add message if it's not a duplicate
        const processStartedMsg = 'Diffusion process started.';
        if (!seenLogsRef.current.has(processStartedMsg)) {
          seenLogsRef.current.add(processStartedMsg);
          setLogMessages(prev => [...prev, processStartedMsg]);
        }
        
        // Add model-specific message for FLUX models
        if (config.model_type === 'flux') {
          const fluxModelMsg = 'Using FLUX model with automatic fallbacks if controlnet adapters fail.';
          if (!seenLogsRef.current.has(fluxModelMsg)) {
            seenLogsRef.current.add(fluxModelMsg);
            setLogMessages(prev => [...prev, fluxModelMsg]);
          }
        }
        
        // Poll for status updates more frequently for more responsive UI
        const statusInterval = setInterval(async () => {
          try {
            // Add a timestamp to prevent browser caching the response
            const timestamp = Date.now();
            const statusResponse = await axios.get(
              `${apiBaseUrl}/diffusion-status/?nocache=${timestamp}`,
              { timeout: 5000 } // Add timeout to prevent hanging requests
            );
            
            const statusData = statusResponse.data;
            
            // Update status in state
            setStatus(statusData.status);
            setProgress(statusData.progress || 0);
            
            // Process log messages
            if (statusData.logs && statusData.logs.length > 0) {
              for (const logEntry of statusData.logs) {
                // Extract the message from the log entry (which could be a string or an object)
                const logMessage = typeof logEntry === 'string' 
                  ? logEntry 
                  : (logEntry.message || JSON.stringify(logEntry));
                
                // Process progress from log messages
                const progressMatch = logMessage.match(/\[(\d+(?:\.\d+)?)%\]/);
                if (progressMatch && progressMatch[1]) {
                  const stepProgress = parseFloat(progressMatch[1]);
                  setStepProgress(stepProgress);
                }
                
                // Process current style and image from log messages
                const styleMatch = logMessage.match(/Style: ([^,\s\]]+)/);
                const imageMatch = logMessage.match(/Image: ([^,\s\]]+)/);
                
                if (styleMatch && styleMatch[1]) {
                  setCurrentStyle(styleMatch[1]);
                }
                
                if (imageMatch && imageMatch[1]) {
                  setCurrentImage(imageMatch[1]);
                }
                
                // Use the full logEntry for the log message set to avoid duplicates
                const logEntryId = typeof logEntry === 'string'
                  ? logEntry
                  : `${logEntry.type || 'info'}-${logEntry.timestamp || Date.now()}-${logEntry.message || ''}`;
                
                // Add log message if it's not a duplicate
                if (!seenLogsRef.current.has(logEntryId)) {
                  seenLogsRef.current.add(logEntryId);
                  setLogMessages(prev => [...prev, logMessage]);
                }
              }
            }
            
            // Check for completion
            if (statusData.status === 'Completed') {
              clearInterval(statusInterval);
              setIsRunning(false);
              
              // Reset all progress tracking variables on completion
              setCurrentImageIndex(0);
              setCurrentStyleIndex(0);
              setTotalImagesCount(0);
              setTotalStylesCount(0);
              setTotalTasksCompleted(0);
              setTotalTasks(0);
              
              // Reload augmented images
              await loadAugmentedImages();
            } else if (statusData.status === 'Failed') {
              clearInterval(statusInterval);
              setIsRunning(false);
              setError(statusData.error || 'Diffusion process failed');
              
              // For FLUX errors, add a helpful message
              if (config.model_type === 'flux' && statusData.error?.includes('FLUX')) {
                setError(`FLUX model error: ${statusData.error}. Try running without controlnet adapters.`);
              }
            } else if (statusData.status === 'Stopped') {
              // Handle the stopped state
              clearInterval(statusInterval);
              setIsRunning(false);
              
              // Add a message to logs if not already present
              const stoppedMsg = 'Diffusion process was stopped';
              if (!seenLogsRef.current.has(stoppedMsg)) {
                seenLogsRef.current.add(stoppedMsg);
                setLogMessages(prev => [...prev, stoppedMsg]);
              }
              
              // Reload augmented images in case any were completed before stopping
              await loadAugmentedImages();
            }
          } catch (error) {
            console.error("Error fetching diffusion status:", error);
            // Don't set global error state for polling errors to prevent UI disruption
            // Just log to console
          }
        }, 300); // Poll more frequently (every 300ms) for more responsive updates
        
      } catch (error) {
        console.error('Error running diffusion:', error);
        setError('Failed to run diffusion. Check the console for details.');
        setIsRunning(false);
      }
    } catch (error) {
      // ... error handling ...
    }
  };

  // Function to stop the diffusion process
  const stopDiffusion = async () => {
    try {
      setLogMessages(prev => [...prev, 'Stopping diffusion process...']);
      
      // Call the stop endpoint
      const response = await axios.post(`${apiBaseUrl}/stop-diffusion/`);
      
      // No need to set isRunning to false here - we'll let the status polling detect the stop
      setStatus('Stopping...');
      
      // Add a message to logs
      const stopRequestedMsg = 'Stop request sent to server. Waiting for process to terminate...';
      if (!seenLogsRef.current.has(stopRequestedMsg)) {
        seenLogsRef.current.add(stopRequestedMsg);
        setLogMessages(prev => [...prev, stopRequestedMsg]);
      }
    } catch (error) {
      console.error('Error stopping diffusion:', error);
      setError('Failed to stop diffusion process');
    }
  };

  // Function to load the augmented images
  const loadAugmentedImages = async () => {
    try {
      const response = await axios.get(`${apiBaseUrl}/augmented-images/`);
      
      // Process images to ensure TIFF images have proper preview URLs
      const processedImages = (response.data.images || []).map((image: any) => {
        if (image.filename && (
            image.filename.toLowerCase().endsWith('.tif') || 
            image.filename.toLowerCase().endsWith('.tiff')
        )) {
          // For TIFF files, create a processed object with preview URL
          return {
            ...image,
            // Keep the original URL for download purposes
            original_url: image.image_url,
            // Add preview URL for display that includes the style parameter
            image_url: `${apiBaseUrl}/preview-image/${image.filename}?source=augmented&style=${image.style}`
          };
        }
        return image;
      });
      
      setAugmentedImages(processedImages);
      setLogMessages(prev => [...prev, `Loaded ${processedImages.length || 0} augmented images.`]);
    } catch (error) {
      console.error('Error loading augmented images:', error);
      setError('Failed to load augmented images.');
    }
  };

  // Load augmented images on component mount
  useEffect(() => {
    loadAugmentedImages();
  }, [apiBaseUrl]);

  // Function to add a new style
  const addNewStyle = () => {
    console.log("Adding new style");
    
    const newStyleName = `custom_style_${Date.now()}`;
    
    setConfig(prevConfig => {
      // Create a new style based on the snow style
      const newStyle = {
        ...prevConfig.augmentation_styles.snow,
        prompt: "Custom satellite image style, photo-realistic",
        negative_prompt: "low quality, blurry, distorted",
        enabled: true
      };
      
      // Create updated styles with the new style
      const updatedStyles = {
        ...prevConfig.augmentation_styles,
        [newStyleName]: newStyle
      } as AugmentationStyles; // Cast to ensure type safety
      
      console.log("Updated styles after adding new style:", updatedStyles);
      
      // Return the updated config with proper type
      return {
        ...prevConfig,
        augmentation_styles: updatedStyles
      };
    });
  };

  // Modify the logic for selecting a GeoJSON file to use selectedGeojsonFile
  const handleGeojsonFileSelect = (filename: string) => {
    console.log(`Setting GeoJSON file: ${filename}`);
    
    // Update both state variables for consistency
    setSelectedGeojsonFile(filename);
    setConfig((prevConfig: DiffusionConfig) => ({
      ...prevConfig,
      geojson_filename: filename
    }));
    
    toast({
      title: "GeoJSON File Selected",
      description: `Selected ${filename}`
    });
  };

  // Add these new functions for augmented image management
  const toggleAugmentedImageSelection = (imageId: string) => {
    setSelectedAugmentedImages(prev => 
      prev.includes(imageId) 
        ? prev.filter(id => id !== imageId) 
        : [...prev, imageId]
    );
  };

  const selectAllFilteredImages = () => {
    const filtered = styleFilter === "all" 
      ? augmentedImages 
      : augmentedImages.filter(img => img.style === styleFilter);
    
    const imageIds = filtered.map(img => `${img.style}/${img.filename}`);
    setSelectedAugmentedImages(imageIds);
  };

  const clearSelection = () => {
    setSelectedAugmentedImages([]);
  };

  const deleteSelectedImages = async () => {
    try {
      for (const imageId of selectedAugmentedImages) {
        const [style, filename] = imageId.split('/');
        await axios.delete(`${apiBaseUrl}/delete-augmented-image/${style}/${filename}`);
      }
      setLogMessages(prev => [...prev, `Deleted ${selectedAugmentedImages.length} images.`]);
      setSelectedAugmentedImages([]);
      await loadAugmentedImages();
      // Close the confirmation dialog
      setShowDeleteConfirm({ show: false, style: undefined, filename: undefined });
    } catch (error) {
      console.error('Error deleting images:', error);
      setError('Failed to delete selected images.');
      // Close the dialog even if there's an error
      setShowDeleteConfirm({ show: false, style: undefined, filename: undefined });
    }
  };

  // Add this new function to handle sequential downloads
  const downloadImagesSequentially = async (imageIds: string[], withMetadata: boolean = false) => {
    if (imageIds.length === 0) {
      return;
    }

    setIsDownloading(true);
    setLogMessages(prev => [...prev, `Starting download of ${imageIds.length} images...`]);
    
    // Display progress in the UI
    setDownloadFileName(`Downloading 1 of ${imageIds.length}`);
    
    // Keep track of success and failure counts
    let successCount = 0;
    let failureCount = 0;
    
    for (let i = 0; i < imageIds.length; i++) {
      try {
        // Update progress in UI
        setDownloadFileName(`Downloading ${i + 1} of ${imageIds.length}`);
        setDownloadProgress(Math.round((i / imageIds.length) * 100));
        
        const [style, filename] = imageIds[i].split('/');
        
        // Wait a short time between downloads to prevent browser throttling
        if (i > 0) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
        // Download the image
        await downloadImage(style, filename, withMetadata, false); // Pass false for updateUI to prevent UI conflicts
        successCount++;
      } catch (error) {
        console.error(`Error downloading image ${imageIds[i]}:`, error);
        failureCount++;
      }
    }
    
    // Show final status
    setDownloadProgress(100);
    setDownloadFileName(`Completed: ${successCount} succeeded, ${failureCount} failed`);
    setLogMessages(prev => [...prev, `Completed downloading ${successCount} images, ${failureCount} failed.`]);
    
    // Reset UI after a delay
    setTimeout(() => {
      setIsDownloading(false);
      setDownloadProgress(0);
      setDownloadFileName("");
    }, 3000);
  };

  // Modify the downloadImage function to accept an updateUI parameter
  const downloadImage = async (style: string, filename: string, withMetadata: boolean = false, updateUI: boolean = true) => {
    if (isDownloading) return;
    
    try {
      if (updateUI) {
        setIsDownloading(true);
        setDownloadingImage({ style, filename });
      }
      
      // Check if we need to show standard download UI feedback
      if (updateUI) {
        setLogMessages(prev => [
          ...prev, 
          `Downloading ${withMetadata ? 'with metadata: ' : ''}${style}/${filename}...`
        ]);
      }
      
      // Find the image in our state to get the URL
      const imageToDownload = augmentedImages.find(img => 
        img.style === style && img.filename === filename
      );
      
      // If we have the original URL (for TIFF files), use it directly instead of the endpoint
      if (imageToDownload && imageToDownload.original_url && withMetadata === false) {
        // For direct file downloads without metadata, use original URL
        const link = document.createElement('a');
        link.href = imageToDownload.original_url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        if (updateUI) {
          setLogMessages(prev => [...prev, `Downloaded ${style}/${filename}`]);
        }
      } else {
        // Use the API endpoint for download (with metadata or if original URL not available)
        const endpointUrl = `${apiBaseUrl}/download-augmented-image/${style}/${filename}${withMetadata ? '?include_metadata=true' : ''}`;
        const response = await axios.get(endpointUrl, { responseType: 'blob' });
        
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', withMetadata ? `${filename}_with_metadata.zip` : filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        
        if (updateUI) {
          setLogMessages(prev => [...prev, `Downloaded ${style}/${filename}`]);
        }
      }
      
      return true;
    } catch (error) {
      console.error('Error downloading augmented image:', error);
      
      if (updateUI) {
        setLogMessages(prev => [...prev, `Error downloading ${style}/${filename}: ${error}`]);
        setError(`Failed to download image: ${style}/${filename}`);
      }
      
      return false;
    } finally {
      if (updateUI) {
        setIsDownloading(false);
        setDownloadingImage(null);
      }
    }
  };

  // Update the downloadSelectedImages function to use our new sequential download mechanism if needed
  const downloadSelectedImages = async () => {
    if (selectedAugmentedImages.length === 0) {
      setError('No images selected for download.');
      return;
    }
    
    // If only one image is selected, download it directly
    if (selectedAugmentedImages.length === 1) {
      const [style, filename] = selectedAugmentedImages[0].split('/');
      await downloadImage(style, filename);
      return;
    }
    
    // For multiple images, offer ZIP download
    try {
      setIsDownloading(true);
      setDownloadFileName("selected_images.zip");
      setDownloadProgress(0);
      
      // Create form data with selected images
      const formData = new FormData();
      
      // Add each selected image to the formData
      selectedAugmentedImages.forEach((imageId) => {
        formData.append('image_ids', imageId);
      });
      
      // Use axios to download with progress tracking
      const response = await axios.post(
        `${apiBaseUrl}/download-selected-augmented-images/`, 
        formData,
        {
          responseType: 'blob',
          onDownloadProgress: (progressEvent) => {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
            setDownloadProgress(percentCompleted);
          }
        }
      );
      
      // Create a download link for the ZIP file
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'selected_augmented_images.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setLogMessages(prev => [...prev, `Downloaded ${selectedAugmentedImages.length} images as ZIP file.`]);
      setIsDownloading(false);
      setDownloadProgress(100);
      setTimeout(() => setDownloadProgress(0), 1000); // Reset after 1 second
    } catch (error) {
      console.error('Error downloading selected images:', error);
      setError(`Failed to download selected images: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setIsDownloading(false);
      setDownloadProgress(0);
      
      // Fallback to individual downloads if ZIP fails
      const shouldFallback = confirm('ZIP download failed. Would you like to download images individually instead?');
      if (shouldFallback) {
        await downloadImagesSequentially(selectedAugmentedImages);
      }
    }
  };

  // Function to download all augmented images
  const downloadAllAugmentedImages = async () => {
    try {
      setIsDownloading(true);
      setDownloadFileName("all_augmented_images.zip");
      setDownloadProgress(0);
      
      const response = await axios.get(
        `${apiBaseUrl}/download-augmented-images/`, 
        {
          responseType: 'blob',
          onDownloadProgress: (progressEvent) => {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
            setDownloadProgress(percentCompleted);
          }
        }
      );
      
      // Create a download link for the ZIP file
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'all_augmented_images.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setLogMessages(prev => [...prev, "Downloaded all augmented images as ZIP file."]);
      setIsDownloading(false);
      setDownloadProgress(100);
      setTimeout(() => setDownloadProgress(0), 1000); // Reset after 1 second
    } catch (error) {
      console.error('Error downloading all augmented images:', error);
      setError(`Failed to download all augmented images: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setIsDownloading(false);
      setDownloadProgress(0);
    }
  };

  // Function to download images by style
  const downloadImagesByStyle = async (styleName: string) => {
    try {
      setIsDownloading(true);
      setDownloadFileName(`${styleName}_images.zip`);
      setDownloadProgress(0);
      
      const response = await axios.get(
        `${apiBaseUrl}/download-augmented-images-by-style/${styleName}`, 
        {
          responseType: 'blob',
          onDownloadProgress: (progressEvent) => {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
            setDownloadProgress(percentCompleted);
          }
        }
      );
      
      // Create a download link for the ZIP file
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${styleName}_augmented_images.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setLogMessages(prev => [...prev, `Downloaded all ${styleName} style images as ZIP file.`]);
      setIsDownloading(false);
      setDownloadProgress(100);
      setTimeout(() => setDownloadProgress(0), 1000); // Reset after 1 second
    } catch (error) {
      console.error(`Error downloading ${styleName} style images:`, error);
      setError(`Failed to download ${styleName} style images: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setIsDownloading(false);
      setDownloadProgress(0);
    }
  };

  const deleteImage = async (style: string, filename: string) => {
    try {
      await axios.delete(`${apiBaseUrl}/delete-augmented-image/${style}/${filename}`);
      setLogMessages(prev => [...prev, `Deleted ${filename} from style ${style}.`]);
      await loadAugmentedImages();
      // Make sure to reset the confirmation dialog state after deletion
      setShowDeleteConfirm({ show: false, style: undefined, filename: undefined });
    } catch (error) {
      console.error('Error deleting image:', error);
      setError(`Failed to delete image ${filename}.`);
      // Make sure to close the dialog even if there's an error
      setShowDeleteConfirm({ show: false, style: undefined, filename: undefined });
    }
  };

  const toggleStyleExpansion = (style: string) => {
    setExpandedStyles(prev => {
      const newSet = new Set(prev);
      if (newSet.has(style)) {
        newSet.delete(style);
      } else {
        newSet.add(style);
      }
      return newSet;
    });
  };

  const expandAllStyles = () => {
    const allStyles = new Set(augmentedImages.map(img => img.style));
    setExpandedStyles(allStyles);
  };

  const collapseAllStyles = () => {
    setExpandedStyles(new Set());
  };

  // Function to get filtered and sorted augmented images
  const getFilteredAugmentedImages = () => {
    // First apply style filter
    let filtered = styleFilter === "all" 
      ? augmentedImages 
      : augmentedImages.filter(img => img.style === styleFilter);
    
    // Then apply sorting
    return filtered.sort((a, b) => {
      if (sortOrder === "newest") {
        return b.file_modified_time - a.file_modified_time;
      } else if (sortOrder === "oldest") {
        return a.file_modified_time - b.file_modified_time;
      } else if (sortOrder === "name") {
        return a.filename.localeCompare(b.filename);
      } else if (sortOrder === "style") {
        return a.style.localeCompare(b.style) || a.filename.localeCompare(b.filename);
      }
      return 0;
    });
  };

  // Function to group images by style
  const getGroupedImages = () => {
    const grouped: Record<string, typeof augmentedImages> = {};
    
    getFilteredAugmentedImages().forEach(img => {
      if (!grouped[img.style]) {
        grouped[img.style] = [];
      }
      grouped[img.style].push(img);
    });
    
    return grouped;
  };

  // Add utility function to handle TIFF images
  const getImageSrc = useCallback((image: any, source: 'original' | 'preprocessed' | 'augmented' = 'original') => {
    if (!image || !image.filename) return '';
    
    const isTiff = image.filename.toLowerCase().endsWith('.tif') || image.filename.toLowerCase().endsWith('.tiff');
    
    if (isTiff) {
      // For TIFF images, use the preview endpoint with appropriate parameters
      if (source === 'augmented') {
        // For augmented TIFF images, include the style parameter
        return `${apiBaseUrl}/preview-image/${image.filename}?source=${source}&style=${image.style}`;
      } else {
        // For original or preprocessed TIFF images
        return `${apiBaseUrl}/preview-image/${image.filename}?source=${source}`;
      }
    }
    
    // For non-TIFF images, use the original URL
    return image.image_url;
  }, [apiBaseUrl]);

  // Initialize geojson_filename from localStorage or props
  useEffect(() => {
    // Only run once on component mount
    if (!initialLoadCompleteRef.current) {
      console.log("Initializing GeoJSON file selection");
      
      // First priority: Check selectedGeojsonFile from localStorage
      if (selectedGeojsonFile) {
        console.log(`Using saved GeoJSON file from localStorage: ${selectedGeojsonFile}`);
        // Update both state variables to ensure consistency
        setConfig(prevConfig => ({
          ...prevConfig,
          geojson_filename: selectedGeojsonFile
        }));
      } 
      // Second priority: Check config.geojson_filename from localStorage
      else if (config.geojson_filename) {
        console.log(`Using GeoJSON from config: ${config.geojson_filename}`);
        setSelectedGeojsonFile(config.geojson_filename);
      }
      // Third priority: Use prop passed to component
      else if (selectedGeojsonFilename) {
        console.log(`Using GeoJSON from props: ${selectedGeojsonFilename}`);
        setSelectedGeojsonFile(selectedGeojsonFilename);
        setConfig(prevConfig => ({
          ...prevConfig,
          geojson_filename: selectedGeojsonFilename
        }));
      }
      
      initialLoadCompleteRef.current = true;
    }
  }, [selectedGeojsonFile, config.geojson_filename, selectedGeojsonFilename, setConfig, setSelectedGeojsonFile]);

  // Keep selectedGeojsonFile and config.geojson_filename in sync
  useEffect(() => {
    // Don't run during initial render
    if (!initialLoadCompleteRef.current) return;
    
    if (selectedGeojsonFile !== config.geojson_filename) {
      console.log(`Syncing GeoJSON filename: selectedGeojsonFile=${selectedGeojsonFile}, config.geojson_filename=${config.geojson_filename}`);
      
      // If selectedGeojsonFile was updated, update config.geojson_filename
      if (selectedGeojsonFile !== null) {
        setConfig(prevConfig => ({
          ...prevConfig,
          geojson_filename: selectedGeojsonFile
        }));
      }
      // If config.geojson_filename was updated, update selectedGeojsonFile
      else if (config.geojson_filename !== null) {
        setSelectedGeojsonFile(config.geojson_filename);
      }
    }
  }, [selectedGeojsonFile, config.geojson_filename, setConfig, setSelectedGeojsonFile]);

  return (
    <div className="w-full p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Model-based Image Augmentation</h2>
        
        <div className="flex items-center space-x-4">
          {isRunning && (
            <div className="min-w-80 flex flex-col">
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm font-medium">{status}</span>
                <span className="text-sm font-medium">{progress}%</span>
              </div>
              
              {/* Main progress bar with gradient effect */}
              <div className="relative w-full h-4 bg-secondary rounded-full overflow-hidden">
                <div 
                  className="h-full bg-white transition-all"
                  style={{ width: `${progress}%` }}
                />
                
                {/* Step markers */}
                {totalSteps > 0 && Array.from({ length: totalSteps }).map((_, i) => (
                  <div 
                    key={i}
                    className={`absolute w-1 h-4 top-0 ${i < currentStep ? 'bg-white/20' : 'bg-white/10'}`}
                    style={{ left: `${(i / totalSteps) * 100}%` }}
                  />
                ))}
                
                {/* Pulse animation at current position */}
                {isRunning && (
                  <div 
                    className="absolute h-full w-2 bg-white/20 animate-pulse"
                    style={{ left: `${progress}%`, transform: 'translateX(-50%)' }}
                  />
                )}
              </div>
              
              {/* Detail information */}
              <div className="grid grid-cols-2 gap-1 mt-1 text-xs text-muted-foreground">
                <div className="flex items-center">
                  <span className="font-medium mr-1">Stage:</span> 
                  {processingStage}
                </div>
                
                <div className="flex items-center justify-end">
                  {totalTasks > 0 && (
                    <span>
                      Task: {currentImageIndex > 0 && currentStyleIndex > 0 ? 
                        (((currentImageIndex-1) * totalStylesCount) + currentStyleIndex) : 
                        (totalTasksCompleted + 1)}/{totalTasks}
                      {" "}({Math.round(100/totalTasks)}% each)
                    </span>
                  )}
                </div>
                
                {currentImage && (
                  <div className="flex items-center truncate">
                    <span className="font-medium mr-1">Image:</span>
                    <span className="truncate">{currentImageIndex > 0 ? `${currentImageIndex}/${totalImagesCount} - ` : ''}{currentImage}</span>
                  </div>
                )}
                
                {currentStyle && (
                  <div className="flex items-center justify-end truncate">
                    <span className="font-medium mr-1">Style:</span>
                    <span className="truncate">{currentStyleIndex > 0 ? `${currentStyleIndex}/${totalStylesCount} - ` : ''}{currentStyle}</span>
                    {stepProgress > 0 && (
                      <span className="ml-1">({stepProgress.toFixed(1)}%)</span>
                    )}
                  </div>
                )}
                
                {/* Add an overall progress row for clarity */}
                <div className="col-span-2 flex justify-between items-center text-sm font-medium">
                  <span>Overall progress:</span>
                  <span>{progress}%</span>
                </div>
              </div>
            </div>
          )}
          
          {isRunning ? (
            <Button 
              variant="destructive" 
              onClick={stopDiffusion}
              className="flex items-center gap-2"
            >
              <StopCircle className="h-4 w-4" />
              Stop
            </Button>
          ) : (
            <Button 
              onClick={runDiffusion} 
            >
              Run Diffusion
            </Button>
          )}
        </div>
      </div>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          <span>{error}</span>
        </div>
      )}
      
      {/* Warning when running without a GeoJSON file */}
      {safeConfigAccess.getGeojsonFilename() === null && (
        <div className="mb-4 bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded">
          <div className="flex">
            <InfoIcon className="h-5 w-5 mr-2" />
            <p>Running without a GeoJSON file. Generated images will not have geographic metadata.</p>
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
                    GeoJSON File (Optional):
                  </Label>
                  <Select 
                    value={safeConfigAccess.getGeojsonFilename() || "none"}
                    onValueChange={(value) => handleConfigChange('geojson_filename', value === "none" ? null : value)}
                  >
                    <SelectTrigger id="geojson-file" className="w-full">
                      <SelectValue placeholder="Select GeoJSON file (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None (No geographic metadata)</SelectItem>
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
                    {geojsonFilesList.length === 0 && " No GeoJSON files found. You can proceed without one or upload one first."}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    A GeoJSON file provides geographic metadata for images. Select "None" if you don't need to preserve geographic information.
                  </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* First column */}
                  <div className="space-y-4">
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
                      <Label htmlFor="model-type">Model Type:</Label>
                      <Select
                        value={config.model_type}
                        onValueChange={(value) => handleConfigChange('model_type', value)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select a model type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="stable-diffusion">Stable Diffusion</SelectItem>
                          <SelectItem value="flux">FLUX</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-sm text-muted-foreground">Select the diffusion model type</p>
                    </div>
                    
                    {config.model_type === 'flux' && (
                      <div className="rounded-md bg-amber-50 p-3 my-2 border border-amber-200">
                        <p className="text-sm text-amber-800 mb-1"><span className="font-semibold">Note:</span> Using FLUX.1-Canny-dev model.</p>
                        <p className="text-xs text-amber-700">This model includes built-in Canny edge detection support.</p>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="base-model">Base Model:</Label>
                      <Select 
                        value={config.base_model_id} 
                        onValueChange={(value) => handleConfigChange('base_model_id', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select model" />
                        </SelectTrigger>
                        <SelectContent>
                          {config.model_type === 'stable-diffusion' ? (
                            <>
                              <SelectItem value="stable-diffusion-v1-5/stable-diffusion-v1-5">Stable Diffusion 1.5</SelectItem>
                            </>
                          ) : (
                            <>
                              <SelectItem value="black-forest-labs/FLUX.1-Canny-dev">FLUX.1 Canny</SelectItem>
                            </>
                          )}
                        </SelectContent>
                      </Select>
                      <p className="text-sm text-muted-foreground">Select the diffusion model to use</p>
                    </div>

                    {config.model_type === 'flux' && (
                      <div className="space-y-2">
                        <Label>Max Sequence Length: {config.max_sequence_length}</Label>
                        <Slider
                          min={64}
                          max={512}
                          step={16}
                          value={[config.max_sequence_length || 256]}
                          onValueChange={([value]) => handleConfigChange('max_sequence_length', value)}
                        />
                        <p className="text-sm text-muted-foreground">Maximum sequence length for FLUX models (higher values use more memory)</p>
                      </div>
                    )}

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
                        max={50.0} 
                        step={0.5} 
                        value={[config.guidance_scale]}
                        onValueChange={([value]) => handleConfigChange('guidance_scale', value)} 
                      />
                      <p className="text-sm text-muted-foreground">How closely the image follows the prompt</p>
                    </div>
                  </div>
                  
                  {/* Second column */}
                  <div className="space-y-4">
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
                      <Label>Target Size:</Label>
                      <div className="flex space-x-4">
                        <div className="flex-1">
                          <Label className="text-xs">Width:</Label>
                          <Input 
                            type="number" 
                            value={config.target_size[0]}
                            onChange={(e) => {
                              const newSize = [...config.target_size];
                              newSize[0] = parseInt(e.target.value);
                              handleConfigChange('target_size', newSize);
                            }}
                          />
                        </div>
                        <div className="flex-1">
                          <Label className="text-xs">Height:</Label>
                          <Input 
                            type="number" 
                            value={config.target_size[1]}
                            onChange={(e) => {
                              const newSize = [...config.target_size];
                              newSize[1] = parseInt(e.target.value);
                              handleConfigChange('target_size', newSize);
                            }}
                          />
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">Size of generated images</p>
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

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="multi-gpu">Multi-GPU Processing:</Label>
                        <Switch 
                          id="multi-gpu"
                          checked={config.multi_gpu}
                          onCheckedChange={(value) => handleConfigChange('multi_gpu', value)}
                        />
                      </div>
                      <p className="text-sm text-muted-foreground">Enable processing with multiple GPUs if available</p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="save-control-images">Save Control Images:</Label>
                        <Switch 
                          id="save-control-images"
                          checked={config.save_control_images}
                          onCheckedChange={(value) => handleConfigChange('save_control_images', value)}
                        />
                      </div>
                      <p className="text-sm text-muted-foreground">Save control images for debugging</p>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="overwrite">Overwrite:</Label>
                      <div className="flex items-center h-10">
                        <Switch 
                          id="overwrite" 
                          checked={overwrite}
                          onCheckedChange={(checked) => setOverwrite(checked)}
                        />
                        <Label htmlFor="overwrite" className="ml-2">
                          {overwrite ? 'Yes' : 'No'}
                        </Label>
                      </div>
                      <p className="text-sm text-muted-foreground">Overwrite existing images</p>
                    </div>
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
                <CardTitle>ControlNet Configuration</CardTitle>
                <CardDescription>Configure the ControlNet models used for augmentation.</CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {config.controlnets.map((controlnet, index) => (
                    <AccordionItem key={index} value={`controlnet-${index}`} className="border-b">
                      <div className="flex items-center justify-between">
                        <AccordionTrigger className="flex-1">
                          <div className="flex items-center">
                            {controlnet.type === 'canny' && <Layers className="h-5 w-5 mr-2" />}
                            {controlnet.type === 'depth' && <Mountain className="h-5 w-5 mr-2" />}
                            <span className="capitalize">{controlnet.type}</span>
                          </div>
                        </AccordionTrigger>
                        <div className="flex items-center px-4 space-x-2">
                          <Switch 
                            checked={controlnet.enabled}
                            onCheckedChange={(value) => updateControlnetConfig(index, 'enabled', value)}
                            id={`enable-controlnet-${index}`}
                          />
                        </div>
                      </div>
                      <AccordionContent className="pt-2">
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label>Model Type</Label>
                            <Select
                              value={controlnet.type}
                              onValueChange={(value) => updateControlnetConfig(index, 'type', value)}
                              disabled={config.model_type === 'flux'} // Disable type changing for FLUX models
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="canny">Canny Edge</SelectItem>
                                <SelectItem value="depth">Depth</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          {config.model_type === 'stable-diffusion' ? (
                            <div className="space-y-2">
                              <Label>Model Path</Label>
                              <Input 
                                value={controlnet.model_path}
                                onChange={(e) => updateControlnetConfig(index, 'model_path', e.target.value)}
                              />
                              <p className="text-xs text-muted-foreground">Path to the ControlNet model (HuggingFace model ID)</p>
                            </div>
                          ) : (
                            <>
                              <div className="space-y-2">
                                <Label>FLUX Model Path</Label>
                                <Input 
                                  value={controlnet.flux_model_path}
                                  onChange={(e) => updateControlnetConfig(index, 'flux_model_path', e.target.value)}
                                  disabled={controlnet.type !== 'canny'} // Only allow editing for canny type
                                />
                                <p className="text-xs text-muted-foreground">Path to the FLUX Canny model (HuggingFace model ID)</p>
                              </div>
                            </>
                          )}

                          {controlnet.type === 'canny' && (
                            <div className="space-y-4 border-t pt-4 mt-4">
                              <h4 className="font-medium">Canny Edge Detection Parameters</h4>
                              
                              <div className="space-y-2">
                                <Label>Low Threshold: {controlnet.parameters?.low_threshold || 50}</Label>
                                <Slider 
                                  min={0} 
                                  max={255} 
                                  step={1} 
                                  value={[controlnet.parameters?.low_threshold || 50]}
                                  onValueChange={([value]) => updateControlnetParameter(index, 'low_threshold', value)} 
                                />
                                <p className="text-xs text-muted-foreground">Lower threshold for the hysteresis procedure in Canny edge detection</p>
                              </div>
                              
                              <div className="space-y-2">
                                <Label>High Threshold: {controlnet.parameters?.high_threshold || 200}</Label>
                                <Slider 
                                  min={0} 
                                  max={255} 
                                  step={1} 
                                  value={[controlnet.parameters?.high_threshold || 200]}
                                  onValueChange={([value]) => updateControlnetParameter(index, 'high_threshold', value)} 
                                />
                                <p className="text-xs text-muted-foreground">Higher threshold for the hysteresis procedure in Canny edge detection</p>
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
                    {((imageTypeTab === 'preprocessed' && safeConfigAccess.getSelectedImages().length >= availableImages.length && availableImages.length > 0) ||
                      (imageTypeTab === 'original' && safeConfigAccess.getSelectedImages().length >= originalImages.length && originalImages.length > 0))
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
                            safeConfigAccess.getSelectedImages().includes(image.filename)
                              ? "ring-2 ring-primary border-primary"
                              : "hover:border-muted-foreground/50"
                          }`}
                          onClick={() => toggleImageSelection(image.filename)}
                        >
                          <div className="aspect-square relative">
                            <img
                              src={getImageSrc(image, 'preprocessed')}
                              alt={image.filename}
                              className="object-cover w-full h-full"
                            />
                            {safeConfigAccess.getSelectedImages().includes(image.filename) && (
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
                            safeConfigAccess.getSelectedImages().includes(image.filename)
                              ? "ring-2 ring-primary border-primary"
                              : "hover:border-muted-foreground/50"
                          }`}
                          onClick={() => toggleImageSelection(image.filename)}
                        >
                          <div className="aspect-square relative">
                            <img
                              src={getImageSrc(image, 'original')}
                              alt={image.filename}
                              className="object-cover w-full h-full"
                            />
                            {safeConfigAccess.getSelectedImages().includes(image.filename) && (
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

                {safeConfigAccess.getSelectedImages().length > 0 && (
                  <div className="mt-4 p-3 bg-muted rounded-lg">
                    <p className="text-sm font-medium">
                      {safeConfigAccess.getSelectedImages().length} image{safeConfigAccess.getSelectedImages().length !== 1 && 's'} selected
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="results" className="mt-0 h-full">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex justify-between items-center">
                  <span>Augmented Images</span>
                  
                  {/* Add controls for filtered view and management */}
                  <div className="flex space-x-2">
                    <Select value={styleFilter} onValueChange={setStyleFilter}>
                      <SelectTrigger className="w-[120px]">
                        <SelectValue placeholder="Filter by style" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Styles</SelectItem>
                        {Array.from(new Set(augmentedImages.map(img => img.style))).map(style => (
                          <SelectItem key={style} value={style}>{style}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <Select value={sortOrder} onValueChange={setSortOrder}>
                      <SelectTrigger className="w-[120px]">
                        <SelectValue placeholder="Sort by" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="newest">Newest First</SelectItem>
                        <SelectItem value="oldest">Oldest First</SelectItem>
                        <SelectItem value="name">Name</SelectItem>
                        <SelectItem value="style">Style</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setGroupByStyle(!groupByStyle)}
                    >
                      {groupByStyle ? <GridIcon className="h-4 w-4 mr-1" /> : <ListIcon className="h-4 w-4 mr-1" />}
                      {groupByStyle ? "Grid View" : "Group View"}
                    </Button>
                  </div>
                </CardTitle>
                <CardDescription>Results from the diffusion process</CardDescription>
                
                {/* Batch operations for selected images */}
                {selectedAugmentedImages.length > 0 && (
                  <div className="mt-2 p-2 bg-muted rounded-lg flex items-center justify-between">
                    <div className="text-sm">
                      {selectedAugmentedImages.length} image{selectedAugmentedImages.length !== 1 && 's'} selected
                    </div>
                    <div className="flex space-x-2">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            disabled={isDownloading}
                          >
                            <DownloadIcon className="h-4 w-4 mr-1" />
                            {isDownloading ? 'Downloading...' : 'Download'}
                            {isDownloading && downloadProgress > 0 && ` (${downloadProgress}%)`}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuLabel>Download Options</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={downloadSelectedImages}>
                            <DownloadIcon className="h-4 w-4 mr-2" />
                            {selectedAugmentedImages.length > 1 ? 'Download as ZIP' : 'Download Image'}
                          </DropdownMenuItem>
                          {selectedAugmentedImages.length === 1 && (
                            <DropdownMenuItem onClick={() => {
                              const [style, filename] = selectedAugmentedImages[0].split('/');
                              downloadImage(style, filename, true);
                            }}>
                              <FileIcon className="h-4 w-4 mr-2" />
                              Download with Metadata
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => downloadImagesSequentially(selectedAugmentedImages)}>
                            <DownloadIcon className="h-4 w-4 mr-2" />
                            Download Individually
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        onClick={() => setShowDeleteConfirm({ show: true })}
                        disabled={isDownloading}
                      >
                        <TrashIcon className="h-4 w-4 mr-1" />
                        Delete
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={clearSelection}
                        disabled={isDownloading}
                      >
                        <XIcon className="h-4 w-4 mr-1" />
                        Clear
                      </Button>
                    </div>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                {augmentedImages.length > 0 ? (
                  groupByStyle ? (
                    // Grouped by style view
                    <div className="space-y-6">
                      <div className="flex justify-end space-x-2 mb-4">
                        <Button variant="outline" size="sm" onClick={expandAllStyles}>
                          <ChevronDownIcon className="h-4 w-4 mr-1" />
                          Expand All
                        </Button>
                        <Button variant="outline" size="sm" onClick={collapseAllStyles}>
                          <ChevronUpIcon className="h-4 w-4 mr-1" />
                          Collapse All
                        </Button>
                        <Button variant="outline" size="sm" onClick={selectAllFilteredImages}>
                          <CheckSquareIcon className="h-4 w-4 mr-1" />
                          Select All
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={downloadAllAugmentedImages}
                          disabled={isDownloading || augmentedImages.length === 0}
                        >
                          <DownloadIcon className="h-4 w-4 mr-1" />
                          Download All
                        </Button>
                      </div>
                      
                      {Object.entries(getGroupedImages()).map(([style, images]) => (
                        <div key={style} className="border rounded-lg overflow-hidden">
                          <div 
                            className="p-3 bg-muted flex justify-between items-center cursor-pointer"
                            onClick={() => toggleStyleExpansion(style)}
                          >
                            <h3 className="font-medium capitalize flex items-center">
                              {expandedStyles.has(style) ? 
                                <ChevronDownIcon className="h-4 w-4 mr-1" /> : 
                                <ChevronRightIcon className="h-4 w-4 mr-1" />
                              }
                              {style} <span className="ml-2 text-muted-foreground">({images.length})</span>
                            </h3>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => downloadImagesByStyle(style)}
                              disabled={isDownloading}
                            >
                              <DownloadIcon className="h-4 w-4 mr-1" />
                              Download All
                            </Button>
                          </div>
                          
                          {expandedStyles.has(style) && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4">
                              {images.map((image) => (
                                <Card key={`${image.style}/${image.filename}`} className="overflow-hidden">
                                  <div className="aspect-square relative group">
                                    <div className="absolute top-2 left-2 z-10">
                                      <Checkbox 
                                        checked={selectedAugmentedImages.includes(`${image.style}/${image.filename}`)}
                                        onCheckedChange={() => toggleAugmentedImageSelection(`${image.style}/${image.filename}`)}
                                      />
                                    </div>
                                    <img 
                                      src={getImageSrc(image, 'augmented')} 
                                      alt={`${image.style} - ${image.filename}`}
                                      className="object-cover w-full h-full cursor-pointer"
                                      onClick={() => setFullScreenImage(getImageSrc(image, "augmented"))}
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                      <Button 
                                        variant="outline" 
                                        size="icon"
                                        className="rounded-full bg-white/20 hover:bg-white/40"
                                        onClick={() => setFullScreenImage(getImageSrc(image, "augmented"))}
                                      >
                                        <MaximizeIcon className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </div>
                                  <CardFooter className="p-2 flex justify-between">
                                    <div className="truncate max-w-[120px]">
                                      <TooltipProvider>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <span className="text-xs">{image.filename}</span>
                                          </TooltipTrigger>
                                          <TooltipContent>
                                            <p>{image.filename}</p>
                                          </TooltipContent>
                                        </Tooltip>
                                      </TooltipProvider>
                                    </div>
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon">
                                          <MoreVerticalIcon className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end">
                                        <DropdownMenuLabel>Image Options</DropdownMenuLabel>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={() => setFullScreenImage(getImageSrc(image, 'augmented'))}>
                                          <MaximizeIcon className="h-4 w-4 mr-2" />
                                          View Full Screen
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => downloadImage(image.style, image.filename)}>
                                          <DownloadIcon className="h-4 w-4 mr-2" />
                                          Download
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => downloadImage(image.style, image.filename, true)}>
                                          <FileIcon className="h-4 w-4 mr-2" />
                                          Download with Metadata
                                        </DropdownMenuItem>
                                        <DropdownMenuItem 
                                          onClick={() => setShowDeleteConfirm({ 
                                            show: true, 
                                            style: image.style, 
                                            filename: image.filename 
                                          })}
                                          className="text-destructive"
                                        >
                                          <TrashIcon className="h-4 w-4 mr-2" />
                                          Delete
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </CardFooter>
                                </Card>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    // Grid view
                    <div className="space-y-4">
                      <div className="flex justify-end space-x-2 mb-4">
                        <Button variant="outline" size="sm" onClick={selectAllFilteredImages}>
                          <CheckSquareIcon className="h-4 w-4 mr-1" />
                          Select All
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={downloadAllAugmentedImages}
                          disabled={isDownloading || augmentedImages.length === 0}
                        >
                          <DownloadIcon className="h-4 w-4 mr-1" />
                          Download All
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {getFilteredAugmentedImages().map((image) => (
                          <Card key={`${image.style}/${image.filename}`} className="overflow-hidden">
                            <div className="aspect-square relative group">
                              <div className="absolute top-2 left-2 z-10">
                                <Checkbox 
                                  checked={selectedAugmentedImages.includes(`${image.style}/${image.filename}`)}
                                  onCheckedChange={() => toggleAugmentedImageSelection(`${image.style}/${image.filename}`)}
                                />
                              </div>
                              <img 
                                src={getImageSrc(image, "augmented")} 
                                alt={`${image.style} - ${image.filename}`}
                                className="object-cover w-full h-full cursor-pointer"
                                onClick={() => setFullScreenImage(getImageSrc(image, "augmented"))}
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <Button 
                                  variant="outline" 
                                  size="icon"
                                  className="rounded-full bg-white/20 hover:bg-white/40"
                                  onClick={() => setFullScreenImage(getImageSrc(image, "augmented"))}
                                >
                                  <MaximizeIcon className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                            <CardFooter className="p-2 flex flex-col space-y-1">
                              <div className="w-full flex justify-between items-center">
                                <span className="capitalize font-medium">{image.style}</span>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon">
                                      <MoreVerticalIcon className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Image Options</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => setFullScreenImage(getImageSrc(image, "augmented"))}>
                                      <MaximizeIcon className="h-4 w-4 mr-2" />
                                      View Full Screen
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => downloadImage(image.style, image.filename)}>
                                      <DownloadIcon className="h-4 w-4 mr-2" />
                                      Download
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => downloadImage(image.style, image.filename, true)}>
                                      <FileIcon className="h-4 w-4 mr-2" />
                                      Download with Metadata
                                    </DropdownMenuItem>
                                    <DropdownMenuItem 
                                      onClick={() => setShowDeleteConfirm({ 
                                        show: true, 
                                        style: image.style, 
                                        filename: image.filename 
                                      })}
                                      className="text-destructive"
                                    >
                                      <TrashIcon className="h-4 w-4 mr-2" />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                              <div className="truncate w-full text-xs text-muted-foreground">
                                {image.filename}
                              </div>
                            </CardFooter>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )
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
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Process Logs</CardTitle>
                    <CardDescription>View the logs from the diffusion process</CardDescription>
                  </div>
                  {/* Clear logs button */}
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => {
                      setLogMessages([]);
                      // Don't clear seenLogsRef during an active process
                      if (!isRunning) {
                        // Reset global state for logs in the component
                        seenLogsRef.current = new Set<string>();
                      }
                    }}
                    disabled={logMessages.length === 0}
                  >
                    Clear Logs
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div 
                  id="log-container"
                  className="bg-muted p-4 rounded-lg h-[400px] overflow-y-auto font-mono text-sm"
                >
                  {logMessages.length > 0 ? logMessages.map((message, index) => {
                    // Detect if this is a progress message - expanding the detection patterns
                    const isProgress = message.includes('progress:') || 
                                      message.includes('Progress:') || 
                                      message.includes('Diffusion in progress') ||
                                      (message.includes('%') && message.match(/\d+%/));
                    const isError = message.startsWith('Error:');
                    const isSuccess = message.includes('Successfully');
                    
                    // Extract percentage from progress messages for styling
                    let progressPercent = null;
                    if (isProgress) {
                      const match = message.match(/(\d+)%/);
                      if (match) progressPercent = parseInt(match[1]);
                    }
                    
                    return (
                      <div 
                        key={index} 
                        className={`pb-1 ${isError ? 'text-red-500' : ''} ${isSuccess ? 'text-green-500' : ''}`}
                      >
                        <span className="text-muted-foreground">[{new Date(Date.now() - (logMessages.length - index) * 1000).toLocaleTimeString()}]</span>{' '}
                        {isProgress && progressPercent !== null ? (
                          <span>
                            {message.split(':')[0]}: 
                            <div className="inline-block w-24 h-4 bg-slate-700 rounded mx-2 overflow-hidden">
                              <div 
                                className="h-full bg-white" 
                                style={{width: `${progressPercent}%`}}
                              />
                            </div>
                            {progressPercent}%
                          </span>
                        ) : (
                          <span>{message}</span>
                        )}
                      </div>
                    );
                  }) : (
                    <div className="text-muted-foreground">No logs yet. Run the diffusion process to see logs here.</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </div>
      </Tabs>

      {/* Add fullscreen image viewer dialog */}
      <Dialog open={fullScreenImage !== null} onOpenChange={(open) => !open && setFullScreenImage(null)}>
        <DialogContent className="max-w-screen-lg w-[90vw] max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Image Preview</DialogTitle>
            <DialogDescription>
              View the full-size augmented image
            </DialogDescription>
          </DialogHeader>
          <div className="relative w-full h-full max-h-[70vh] overflow-auto">
            {fullScreenImage && (
              <img
                src={fullScreenImage}
                alt="Full size preview"
                className="w-full h-auto"
              />
            )}
          </div>
          {fullScreenImage && fullScreenImage.includes('preview-image') && (
            <div className="text-sm text-muted-foreground mt-2">
              Note: Showing JPG preview. TIFF images cannot be displayed directly in browsers.
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog 
        open={showDeleteConfirm.show} 
        onOpenChange={(open: boolean) => {
          if (!open) {
            // Fully reset the state when dialog is closed
            setShowDeleteConfirm({ show: false, style: undefined, filename: undefined });
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              {showDeleteConfirm.style && showDeleteConfirm.filename ? 
                `Are you sure you want to delete ${showDeleteConfirm.filename}?` :
                `Are you sure you want to delete ${selectedAugmentedImages.length} selected image${selectedAugmentedImages.length !== 1 ? 's' : ''}?`
              }
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end space-x-2 mt-4">
            <Button variant="outline" onClick={() => setShowDeleteConfirm({ show: false, style: undefined, filename: undefined })}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => {
                if (showDeleteConfirm.style && showDeleteConfirm.filename) {
                  deleteImage(showDeleteConfirm.style, showDeleteConfirm.filename);
                } else {
                  deleteSelectedImages();
                }
              }}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {isDownloading && (
        <div className="fixed bottom-4 right-4 w-64 bg-background border rounded-lg shadow-lg p-3 z-50">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium">Downloading</span>
            <span className="text-xs text-muted-foreground">{downloadProgress}%</span>
          </div>
          <Progress value={downloadProgress} max={100} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1 truncate">{downloadFileName}</p>
        </div>
      )}
    </div>
  );
}

// Add this component for renaming styles
// Add this component after the main Diffusion component
function RenameStyleForm({ styleName, onRename }: { styleName: string, onRename: (newName: string) => void }) {
  const [renameNewName, setRenameNewName] = useState<string>("");
  
  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (renameNewName.trim() !== "") {
      onRename(renameNewName);
      setRenameNewName("");
    }
  };
  
  return (
    <form onSubmit={handleRenameSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="new-style-name">Style Name</Label>
        <Input 
          id="new-style-name"
          value={renameNewName} 
          onChange={(e) => setRenameNewName(e.target.value)}
          placeholder="Enter new style name" 
        />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={!renameNewName.trim() || renameNewName === styleName}>
          Save Changes
        </Button>
      </DialogFooter>
    </form>
  );
}