import React from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { AuthPage } from '../pages/AuthPage';
import { LandingPage } from '../pages/LandingPage';
import { PlannerPage } from '../pages/PlannerPage';
import { ItineraryPage } from '../pages/ItineraryPage';
import { ExpensesPage } from '../pages/ExpensesPage';
import { MemoriesPage } from '../pages/MemoriesPage';
import { SharedItineraryPage } from '../pages/SharedItineraryPage';
import { SharedMemoriesPage } from '../pages/SharedMemoriesPage';
import { SharedAtlasPage } from '../pages/SharedAtlasPage';
import { MyAtlasPage } from '../pages/MyAtlasPage';
import { AboutPage } from '../pages/AboutPage';
import { ContactPage } from '../pages/ContactPage';
import {
  ComparePage,
  FeatureDetailPage,
  FeaturesHubPage,
  GuideDetailPage,
  GuidesHubPage,
} from '../pages/SeoHubPages';
import { NotFoundPage } from '../pages/NotFoundPage';

const SmartShareRedirect: React.FC = () => {
  const { tripId } = useParams<{ tripId: string }>();
  if (!tripId) return <Navigate to="/" replace />;
  const clean = decodeURIComponent(tripId).trim();
  if (clean.startsWith('mem_')) {
    return <Navigate to={`/share/memories/${encodeURIComponent(clean)}`} replace />;
  }
  if (clean.startsWith('at_')) {
    return <Navigate to={`/share/atlas/${encodeURIComponent(clean)}`} replace />;
  }
  return <Navigate to={`/share/itinerary/${encodeURIComponent(clean)}`} replace />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Standalone Pages (No login required, SEO indexed & prerendered) */}
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/features" element={<FeaturesHubPage />} />
      <Route path="/features/:slug" element={<FeatureDetailPage />} />
      <Route path="/compare" element={<ComparePage />} />
      <Route path="/guides" element={<GuidesHubPage />} />
      <Route path="/guides/:slug" element={<GuideDetailPage />} />

      {/* Public Standalone Authentication Route */}
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/login" element={<Navigate to="/auth" replace />} />
      <Route path="/signup" element={<Navigate to="/auth" replace />} />

      {/* Protected Application Routes (Automatic Redirect to /auth if unauthenticated) */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <LandingPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/plan"
        element={
          <ProtectedRoute>
            <PlannerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/plan/:tripId"
        element={
          <ProtectedRoute>
            <PlannerPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/itinerary"
        element={
          <ProtectedRoute>
            <ItineraryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/itinerary/:tripId"
        element={
          <ProtectedRoute>
            <ItineraryPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/expenses"
        element={
          <ProtectedRoute>
            <ExpensesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/expenses/:tripId"
        element={
          <ProtectedRoute>
            <ExpensesPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/memories"
        element={
          <ProtectedRoute>
            <MemoriesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/memories/:tripId"
        element={
          <ProtectedRoute>
            <MemoriesPage />
          </ProtectedRoute>
        }
      />

      {/* Public Share Routes (No auth required to view public trips & atlases) */}
      <Route path="/share/itinerary/:tripId" element={<SharedItineraryPage />} />
      <Route path="/share/memories/:tripId" element={<SharedMemoriesPage />} />
      <Route path="/share/atlas/:username" element={<SharedAtlasPage />} />
      <Route path="/atlas/:username" element={<SharedAtlasPage />} />
      <Route path="/share/:tripId" element={<SmartShareRedirect />} />

      <Route
        path="/myatlas"
        element={
          <ProtectedRoute>
            <MyAtlasPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/roammap"
        element={
          <ProtectedRoute>
            <MyAtlasPage />
          </ProtectedRoute>
        }
      />

      {/* 404 Catch-All */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};
