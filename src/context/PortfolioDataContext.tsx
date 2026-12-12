import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { defaultPortfolioData } from "../data/defaults";
import { fetchPublicPortfolio, isSupabaseConfigured } from "../lib/supabase";
import { PortfolioSnapshot } from "../types/cms";

interface PortfolioContextValue {
  data: PortfolioSnapshot;
  setLocalData: Dispatch<SetStateAction<PortfolioSnapshot>>;
  loading: boolean;
  error: string | null;
  isSupabaseConfigured: boolean;
  refresh: () => Promise<void>;
}

const PortfolioDataContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioDataProvider({ children }: { children: ReactNode }) {
  const [data, setLocalData] = useState<PortfolioSnapshot>(defaultPortfolioData);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const snapshot = await fetchPublicPortfolio();
      setLocalData(snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load portfolio data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <PortfolioDataContext.Provider
      value={{
        data,
        setLocalData,
        loading,
        error,
        isSupabaseConfigured,
        refresh,
      }}
    >
      {children}
    </PortfolioDataContext.Provider>
  );
}

export function usePortfolioData(): PortfolioContextValue {
  const ctx = useContext(PortfolioDataContext);
  if (!ctx) {
    throw new Error("usePortfolioData must be used inside PortfolioDataProvider.");
  }
  return ctx;
}
