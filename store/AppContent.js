import React, { createContext, useContext, useState } from 'react';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState('Русский');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const login = (rawLogin) => {
    const cleanLogin = rawLogin.trim() || 'guest';
    setUser({
      login: cleanLogin,
      createdAt: new Date().toLocaleString('ru-RU'),
    });
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        language,
        setLanguage,
        notificationsEnabled,
        setNotificationsEnabled,
        login,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp должен вызываться внутри AppProvider');
  }
  return ctx;
}
