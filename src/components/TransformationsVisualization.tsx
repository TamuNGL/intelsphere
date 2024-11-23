// components/TransformationsVisualization.tsx

'use client'

import React, { useEffect, useState } from "react"
import Plot from "react-plotly.js"
import axios from "axios"

interface TransformationData {
  original_image_url: string
  transformed_image_url: string
}

const TransformationsVisualization: React.FC = () => {
  const [data, setData] = useState<TransformationData[]>([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get("http://localhost:8000/get-transformations-data/")
        setData(response.data)
      } catch (error) {
        console.error("Error fetching transformations data:", error)
      }
    }

    fetchData()
  }, [])

  if (data.length === 0) {
    return <p>Loading transformations...</p>
  }

  const plots = data.map((item, index) => (
    <Plot
      key={index}
      data={[
        {
          x: [0, 1],
          y: [0, 1],
          type: "scatter",
          mode: "markers",
          marker: { opacity: 0 },
        },
      ]}
      layout={{
        images: [
          {
            source: item.original_image_url,
            xref: "x",
            yref: "y",
            x: 0,
            y: 1,
            sizex: 1,
            sizey: 1,
            sizing: "stretch",
            layer: "below",
          },
          {
            source: item.transformed_image_url,
            xref: "x",
            yref: "y",
            x: 1.1,
            y: 1,
            sizex: 1,
            sizey: 1,
            sizing: "stretch",
            layer: "below",
          },
        ],
        xaxis: { showgrid: false, zeroline: false, showticklabels: false },
        yaxis: { showgrid: false, zeroline: false, showticklabels: false },
        annotations: [
          {
            x: 0.5,
            y: 1.05,
            text: "Original",
            showarrow: false,
            font: { size: 12 },
            xanchor: "center",
            yanchor: "bottom",
          },
          {
            x: 1.6,
            y: 1.05,
            text: "Transformed",
            showarrow: false,
            font: { size: 12 },
            xanchor: "center",
            yanchor: "bottom",
          },
        ],
        margin: { l: 0, r: 0, t: 30, b: 0 },
        width: 700,
        height: 400,
      }}
      config={{ displayModeBar: false }}
      style={{ width: "100%", height: "100%" }}
    />
  ))

  return <div>{plots}</div>
}

export default TransformationsVisualization