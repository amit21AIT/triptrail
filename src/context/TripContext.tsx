import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Trip } from '../types/trip';
import { getSavedTrips, saveTrip as saveTripToStorage, deleteTrip as deleteTripFromStorage } from '../services/storage';
import { useAuth } from './AuthContext';

interface TripContextType {
  currentTrip: Trip | null;
  userTrips: Trip[];
  activeDayIndex: number;
  setCurrentTrip: (trip: Trip | null) => void;
  setActiveDayIndex: (index: number) => void;
  loadTripById: (tripId: string) => Trip | undefined;
  saveTrip: (trip: Trip) => void;
  deleteTrip: (tripId: string) => void;
  refreshTrips: () => void;
}

const TripContext = createContext<TripContextType | undefined>(undefined);

export const TripProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const userId = currentUser?.id;

  const [userTrips, setUserTrips] = useState<Trip[]>(() => getSavedTrips(userId));
  const [currentTrip, setCurrentTripState] = useState<Trip | null>(() => {
    const trips = getSavedTrips(userId);
    return trips.length > 0 ? trips[0] : null;
  });
  const [activeDayIndex, setActiveDayIndex] = useState<number>(0);

  const refreshTrips = useCallback(() => {
    const loaded = getSavedTrips(userId);
    setUserTrips(loaded);
    if (loaded.length > 0) {
      setCurrentTripState(prev => {
        if (!prev) return loaded[0];
        const matched = loaded.find(t => t.id === prev.id);
        return matched || loaded[0];
      });
    } else {
      setCurrentTripState(null);
    }
  }, [userId]);

  // Reload trips when currentUser changes
  useEffect(() => {
    refreshTrips();
  }, [userId, refreshTrips]);

  // Listen for storage events and cross-component trip updates
  useEffect(() => {
    const handleTripsUpdated = () => {
      refreshTrips();
    };

    window.addEventListener('storage', handleTripsUpdated);
    window.addEventListener('roamcanvas_trips_updated', handleTripsUpdated);

    return () => {
      window.removeEventListener('storage', handleTripsUpdated);
      window.removeEventListener('roamcanvas_trips_updated', handleTripsUpdated);
    };
  }, [refreshTrips]);

  const setCurrentTrip = useCallback((trip: Trip | null) => {
    setCurrentTripState(trip);
    setActiveDayIndex(0);
  }, []);

  const loadTripById = useCallback((tripId: string): Trip | undefined => {
    if (!tripId) return undefined;

    // 1. Check in-memory userTrips
    const inMem = userTrips.find(t => t.id === tripId);
    if (inMem) {
      setCurrentTripState(inMem);
      return inMem;
    }

    // 2. Check current user storage
    const trips = getSavedTrips(userId);
    const found = trips.find(t => t.id === tripId);
    if (found) {
      setCurrentTripState(found);
      setUserTrips(trips);
      return found;
    }

    // 3. Fallback check guest storage
    if (userId) {
      const guestTrips = getSavedTrips('guest');
      const guestFound = guestTrips.find(t => t.id === tripId);
      if (guestFound) {
        saveTripToStorage(guestFound, userId);
        setCurrentTripState(guestFound);
        refreshTrips();
        return guestFound;
      }
    }

    return undefined;
  }, [userId, userTrips, refreshTrips]);

  const saveTrip = useCallback((trip: Trip) => {
    saveTripToStorage(trip, userId);
    setCurrentTripState(trip);
    setUserTrips(prev => {
      const copy = [...prev];
      const index = copy.findIndex(t => t.id === trip.id);
      if (index >= 0) {
        copy[index] = trip;
        return copy;
      }
      return [trip, ...copy];
    });
  }, [userId]);

  const deleteTrip = useCallback((tripId: string) => {
    deleteTripFromStorage(tripId, userId);
    setUserTrips(prev => prev.filter(t => t.id !== tripId));
    setCurrentTripState(prev => (prev?.id === tripId ? null : prev));
  }, [userId]);

  return (
    <TripContext.Provider
      value={{
        currentTrip,
        userTrips,
        activeDayIndex,
        setCurrentTrip,
        setActiveDayIndex,
        loadTripById,
        saveTrip,
        deleteTrip,
        refreshTrips
      }}
    >
      {children}
    </TripContext.Provider>
  );
};

export function useTrip(): TripContextType {
  const context = useContext(TripContext);
  if (!context) {
    throw new Error('useTrip must be used within a TripProvider');
  }
  return context;
}
