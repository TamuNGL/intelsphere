// useVisualizationSettings.ts

import { useState, useEffect } from "react";
import axios from "axios";

const useVisualizationSettings = () => {
  const [visualizeMap, setVisualizeMap] = useState<boolean>(false);
  const [visualizeClassDistribution, setVisualizeClassDistribution] = useState<boolean>(false);
  const [visualizeTransformations, setVisualizeTransformations] = useState<boolean>(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await axios.get("http://localhost:8000/visualization-settings/");
        setVisualizeMap(response.data.visualize_map);
        setVisualizeClassDistribution(response.data.visualize_class_distribution);
        setVisualizeTransformations(response.data.visualize_transformations);
      } catch (error) {
        console.error("Error fetching visualization settings:", error);
      }
    };

    fetchSettings();
  }, []);

  return {
    visualizeMap,
    setVisualizeMap,
    visualizeClassDistribution,
    setVisualizeClassDistribution,
    visualizeTransformations,
    setVisualizeTransformations,
  };
};

export default useVisualizationSettings;