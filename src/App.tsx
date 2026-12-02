import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { getActiveGoogleClientId } from './services/googleAuth';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { TripProvider } from './context/TripContext';
import { ToastProvider } from './components/Toast';
import { TourProvider } from './context/TourContext';
import { GuidedTourOverlay } from './components/common/GuidedTourOverlay';
import { ProductAnalytics } from './components/ProductAnalytics';
import { AppRoutes } from './routes/AppRoutes';

export const App: React.FC = () => {
  const googleClientId = getActiveGoogleClientId();

  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <BrowserRouter>
        <ThemeProvider>
          <AuthProvider>
            <TripProvider>
              <ToastProvider>
                <TourProvider>
                  <ProductAnalytics />
                  <AppRoutes />
                  <GuidedTourOverlay />
                </TourProvider>
              </ToastProvider>
            </TripProvider>
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </GoogleOAuthProvider>
  );
};

export default App;
