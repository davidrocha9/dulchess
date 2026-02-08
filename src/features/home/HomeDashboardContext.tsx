/* eslint-disable react-refresh/only-export-components */
import { createContext, type ReactNode, useContext } from 'react';

import { HomeTimeControl } from '@/features/home/shared';
import { useHomeDashboard } from '@/features/home/useHomeDashboard';

type HomeDashboardContextValue = ReturnType<typeof useHomeDashboard>;

const HomeDashboardContext = createContext<HomeDashboardContextValue | null>(null);

interface HomeDashboardProviderProps {
  children: ReactNode;
  initialControl?: HomeTimeControl;
}

export function HomeDashboardProvider({
  children,
  initialControl = HomeTimeControl.Blitz,
}: HomeDashboardProviderProps) {
  const value = useHomeDashboard(initialControl);

  return <HomeDashboardContext.Provider value={value}>{children}</HomeDashboardContext.Provider>;
}

export function useHomeDashboardContext(): HomeDashboardContextValue {
  const context = useContext(HomeDashboardContext);

  if (!context) {
    throw new Error('useHomeDashboardContext must be used inside HomeDashboardProvider');
  }

  return context;
}
