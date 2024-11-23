// components/ClassDistributionPlot.tsx

'use client'


import React, { useEffect, useState } from "react"
import Plot from "react-plotly.js"
import axios from "axios"

interface ClassDistribution {
  class_name: string
  count: number
}

const ClassDistributionPlot: React.FC = () => {
  const [data, setData] = useState<ClassDistribution[]>([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get("http://localhost:8000/get-class-distribution/")
        setData(response.data)
      } catch (error) {
        console.error("Error fetching class distribution data:", error)
      }
    }

    fetchData()
  }, [])

  if (data.length === 0) {
    return <p>Loading class distribution...</p>
  }

  const classes = data.map((item) => item.class_name)
  const counts = data.map((item) => item.count)

  return (
    <Plot
      data={[
        {
          x: classes,
          y: counts,
          type: "bar",
          marker: {
            color: "rgba(55,128,191,0.7)",
            line: {
              color: "rgba(55,128,191,1)",
              width: 2,
            },
          },
        },
      ]}
      layout={{
        title: "Class Distribution",
        xaxis: { title: "Class" },
        yaxis: { title: "Count" },
        margin: { l: 50, r: 50, t: 50, b: 50 },
      }}
      config={{ responsive: true }}
      style={{ width: "100%", height: "100%" }}
    />
  )
}

export default ClassDistributionPlot