"use client"
import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import useLocalStorage from "@/hooks/useLocalStorage";

interface SettingsContextType {
  apiBaseUrl: string;
  pageSize: number;
  batchSize: number;
  setApiBaseUrl: (url: string) => void;
  setPageSize: (size: number) => void;
  setBatchSize: (size: number) => void;
  applySettings: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  // Use localStorage for persistence
  const [apiBaseUrl, setApiBaseUrlLS] = useLocalStorage<string>("apiBaseUrl", "http://localhost:8000");
  const [pageSize, setPageSizeLS] = useLocalStorage<number>("pageSize", 20);
  const [batchSize, setBatchSizeLS] = useLocalStorage<number>("batchSize", 32);
  
  // Also maintain React state for immediate updates
  const [apiBaseUrlState, setApiBaseUrlState] = useState(apiBaseUrl);
  const [pageSizeState, setPageSizeState] = useState(pageSize);
  const [batchSizeState, setBatchSizeState] = useState(batchSize);

  // Sync localStorage with state when component mounts
  useEffect(() => {
    setApiBaseUrlState(apiBaseUrl);
    setPageSizeState(pageSize);
    setBatchSizeState(batchSize);
  }, [apiBaseUrl, pageSize, batchSize]);

  // Wrapper functions to update both localStorage and state
  const setApiBaseUrl = (url: string) => {
    setApiBaseUrlLS(url);
    setApiBaseUrlState(url);
  };

  const setPageSize = (size: number) => {
    setPageSizeLS(size);
    setPageSizeState(size);
  };

  const setBatchSize = (size: number) => {
    setBatchSizeLS(size);
    setBatchSizeState(size);
  };

  // Function to apply all settings and notify components
  const applySettings = () => {
    const settingsEvent = new CustomEvent('settingsUpdated', { 
      detail: { 
        apiBaseUrl: apiBaseUrlState, 
        pageSize: pageSizeState, 
        batchSize: batchSizeState 
      } 
    });
    window.dispatchEvent(settingsEvent);
  };

  return (
    <SettingsContext.Provider
      value={{
        apiBaseUrl: apiBaseUrlState,
        pageSize: pageSizeState,
        batchSize: batchSizeState,
        setApiBaseUrl,
        setPageSize,
        setBatchSize,
        applySettings
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettingsContext() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error("useSettingsContext must be used within a SettingsProvider");
  }
  return context;
}
