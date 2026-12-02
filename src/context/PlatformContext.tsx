import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Announcement, AppSettings } from '../types';
import {
  DEFAULT_APP_SETTINGS,
  DynamicSKBFormation,
  getActiveAnnouncements,
  getAppSettings,
  getCachedAppSettings,
  getCachedFormations,
  getDynamicFormations,
} from '../lib/backend';

interface PlatformContextType {
  appSettings: AppSettings;
  announcements: Announcement[];
  formations: DynamicSKBFormation[];
  isPlatformLoading: boolean;
  refreshPlatformConfig: () => Promise<void>;
}

const PlatformContext = createContext<PlatformContextType | undefined>(undefined);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appSettings, setAppSettings] = useState<AppSettings>(() => getCachedAppSettings() || DEFAULT_APP_SETTINGS);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [formations, setFormations] = useState<DynamicSKBFormation[]>(() => getCachedFormations());
  const [isPlatformLoading, setIsPlatformLoading] = useState(true);

  const refreshPlatformConfig = useCallback(async () => {
    setIsPlatformLoading(true);
    try {
      const [settings, activeAnns, activeFormations] = await Promise.all([
        getAppSettings(),
        getActiveAnnouncements(),
        getDynamicFormations(false),
      ]);
      setAppSettings(settings);
      setAnnouncements(activeAnns);
      if (activeFormations.length > 0) {
        setFormations(activeFormations);
      }
    } catch (err) {
      console.warn('PlatformProvider refresh skipped:', err);
    } finally {
      setIsPlatformLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPlatformConfig();
  }, [refreshPlatformConfig]);

  return (
    <PlatformContext.Provider
      value={{
        appSettings,
        announcements,
        formations,
        isPlatformLoading,
        refreshPlatformConfig,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
};

export const usePlatform = () => {
  const context = useContext(PlatformContext);
  if (!context) {
    throw new Error('usePlatform must be used within a PlatformProvider');
  }
  return context;
};
