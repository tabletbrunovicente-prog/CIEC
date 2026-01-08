import React, { createContext, useContext, useEffect, useState } from 'react';
import { DataService } from '../services/dataService';
import { User, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (user: User) => void;
  logout: () => void;
  refreshSession: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  login: () => {},
  logout: () => {},
  refreshSession: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // 1. Seed Root User
    DataService.seedRootUser();
    
    // 2. Check for active session
    const storedUser = localStorage.getItem('ferrovia_current_session');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      // Verify if user is still valid/active in DB
      // Fix: Using EMAIL instead of email
      const dbUser = DataService.getUserByEmail(parsedUser.EMAIL);
      // Fix: Using ID_USUARIO instead of id
      if (dbUser && dbUser.ID_USUARIO === parsedUser.ID_USUARIO) {
          setUser(dbUser);
      } else {
          localStorage.removeItem('ferrovia_current_session');
      }
    }
  }, []);

  const login = (userData: User) => {
    localStorage.setItem('ferrovia_current_session', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('ferrovia_current_session');
    setUser(null);
  };

  const refreshSession = () => {
     if (user) {
         // Fix: Using EMAIL instead of email
         const updated = DataService.getUserByEmail(user.EMAIL);
         if (updated) {
             setUser(updated);
             localStorage.setItem('ferrovia_current_session', JSON.stringify(updated));
         }
     }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, refreshSession }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);