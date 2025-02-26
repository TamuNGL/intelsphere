import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { Feature, Geometry } from 'geojson';
import useSettings from '../hooks/useSettings';

const Map = ({ selectedGeojsonFilename }: { selectedGeojsonFilename: string | null }) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [features, setFeatures] = useState<Feature<Geometry>[]>([]);
  const { apiBaseUrl } = useSettings();
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Fetch only the selected GeoJSON file when it changes
  useEffect(() => {
    // First, abort any in-progress fetch
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Reset error state
    setError(null);
    
    if (selectedGeojsonFilename && apiBaseUrl) {
      // Create a new AbortController for this fetch
      abortControllerRef.current = new AbortController();
      const signal = abortControllerRef.current.signal;
      
      fetch(`${apiBaseUrl}/static/geojson/${selectedGeojsonFilename}`, { signal })
        .then(res => {
          if (!res.ok) {
            throw new Error(`Server responded with ${res.status}: ${res.statusText}`);
          }
          return res.json();
        })
        .then((data) => {
          if (data && data.features) {
            setFeatures(data.features);
          } else {
            setFeatures([]);
            setError("No valid features found in the GeoJSON");
          }
        })
        .catch(err => {
          // Don't set error state for aborted requests
          if (err.name !== 'AbortError') {
            console.error(`Error loading ${selectedGeojsonFilename}:`, err);
            setError(`Failed to load GeoJSON: ${err.message}`);
            setFeatures([]);
          }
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
  }, [selectedGeojsonFilename, apiBaseUrl]);

  useEffect(() => {
    // Don't try to create map if there are no features or there's an error
    if (!mapContainerRef.current || !features.length || error) return;
    
    let map: maplibregl.Map;
    
    try {
      map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: 'https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json',
        center: [0, 0],
        zoom: 2,
      });

      // Add navigation controls to the map
      map.addControl(new maplibregl.NavigationControl(), 'top-right');

      map.on('load', () => {
        // Make sure the map hasn't been removed before adding sources/layers
        if (!map) return;
        
        map.addSource('featuresSource', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features
          }
        });
        map.addLayer({
          id: 'features-fill',
          type: 'fill',
          source: 'featuresSource',
          paint: {
            'fill-color': '#74BBB2',
            'fill-opacity': 0.3
          }
        });
        map.addLayer({
          id: 'features-outline',
          type: 'line',
          source: 'featuresSource',
          paint: {
            'line-color': '#74BBB2',
            'line-width': 2
          }
        });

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
                ingest_time: f.properties?.ingest_time  // added ingest_time
              }
            };
          });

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
            'circle-color': '#74BBB2'
          }
        });

        if (features.length) {
          const bounds = new maplibregl.LngLatBounds();
          features.forEach(feature => {
            if (feature.geometry.type === 'Polygon') {
              feature.geometry.coordinates[0].forEach(coord => bounds.extend(coord as [number, number]));
            }
          });
          if (!bounds.isEmpty()) {
            map.fitBounds(bounds, { padding: 20 });
          }
        }

        const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false });

        map.on('mouseenter', 'centroids', () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mousemove', 'centroids', (e) => {
          const feature = e.features && e.features[0];
          if (!feature) return;
          const center = (feature.geometry as GeoJSON.Point).coordinates;
          const { type_id, image_id, ingest_time } = feature.properties;  // destructure ingest_time
          popup.setLngLat(center as [number, number])
               .setHTML(`<div style="color: black;"><b>type_id:</b> ${type_id}<br><b>image_id:</b> ${image_id}<br><b>ingest_time:</b> ${ingest_time}</div>`) // make ids bold
               .addTo(map);
        });
        map.on('mouseleave', 'centroids', () => {
          map.getCanvas().style.cursor = '';
          popup.remove();
        });
      });

      // Clean up on unmount
      return () => {
        map.remove();
      };
    } catch (err) {
      console.error("Error initializing map:", err);
      setError("Failed to initialize map");
      return undefined;
    }
  }, [features, error]);

  // Render the map or error message
  return (
    <div className="w-full h-full relative">
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 bg-opacity-75 z-10">
          <div className="bg-white p-4 rounded shadow-lg text-red-500">
            {error}
          </div>
        </div>
      )}
      <div ref={mapContainerRef} className="w-full h-full" />
    </div>
  );
};

export default Map;