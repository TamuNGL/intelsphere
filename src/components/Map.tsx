import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import maplibregl from 'maplibre-gl';
import { Feature, Geometry } from 'geojson';
import useSettings from '../hooks/useSettings';
import useGeojson from '@/hooks/useGeojson';
import { Button } from '@/components/ui/button';
import { FileJson, Layers, Download, RefreshCw, Loader2, MapPin } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue 
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "@/hooks/use-toast";

interface MapProps {
  selectedGeojsonFilename: string | null;
}

const MAP_STYLES = [
  { id: 'dark', name: 'Dark', url: 'https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json' },
  { id: 'light', name: 'Light', url: 'https://tiles.stadiamaps.com/styles/alidade_smooth.json' },
  { id: 'satellite', name: 'Satellite', url: 'https://tiles.stadiamaps.com/styles/osm_bright.json' },
];

const DEFAULT_MAP_STYLE = MAP_STYLES[0];

const Map: React.FC<MapProps> = ({ selectedGeojsonFilename }) => {
  // Map state
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const [features, setFeatures] = useState<Feature<Geometry>[]>([]);
  const [isMapLoaded, setIsMapLoaded] = useState<boolean>(false);
  const [isLoadingFeatures, setIsLoadingFeatures] = useState<boolean>(false);
  const [mapStyle, setMapStyle] = useState(DEFAULT_MAP_STYLE);
  
  // GeoJSON state
  const { apiBaseUrl } = useSettings();
  const { 
    geojsonFilesList, 
    fetchGeojsonFilesList, 
    isLoadingGeojsonFiles,
    downloadGeojsonFile 
  } = useGeojson();
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [localSelectedGeojson, setLocalSelectedGeojson] = useState<string | null>(selectedGeojsonFilename);
  const [isGeojsonSelectorOpen, setIsGeojsonSelectorOpen] = useState<boolean>(false);

  // Feature statistics
  const featureStats = useMemo(() => {
    if (!features.length) return null;
    
    const polygonCount = features.filter(f => f.geometry.type === 'Polygon').length;
    const typeIds = new Set(features.map(f => f.properties?.type_id).filter(Boolean));
    const imageIds = new Set(features.map(f => f.properties?.image_id).filter(Boolean));
    
    return {
      total: features.length,
      polygons: polygonCount,
      uniqueTypeIds: typeIds.size,
      uniqueImageIds: imageIds.size
    };
  }, [features]);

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

  // Fetch only the selected GeoJSON file when it changes
  useEffect(() => {
    // First, abort any in-progress fetch
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Reset error state
    setError(null);
    
    if (localSelectedGeojson && apiBaseUrl) {
      // Create a new AbortController for this fetch
      abortControllerRef.current = new AbortController();
      const signal = abortControllerRef.current.signal;
      
      setIsLoadingFeatures(true);
      
      fetch(`${apiBaseUrl}/static/geojson/${localSelectedGeojson}`, { signal })
        .then(res => {
          if (!res.ok) {
            throw new Error(`Server responded with ${res.status}: ${res.statusText}`);
          }
          return res.json();
        })
        .then((data) => {
          if (data && data.features) {
            setFeatures(data.features);
            toast({
              title: "GeoJSON Loaded",
              description: `Loaded ${data.features.length} features from ${localSelectedGeojson}`,
              duration: 3000,
            });
          } else {
            setFeatures([]);
            setError("No valid features found in the GeoJSON");
          }
        })
        .catch(err => {
          // Don't set error state for aborted requests
          if (err.name !== 'AbortError') {
            console.error(`Error loading ${localSelectedGeojson}:`, err);
            setError(`Failed to load GeoJSON: ${err.message}`);
            setFeatures([]);
            toast({
              title: "Error",
              description: `Failed to load GeoJSON: ${err.message}`,
              variant: "destructive",
              duration: 5000,
            });
          }
        })
        .finally(() => {
          setIsLoadingFeatures(false);
        });
    } else {
      setFeatures([]);
    }
    
    // Cleanup function to abort fetch if component unmounts or selectedGeojsonFilename changes
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [localSelectedGeojson, apiBaseUrl]);

  // Function to handle GeoJSON selection
  const handleGeojsonSelection = useCallback((filename: string) => {
    setLocalSelectedGeojson(filename);
    setIsGeojsonSelectorOpen(false);
  }, []);

  // Function to handle map style change
  const handleMapStyleChange = useCallback((styleId: string) => {
    const newStyle = MAP_STYLES.find(style => style.id === styleId) || DEFAULT_MAP_STYLE;
    setMapStyle(newStyle);
    
    if (mapInstanceRef.current && isMapLoaded) {
      mapInstanceRef.current.setStyle(newStyle.url);
    }
  }, [isMapLoaded]);

  // Download current GeoJSON
  const handleDownloadCurrentGeojson = useCallback(() => {
    if (localSelectedGeojson) {
      downloadGeojsonFile(localSelectedGeojson);
    }
  }, [localSelectedGeojson, downloadGeojsonFile]);

  // Function to center map on features
  const centerMapOnFeatures = useCallback(() => {
    if (!mapInstanceRef.current || !features.length || !isMapLoaded) return;
    
    const bounds = new maplibregl.LngLatBounds();
    
    features.forEach(feature => {
      if (feature.geometry.type === 'Polygon') {
        (feature.geometry as GeoJSON.Polygon).coordinates[0].forEach(coord => {
          bounds.extend(coord as [number, number]);
        });
      }
    });
    
    if (!bounds.isEmpty()) {
      mapInstanceRef.current.fitBounds(bounds, { padding: 40, duration: 1000 });
    }
  }, [features, isMapLoaded]);

  // Create and manage the map instance
  useEffect(() => {
    // Don't try to create map if there are no features or there's an error
    if (!mapContainerRef.current || !features.length || error) return;
    
    // If we already have a map instance, clean it up
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }
    
    let map: maplibregl.Map;
    
    try {
      map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: mapStyle.url,
        center: [0, 0],
        zoom: 2,
      });
      
      mapInstanceRef.current = map;
      
      // Add navigation and other controls to the map
      map.addControl(new maplibregl.NavigationControl(), 'top-right');
      map.addControl(new maplibregl.FullscreenControl(), 'top-right');
      map.addControl(new maplibregl.ScaleControl(), 'bottom-left');
      map.addControl(new maplibregl.AttributionControl(), 'bottom-right');

      // Handle map load event
      map.on('load', () => {
        // Make sure the map hasn't been removed before adding sources/layers
        if (!map) return;
        
        setIsMapLoaded(true);
        
        // Add GeoJSON source for features
        map.addSource('featuresSource', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features
          }
        });
        
        // Add fill layer
        map.addLayer({
          id: 'features-fill',
          type: 'fill',
          source: 'featuresSource',
          paint: {
            'fill-color': '#74BBB2',
            'fill-opacity': 0.3
          }
        });
        
        // Add outline layer
        map.addLayer({
          id: 'features-outline',
          type: 'line',
          source: 'featuresSource',
          paint: {
            'line-color': '#74BBB2',
            'line-width': 2
          }
        });

        // Generate centroids for Polygon features
        const centroids = features
          .filter(f => f.geometry.type === 'Polygon')
          .map(f => {
            const coords = (f.geometry as GeoJSON.Polygon).coordinates[0];
            let minX = coords[0][0], minY = coords[0][1], maxX = coords[0][0], maxY = coords[0][1];
            coords.forEach(coord => {
              const [x, y] = coord;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            });
            const center: [number, number] = [(minX + maxX) / 2, (minY + maxY) / 2];
            return {
              type: 'Feature' as const,
              geometry: { type: 'Point' as const, coordinates: center },
              properties: { 
                type_id: f.properties?.type_id,
                image_id: f.properties?.image_id,
                ingest_time: f.properties?.ingest_time
              }
            };
          });

        // Add centroid source and layer
        map.addSource('centroidSource', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: centroids
          }
        });
        
        map.addLayer({
          id: 'centroids',
          type: 'circle',
          source: 'centroidSource',
          paint: {
            'circle-radius': 6,
            'circle-color': '#74BBB2',
            'circle-stroke-width': 1,
            'circle-stroke-color': '#ffffff'
          }
        });

        // Fit map to feature bounds
        if (features.length) {
          const bounds = new maplibregl.LngLatBounds();
          features.forEach(feature => {
            if (feature.geometry.type === 'Polygon') {
              (feature.geometry as GeoJSON.Polygon).coordinates[0].forEach(coord => {
                bounds.extend(coord as [number, number]);
              });
            }
          });
          if (!bounds.isEmpty()) {
            map.fitBounds(bounds, { padding: 40 });
          }
        }

        // Create popup for feature info
        const popup = new maplibregl.Popup({ 
          closeButton: false, 
          closeOnClick: false,
          maxWidth: '300px'
        });

        // Add hover interactions
        map.on('mouseenter', 'centroids', () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        
        map.on('mousemove', 'centroids', (e) => {
          const feature = e.features && e.features[0];
          if (!feature) return;
          
          const center = (feature.geometry as GeoJSON.Point).coordinates;
          const properties = feature.properties || {};
          
          // Format the popup content with better styling
          const content = Object.entries(properties)
            .filter(([_, value]) => value !== undefined && value !== null)
            .map(([key, value]) => {
              return `<div class="mb-1">
                <span class="font-bold">${key}:</span> 
                <span class="text-neutral-800">${value}</span>
              </div>`;
            })
            .join('');
            
          popup
            .setLngLat(center as [number, number])
            .setHTML(`
              <div style="color: black; font-family: system-ui, sans-serif;">
                ${content}
              </div>
            `)
            .addTo(map);
        });
        
        map.on('mouseleave', 'centroids', () => {
          map.getCanvas().style.cursor = '';
          popup.remove();
        });

        // Add click handler for centroids
        map.on('click', 'centroids', (e) => {
          const feature = e.features && e.features[0];
          if (!feature) return;
          
          const center = (feature.geometry as GeoJSON.Point).coordinates;
          map.flyTo({
            center: center as [number, number],
            zoom: Math.max(map.getZoom(), 10),
            duration: 1000
          });
        });
      });

      // Clean up on unmount
      return () => {
        mapInstanceRef.current = null;
        setIsMapLoaded(false);
        map.remove();
      };
    } catch (err) {
      console.error("Error initializing map:", err);
      setError(`Failed to initialize map: ${err instanceof Error ? err.message : String(err)}`);
      return undefined;
    }
  }, [features, error, mapStyle.url]);

  // Render the map or error message
  return (
    <div className="w-full h-full relative flex flex-col">
      {/* Map controls */}
      <div className="absolute top-2 left-2 z-10 flex flex-col gap-2">
        <div className="bg-background/80 backdrop-blur-sm p-2 rounded-md shadow-md flex gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsGeojsonSelectorOpen(true)}
                  className="flex items-center gap-2"
                >
                  <FileJson className="h-4 w-4" />
                  {isLoadingFeatures ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    localSelectedGeojson ? 
                      (localSelectedGeojson.length > 15 ? 
                        `${localSelectedGeojson.substring(0, 15)}...` : 
                        localSelectedGeojson) : 
                      "Select GeoJSON"
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {localSelectedGeojson ? localSelectedGeojson : "Select a GeoJSON file"}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {localSelectedGeojson && (
            <>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={handleDownloadCurrentGeojson}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Download current GeoJSON
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={centerMapOnFeatures}
                      disabled={!isMapLoaded || !features.length}
                    >
                      <MapPin className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Center map on features
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </>
          )}
        </div>
        
        {featureStats && (
          <div className="bg-background/80 backdrop-blur-sm p-2 rounded-md shadow-md">
            <div className="text-xs font-medium mb-1">Feature Stats</div>
            <div className="flex flex-wrap gap-1">
              <Badge variant="outline" className="text-xs">
                <Layers className="h-3 w-3 mr-1" /> {featureStats.total} features
              </Badge>
              {featureStats.uniqueTypeIds > 0 && (
                <Badge variant="outline" className="text-xs">
                  {featureStats.uniqueTypeIds} types
                </Badge>
              )}
              {featureStats.uniqueImageIds > 0 && (
                <Badge variant="outline" className="text-xs">
                  {featureStats.uniqueImageIds} images
                </Badge>
              )}
            </div>
          </div>
        )}
      </div>
      
      {/* Map style selector */}
      <div className="absolute top-2 right-16 z-10">
        <Select value={mapStyle.id} onValueChange={handleMapStyleChange}>
          <SelectTrigger className="h-8 w-28 bg-background/80 backdrop-blur-sm">
            <SelectValue placeholder="Style" />
          </SelectTrigger>
          <SelectContent>
            {MAP_STYLES.map(style => (
              <SelectItem key={style.id} value={style.id}>
                {style.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Error display */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-sm z-20">
          <div className="bg-card p-4 rounded-lg shadow-lg border border-destructive max-w-md">
            <h3 className="text-lg font-semibold text-destructive mb-2">Error</h3>
            <p className="mb-4">{error}</p>
            <div className="flex justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={() => setError(null)}
              >
                Dismiss
              </Button>
              <Button 
                onClick={() => setIsGeojsonSelectorOpen(true)}
              >
                Select Different File
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* No GeoJSON selected display */}
      {!localSelectedGeojson && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-sm z-10">
          <div className="bg-card p-6 rounded-lg shadow-lg border max-w-md text-center">
            <FileJson className="h-12 w-12 mx-auto mb-4 text-primary/70" />
            <h3 className="text-xl font-semibold mb-2">No GeoJSON Selected</h3>
            <p className="mb-6 text-muted-foreground">Please select a GeoJSON file to display on the map</p>
            <Button onClick={() => setIsGeojsonSelectorOpen(true)}>
              <FileJson className="h-4 w-4 mr-2" />
              Select GeoJSON
            </Button>
          </div>
        </div>
      )}

      {/* Loading overlay */}
      {isLoadingFeatures && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm z-30">
          <div className="flex flex-col items-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
            <p className="text-lg font-medium">Loading GeoJSON data...</p>
          </div>
        </div>
      )}

      {/* Map container */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* GeoJSON Selector Dialog */}
      <Dialog open={isGeojsonSelectorOpen} onOpenChange={setIsGeojsonSelectorOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Select a GeoJSON File</DialogTitle>
            <DialogDescription>
              Choose a GeoJSON file to display on the map.
            </DialogDescription>
          </DialogHeader>
          
          {isLoadingGeojsonFiles ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">Loading available GeoJSON files...</p>
            </div>
          ) : (
            <ScrollArea className="h-[60vh]">
              <div className="space-y-2 p-4">
                {geojsonFilesList.length > 0 ? (
                  geojsonFilesList.map((filename) => (
                    <div
                      key={filename}
                      className={`p-3 border rounded-md cursor-pointer hover:bg-muted transition-colors ${
                        localSelectedGeojson === filename ? "bg-primary/10 border-primary" : ""
                      }`}
                      onClick={() => handleGeojsonSelection(filename)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <FileJson className="h-4 w-4 mr-2 text-primary" />
                          <span className="font-medium">{filename}</span>
                        </div>
                        {localSelectedGeojson === filename && (
                          <Badge variant="secondary">Selected</Badge>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center p-8">
                    <FileJson className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-lg font-medium mb-2">No GeoJSON files available</p>
                    <p className="text-muted-foreground mb-4">Upload GeoJSON files to visualize them on the map</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
          
          <DialogFooter className="flex justify-between">
            <Button 
              variant="outline" 
              onClick={() => fetchGeojsonFilesList()}
              disabled={isLoadingGeojsonFiles}
              className="gap-2"
            >
              {isLoadingGeojsonFiles ? 
                <Loader2 className="h-4 w-4 animate-spin" /> : 
                <RefreshCw className="h-4 w-4" />
              }
              Refresh List
            </Button>
            <Button onClick={() => setIsGeojsonSelectorOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Map;