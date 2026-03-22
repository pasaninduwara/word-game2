'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { TelegramUser } from '@/types/game';

// Type for Telegram WebApp
interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  close: () => void;
  showPopup: (params: unknown, callback?: (buttonId: string) => void) => void;
  showAlert: (message: string, callback?: () => void) => void;
  showConfirm: (message: string, callback?: (result: boolean) => void) => void;
  onEvent: (event: string, callback: () => void) => void;
  initData: string;
  initDataUnsafe: {
    user?: {
      id: number;
      first_name?: string;
      last_name?: string;
      username?: string;
      language_code?: string;
      photo_url?: string;
    };
    query_id?: string;
    start_param?: string;
  };
  themeParams: Record<string, string>;
  colorScheme: 'light' | 'dark';
  platform: string;
  version: string;
  isExpanded: boolean;
  HapticFeedback: {
    impactOccurred: (style: string) => void;
    notificationOccurred: (type: string) => void;
    selectionChanged: () => void;
  };
  MainButton: unknown;
  BackButton: unknown;
}

interface TelegramContextType {
  user: TelegramUser | null;
  isReady: boolean;
  themeParams: Record<string, string>;
  colorScheme: 'light' | 'dark';
  initData: string;
  queryId: string | null;
  startParam: string | null;
  platform: string;
  version: string;
  isExpanded: boolean;
  expand: () => void;
  close: () => void;
  showPopup: (params: { title?: string; message: string; buttons?: unknown[] }) => Promise<string>;
  showAlert: (message: string) => Promise<void>;
  showConfirm: (message: string) => Promise<boolean>;
  haptic: {
    impactOccurred: (style: string) => void;
    notificationOccurred: (type: string) => void;
    selectionChanged: () => void;
    impact: (style: string) => void;
    notification: (type: string) => void;
  };
  mainButton: unknown;
  backButton: unknown;
}

const TelegramContext = createContext<TelegramContextType | null>(null);

// Default theme params for non-Telegram environment
const defaultThemeParams: Record<string, string> = {
  bg_color: '#ffffff',
  text_color: '#000000',
  hint_color: '#999999',
  link_color: '#2481cc',
  button_color: '#2481cc',
  button_text_color: '#ffffff',
  secondary_bg_color: '#f1f1f1',
};

const darkThemeParams: Record<string, string> = {
  bg_color: '#1e1e1e',
  text_color: '#ffffff',
  hint_color: '#7c7c7c',
  link_color: '#64b5ef',
  button_color: '#64b5ef',
  button_text_color: '#ffffff',
  secondary_bg_color: '#2b2b2b',
};

export function TelegramProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<TelegramUser | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [themeParams, setThemeParams] = useState<Record<string, string>>(defaultThemeParams);
  const [colorScheme, setColorScheme] = useState<'light' | 'dark'>('light');
  const [webAppData, setWebAppData] = useState<{
    initData: string;
    queryId: string | null;
    startParam: string | null;
    platform: string;
    version: string;
    isExpanded: boolean;
    mainButton: unknown;
    backButton: unknown;
  }>({
    initData: '',
    queryId: null,
    startParam: null,
    platform: 'unknown',
    version: '6.0',
    isExpanded: true,
    mainButton: null,
    backButton: null,
  });

  const [webApp, setWebApp] = useState<TelegramWebApp | null>(null);

  useEffect(() => {
    // Dynamic import of Telegram SDK (client-side only)
    const initTelegram = async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const WebAppModule = require('@twa-dev/sdk');
        const tgWebApp = WebAppModule.default as TelegramWebApp;
        setWebApp(tgWebApp);

        // Initialize Telegram WebApp
        tgWebApp.ready();
        tgWebApp.expand();

        // Get user info
        const initDataUnsafe = tgWebApp.initDataUnsafe;
        
        const telegramUser: TelegramUser = initDataUnsafe?.user ? {
          id: initDataUnsafe.user.id,
          first_name: initDataUnsafe.user.first_name || 'Player',
          last_name: initDataUnsafe.user.last_name,
          username: initDataUnsafe.user.username,
          language_code: initDataUnsafe.user.language_code,
          photo_url: initDataUnsafe.user.photo_url,
        } : {
          // Fallback for development/testing
          id: Math.floor(Math.random() * 1000000) + 1000000,
          first_name: 'Player',
          username: `player_${Math.floor(Math.random() * 1000)}`,
          language_code: 'en',
        };

        setUser(telegramUser);
        setThemeParams(tgWebApp.themeParams || defaultThemeParams);
        setColorScheme(tgWebApp.colorScheme || 'light');
        setWebAppData({
          initData: tgWebApp.initData || '',
          queryId: tgWebApp.initDataUnsafe?.query_id || null,
          startParam: tgWebApp.initDataUnsafe?.start_param || null,
          platform: tgWebApp.platform || 'unknown',
          version: tgWebApp.version || '6.0',
          isExpanded: tgWebApp.isExpanded ?? true,
          mainButton: tgWebApp.MainButton || null,
          backButton: tgWebApp.BackButton || null,
        });
        setIsReady(true);

        // Set up theme change listener
        tgWebApp.onEvent('themeChanged', () => {
          setThemeParams(tgWebApp.themeParams || defaultThemeParams);
          setColorScheme(tgWebApp.colorScheme || 'light');
        });
      } catch {
        // Running outside Telegram (development/testing)
        console.log('Telegram SDK not available, using development mode');
        
        const devUser: TelegramUser = {
          id: Math.floor(Math.random() * 1000000) + 1000000,
          first_name: 'Dev',
          last_name: 'Player',
          username: `dev_player_${Math.floor(Math.random() * 1000)}`,
          language_code: 'en',
        };

        // Check system preference for dark mode
        const prefersDark = typeof window !== 'undefined' && 
          window.matchMedia('(prefers-color-scheme: dark)').matches;
        
        setUser(devUser);
        setThemeParams(prefersDark ? darkThemeParams : defaultThemeParams);
        setColorScheme(prefersDark ? 'dark' : 'light');
        setIsReady(true);

        // Listen for system theme changes
        if (typeof window !== 'undefined') {
          const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
          const handleChange = (e: MediaQueryListEvent) => {
            setColorScheme(e.matches ? 'dark' : 'light');
            setThemeParams(e.matches ? darkThemeParams : defaultThemeParams);
          };
          mediaQuery.addEventListener('change', handleChange);
        }
      }
    };

    initTelegram();
  }, []);

  const expand = useCallback(() => {
    webApp?.expand();
  }, [webApp]);

  const close = useCallback(() => {
    webApp?.close();
  }, [webApp]);

  const showPopup = useCallback((params: { title?: string; message: string; buttons?: unknown[] }) => {
    return new Promise<string>((resolve, reject) => {
      if (webApp) {
        webApp.showPopup(params, (buttonId: string) => {
          if (buttonId) {
            resolve(buttonId);
          } else {
            reject(new Error('Popup closed'));
          }
        });
      } else {
        // Fallback for development
        const result = window.confirm(params.message);
        resolve(result ? 'ok' : 'cancel');
      }
    });
  }, [webApp]);

  const showAlert = useCallback((message: string) => {
    return new Promise<void>((resolve) => {
      if (webApp) {
        webApp.showAlert(message, resolve);
      } else {
        // Fallback for development
        window.alert(message);
        resolve();
      }
    });
  }, [webApp]);

  const showConfirm = useCallback((message: string) => {
    return new Promise<boolean>((resolve) => {
      if (webApp) {
        webApp.showConfirm(message, resolve);
      } else {
        // Fallback for development
        resolve(window.confirm(message));
      }
    });
  }, [webApp]);

  // Haptic feedback wrapper
  const haptic = {
    impactOccurred: (style: string) => {
      webApp?.HapticFeedback?.impactOccurred(style);
    },
    notificationOccurred: (type: string) => {
      webApp?.HapticFeedback?.notificationOccurred(type);
    },
    selectionChanged: () => {
      webApp?.HapticFeedback?.selectionChanged();
    },
    impact: (style: string = 'medium') => {
      webApp?.HapticFeedback?.impactOccurred(style);
    },
    notification: (type: string = 'success') => {
      webApp?.HapticFeedback?.notificationOccurred(type);
    },
  };

  const value: TelegramContextType = {
    user,
    isReady,
    themeParams,
    colorScheme,
    initData: webAppData.initData,
    queryId: webAppData.queryId,
    startParam: webAppData.startParam,
    platform: webAppData.platform,
    version: webAppData.version,
    isExpanded: webAppData.isExpanded,
    expand,
    close,
    showPopup,
    showAlert,
    showConfirm,
    haptic,
    mainButton: webAppData.mainButton,
    backButton: webAppData.backButton,
  };

  return (
    <TelegramContext.Provider value={value}>
      {children}
    </TelegramContext.Provider>
  );
}

export function useTelegram() {
  const context = useContext(TelegramContext);
  if (!context) {
    throw new Error('useTelegram must be used within a TelegramProvider');
  }
  return context;
}

// Hook for theme colors
export function useThemeColors() {
  const { themeParams, colorScheme } = useTelegram();
  
  return {
    backgroundColor: themeParams.bg_color || (colorScheme === 'dark' ? '#1c1c1e' : '#ffffff'),
    textColor: themeParams.text_color || (colorScheme === 'dark' ? '#ffffff' : '#000000'),
    hintColor: themeParams.hint_color || '#8e8e93',
    linkColor: themeParams.link_color || '#007aff',
    buttonColor: themeParams.button_color || '#007aff',
    buttonTextColor: themeParams.button_text_color || '#ffffff',
    secondaryBackgroundColor: themeParams.secondary_bg_color || (colorScheme === 'dark' ? '#2c2c2e' : '#f2f2f7'),
    accentColor: themeParams.button_color || '#007aff',
    destructiveColor: '#ff3b30',
    colorScheme,
  };
}
