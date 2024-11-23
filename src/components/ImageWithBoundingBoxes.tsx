// components/ImageWithBoundingBoxes.tsx

'use client';

import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import axios from "axios";

interface BoundingBox {
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
  class_name: string;
}

interface ImageData {
  image_url: string;
  bboxes: BoundingBox[];
}

interface ImageWithBoundingBoxesProps {
  imageId: string;
  showClassLabels: boolean;
  geojsonFilename: string | null; // Add this line
}

// Include geojsonFilename in the API request
// const response = await axios.get(`http://localhost:8000/get-image-data/${imageId}/`, {params: { geojson_filename: geojsonFilename },});

const ImageWithBoundingBoxes: React.FC<ImageWithBoundingBoxesProps> = ({ imageId, showClassLabels }) => {
  const [data, setData] = useState<ImageData | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(`http://localhost:8000/get-image-data/${imageId}/`);
        setData(response.data);
      } catch (error) {
        console.error("Error fetching image data:", error);
      }
    };

    fetchData();
  }, [imageId]);

  useEffect(() => {
    if (!data || !imgRef.current) return;

    const img = imgRef.current;

    const handleLoad = () => {
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      setImageDimensions({ width, height });

      // Set SVG dimensions to match image
      if (svgRef.current) {
        d3.select(svgRef.current)
          .attr("width", width)
          .attr("height", height);
      }

      // Clear previous drawings
      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();

      // Add bounding boxes
      svg.selectAll("rect")
        .data(data.bboxes)
        .enter()
        .append("rect")
        .attr("x", d => d.xmin)
        .attr("y", d => d.ymin)
        .attr("width", d => d.xmax - d.xmin)
        .attr("height", d => d.ymax - d.ymin)
        .attr("fill", "rgba(255, 0, 0, 0.1)")
        .attr("stroke", "red")
        .attr("stroke-width", 2);

      // Add annotations
      if (showClassLabels) {
        svg.selectAll("text")
          .data(data.bboxes)
          .enter()
          .append("text")
          .attr("x", d => d.xmin + 5)
          .attr("y", d => d.ymin + 15)
          .text(d => d.class_name)
          .attr("fill", "white")
          .attr("font-size", "12px")
          .attr("pointer-events", "none")
          .attr("background", "rgba(255, 0, 0, 0.6)")
          .style("background-color", "rgba(255, 0, 0, 0.6)")
          .style("padding", "2px");
      }
    };

    if (img.complete) {
      handleLoad();
    } else {
      img.onload = handleLoad;
    }

    // Cleanup on unmount
    return () => {
      if (img.onload) {
        img.onload = null;
      }
    };
  }, [data, showClassLabels]);

  if (!data) {
    return <p>Loading image...</p>;
  }

  return (
    <div ref={containerRef} style={{ position: "relative", width: "600px", height: "600px" }}>
      <img
        ref={imgRef}
        src={data.image_url}
        alt="With Bounding Boxes"
        style={{ width: "100%", height: "100%", display: "block" }}
      />
      {imageDimensions && (
        <svg
          ref={svgRef}
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          {/* Bounding boxes and annotations are rendered by D3 */}
        </svg>
      )}
    </div>
  );
};

export default ImageWithBoundingBoxes;