import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';

const Map = () => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (mapContainerRef.current) {
      const map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: 'https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json', // Dark map style
        center: [0, 0], // Initial map center [longitude, latitude]
        zoom: 2, // Initial map zoom level
      });

      // Add navigation controls to the map
      map.addControl(new maplibregl.NavigationControl(), 'top-right');


      // Clean up on unmount
      return () => map.remove();
    }
  }, []);

  return <div ref={mapContainerRef} className="w-full h-full" />;
};

export default Map;