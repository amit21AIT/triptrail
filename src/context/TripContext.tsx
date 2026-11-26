import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Trip } from '../types/trip';
import {
  getSavedTrips,
  saveTrip as saveTripToStorage,
  deleteTrip as deleteTripFromStorage,
  syncCloudTrips
} from '../services/storage';
import { api } from '../services/apiClient';
import { useAuth } from './AuthContext';

interface TripContextType {
  currentTrip: Trip | null;
  userTrips: Trip[];
  activeDayIndex: number;
  isSyncingTrips: boolean;
  setCurrentTrip: (trip: Trip | null) => void;
  setActiveDayIndex: (index: number) => void;
  loadTripById: (tripId: string) => Trip | undefined;
  ensureTripLoaded: (tripId: string) => Promise<Trip | null>;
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
  const [isSyncingTrips, setIsSyncingTrips] = useState<boolean>(false);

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

  // Reload local trips immediately and sync cloud trips whenever userId changes
  useEffect(() => {
    refreshTrips();
    if (!userId || userId === 'guest') {
      setIsSyncingTrips(false);
      return;
    }

    let cancelled = false;
    setIsSyncingTrips(true);
    syncCloudTrips(userId)
      .then(synced => {
        if (cancelled) return;
        setUserTrips(synced);
        setCurrentTripState(prev => {
          if (synced.length === 0) return null;
          if (!prev) return synced[0];
          return synced.find(t => t.id === prev.id) || synced[0];
        });
      })
      .finally(() => {
        if (!cancelled) setIsSyncingTrips(false);
      });

    return () => {
      cancelled = true;
    };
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

  const ensureTripLoaded = useCallback(async (tripId: string): Promise<Trip | null> => {
    if (!tripId) return null;
    const localFound = loadTripById(tripId);
    if (localFound) return localFound;

    if (userId && userId !== 'guest') {
      const res = await api.getTrip(tripId);
      if (res.success && res.data?.trip) {
        const fetchedTrip = res.data.trip as Trip;
        saveTripToStorage(fetchedTrip, userId);
        setCurrentTripState(fetchedTrip);
        refreshTrips();
        return fetchedTrip;
      }
    }
    return null;
  }, [loadTripById, userId, refreshTrips]);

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
        isSyncingTrips,
        setCurrentTrip,
        setActiveDayIndex,
        loadTripById,
        ensureTripLoaded,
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
