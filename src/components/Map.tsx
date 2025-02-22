import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { Feature, Geometry } from 'geojson';
import { API_BASE_URL } from '../constants';

const Map = ({ selectedGeojsonFilename }: { selectedGeojsonFilename: string | null }) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [features, setFeatures] = useState<Feature<Geometry>[]>([]);

  // Fetch only the selected GeoJSON file when it changes
  useEffect(() => {
    if (selectedGeojsonFilename) {
      fetch(`${API_BASE_URL}/static/geojson/${selectedGeojsonFilename}`)
        .then(res => res.json())
        .then((data) => {
          if (data && data.features) {
            setFeatures(data.features);
          } else {
            setFeatures([]);
          }
        })
        .catch(err => {
          console.error(`Error loading ${selectedGeojsonFilename}:`, err);
          setFeatures([]);
        });
    } else {
      setFeatures([]);
    }
  }, [selectedGeojsonFilename]);

  useEffect(() => {
    if (mapContainerRef.current && features.length) {
      const map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: 'https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json', // Dark map style
        center: [0, 0], // Initial map center [longitude, latitude]
        zoom: 2, // Initial map zoom level
      });

      // Add navigation controls to the map
      map.addControl(new maplibregl.NavigationControl(), 'top-right');

      map.on('load', () => {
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
      return () => map.remove();
    }
  }, [features]);

  return <div ref={mapContainerRef} className="w-full h-full" />;
};

export default Map;