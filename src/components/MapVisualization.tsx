// components/MapVisualization.tsx

'use client';

import React, { useEffect, useState } from "react";
import Plot from "react-plotly.js";
import axios from "axios";

interface GeoPoint {
  latitude: number;
  longitude: number;
  class_name: string;
}

const MapVisualization: React.FC = () => {
  const [data, setData] = useState<GeoPoint[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Specify the expected response type as GeoPoint[]
        const response = await axios.get<GeoPoint[]>("http://localhost:8000/get-geo-data/");
        setData(response.data);
      } catch (error) {
        console.error("Error fetching geo data:", error);
      }
    };

    fetchData();
  }, []);

  if (data.length === 0) {
    return <p>Loading map data...</p>;
  }

  const classes = Array.from(new Set(data.map((item) => item.class_name)));
  const colors = [
    "red",
    "blue",
    "green",
    "orange",
    "purple",
    "cyan",
    "magenta",
    "yellow",
    "brown",
    "gray",
  ];

  // Correctly type plotData as Partial<Plotly.Scattergeo>[]
  const plotData: Partial<Plotly.Scattergeo>[] = classes.map((cls, index) => {
    const filtered = data.filter((item) => item.class_name === cls);
    return {
      type: "scattergeo",
      locationmode: "ISO-3",
      lat: filtered.map((item) => item.latitude),
      lon: filtered.map((item) => item.longitude),
      mode: "markers",
      marker: {
        size: 8,
        color: colors[index % colors.length],
      },
      name: cls,
    };
  });

  return (
    <Plot
      data={plotData}
      layout={{
        title: "Geographical Distribution of Classes",
        geo: {
          scope: "world",
          projection: { type: "natural earth" },
          showland: true,
          landcolor: "rgb(217, 217, 217)",
          subunitwidth: 1,
          countrywidth: 1,
          subunitcolor: "rgb(255, 255, 255)",
          countrycolor: "rgb(255, 255, 255)",
        },
        margin: { l: 0, r: 0, t: 50, b: 0 },
      }}
      config={{ responsive: true }}
      style={{ width: "100%", height: "100%" }}
    />
  );
};

export default MapVisualization;