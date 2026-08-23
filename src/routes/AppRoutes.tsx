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
import { NotFoundPage } from '../pages/NotFoundPage';

const SmartShareRedirect: React.FC = () => {
  const { tripId } = useParams<{ tripId: string }>();
  return <Navigate to={`/share/itinerary/${tripId}`} replace />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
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

      <Route
        path="/share/itinerary/:tripId"
        element={
          <ProtectedRoute>
            <SharedItineraryPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/share/memories/:tripId"
        element={
          <ProtectedRoute>
            <SharedMemoriesPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/share/atlas/:username"
        element={
          <ProtectedRoute>
            <SharedAtlasPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/atlas/:username"
        element={
          <ProtectedRoute>
            <SharedAtlasPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/share/:tripId"
        element={
          <ProtectedRoute>
            <SmartShareRedirect />
          </ProtectedRoute>
        }
      />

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
