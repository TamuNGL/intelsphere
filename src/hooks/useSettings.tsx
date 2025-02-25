"use client"
import useLocalStorage from "./useLocalStorage";

export default function useSettings() {
  // Default values if not set in the settings drawer
  const [apiBaseUrl, setApiBaseUrl] = useLocalStorage<string>("apiBaseUrl", "http://localhost:8000");
  const [pageSize, setPageSize] = useLocalStorage<number>("pageSize", 20);
  const [batchSize, setBatchSize] = useLocalStorage<number>("batchSize", 32);
  
  return { apiBaseUrl, setApiBaseUrl, pageSize, setPageSize, batchSize, setBatchSize };
}
