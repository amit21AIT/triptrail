import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import confetti from 'canvas-confetti';
import {
  Globe,
  Home,
  Search,
  CheckCircle2,
  Bookmark,
  Trash2,
  X,
  ArrowRight,
  ArrowLeft,
  Loader2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Pipette,
  Share2
} from 'lucide-react';
import type { TrackedCountry, TrackedState, TravelTrackerStats } from '../types/travelTracker';
import {
  SOLID_VISITED_PALETTES,
  LIGHT_BUCKET_PALETTES,
  getHomeCountryConfig,
  ALL_WORLD_COUNTRIES,
  resolveCountryMeta,
  getTrackedCountries,
  saveAllTrackedCountries,
  saveTrackedCountry,
  deleteTrackedCountry,
  getTrackedStates,
  saveTrackedState,
  deleteTrackedState,
  getUserHomeCountry,
  calculateTrackerStats,
  syncTrackedCountriesToBackend
} from '../services/travelTrackerStorage';
import { api } from '../services/apiClient';
import { syncAtlasToPublicRegistry } from '../services/atlasShareService';
import { ShareAtlasModal } from './ShareAtlasModal';
import { useToast } from './Toast';

export interface MyAtlasProps {
  userId?: string;
  homeCountry?: string;
  theme?: 'dark' | 'light';
  onPlanTripToCountry?: (countryName: string) => void;
  onBackToLanding?: () => void;
}

export const MyAtlas: React.FC<MyAtlasProps> = ({
  userId,
  homeCountry,
  theme = 'dark',
  onBackToLanding
}) => {
  // Sub-Navigation: 'world' vs 'home'
  const [activeSubNav, setActiveSubNav] = useState<'world' | 'home'>('world');
  const [homeCountryCode, setHomeCountryCode] = useState<string>(() => homeCountry || getUserHomeCountry(userId));

  useEffect(() => {
    if (homeCountry) {
      setHomeCountryCode(homeCountry);
    }
  }, [homeCountry]);

  // Data states
  const [trackedCountries, setTrackedCountries] = useState<TrackedCountry[]>([]);
  const [trackedStates, setTrackedStates] = useState<TrackedState[]>([]);
  const [stats, setStats] = useState<TravelTrackerStats | null>(null);

  // GeoJSON data caches
  const [worldGeoJson, setWorldGeoJson] = useState<any>(null);
  const [homeGeoJson, setHomeGeoJson] = useState<any>(null);
  const [isLoadingGeo, setIsLoadingGeo] = useState(true);

  // Search states
  const [searchQuery, setSearchQuery] = useState('');

  // Modal / Drawer State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [activeCountry, setActiveCountry] = useState<Partial<TrackedCountry> | null>(null);
  const [activeState, setActiveState] = useState<Partial<TrackedState> | null>(null);

  // Leaflet Map Refs
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const toast = useToast();

  // Load tracked countries & states on mount
  useEffect(() => {
    const loadedCountries = getTrackedCountries(userId);
    setTrackedCountries(loadedCountries);
    setStats(calculateTrackerStats(loadedCountries));

    const loadedStates = getTrackedStates(homeCountryCode, userId);
    setTrackedStates(loadedStates);

    if (userId && userId !== 'guest') {
      api.getTrackedCountries().then(res => {
        if (res.success && res.data?.countries && res.data.countries.length > 0) {
          const mapped: TrackedCountry[] = res.data.countries.map((c: any) => {
            const meta = resolveCountryMeta(c.countryName || c.countryCode, c.countryCode);
            const isBucket = c.status === 'bucketlist' || c.status === 'bucket_list';
            return {
              countryCode: meta.countryCode,
              countryName: c.countryName || meta.countryName,
              flag: c.flagEmoji || meta.flag || '🏳️',
              continent: c.continent || meta.continent,
              status: isBucket ? 'bucket_list' : 'visited',
              color: c.color || (isBucket ? '#38bdf8' : '#ff6b4a'),
              coordinates: meta.coordinates,
              yearVisited: c.visitedYear || undefined,
              notes: c.notes || undefined,
              updatedAt: c.updatedAt || new Date().toISOString()
            };
          });
          setTrackedCountries(prev => {
            const merged = [...prev];
            for (const item of mapped) {
              const idx = merged.findIndex(m => m.countryCode.toUpperCase() === item.countryCode.toUpperCase());
              if (idx === -1) {
                merged.push(item);
              } else {
                const localTime = merged[idx].updatedAt ? new Date(merged[idx].updatedAt!).getTime() : 0;
                const cloudTime = item.updatedAt ? new Date(item.updatedAt).getTime() : 0;
                if (cloudTime >= localTime) {
                  merged[idx] = { ...merged[idx], ...item };
                }
              }
            }
            saveAllTrackedCountries(merged, userId);
            return merged;
          });
        } else if (loadedCountries.length > 0) {
          // Push existing local countries to backend
          void syncTrackedCountriesToBackend(userId);
        }
      }).catch(() => {});
    }
  }, [userId, homeCountryCode]);

  // Recalculate stats when trackedCountries change
  useEffect(() => {
    setStats(calculateTrackerStats(trackedCountries));
  }, [trackedCountries]);

  // Fetch World GeoJSON (clean outline dataset)
  useEffect(() => {
    fetch('/geo/world-countries-clean.json')
      .then(res => res.json())
      .then(data => {
        setWorldGeoJson(data);
        setIsLoadingGeo(false);
      })
      .catch(err => {
        console.error('Failed to load world geojson:', err);
        setIsLoadingGeo(false);
      });
  }, []);

  // Fetch Home Country States GeoJSON
  useEffect(() => {
    const homeConfig = getHomeCountryConfig(homeCountryCode);
    fetch(homeConfig.file)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        return res.json();
      })
      .then(data => {
        if (homeConfig.isStateLevel) {
          setHomeGeoJson(data);
        } else {
          const countryFeature = data.features?.find((f: any) => {
            const p = f.properties || {};
            const name = (p.name || p.ADMIN || p.NAME || '').toLowerCase();
            const iso = (p.iso_a2 || p.id || '').toUpperCase();
            return iso === homeConfig.code || name === homeConfig.name.toLowerCase();
          });
          setHomeGeoJson(countryFeature ? { type: 'FeatureCollection', features: [countryFeature] } : data);
        }
      })
      .catch(err => {
        console.error('Failed to load home geojson:', err);
        // Fallback to world countries clean if state file fails
        if (worldGeoJson) {
          const countryFeature = worldGeoJson.features?.find((f: any) => {
            const p = f.properties || {};
            const name = (p.name || p.ADMIN || p.NAME || '').toLowerCase();
            const iso = (p.iso_a2 || p.id || '').toUpperCase();
            return iso === homeConfig.code || name === homeConfig.name.toLowerCase();
          });
          if (countryFeature) {
            setHomeGeoJson({ type: 'FeatureCollection', features: [countryFeature] });
          }
        }
      });
  }, [homeCountryCode, worldGeoJson]);

  // Helpers to extract State/Province name and code from diverse GeoJSON formats (US, India, Natural Earth, etc.)
  const getFeatureStateName = (feature: any): string => {
    const p = feature?.properties || {};
    return (
      p.name ||
      p.NAME_1 ||
      p.name_en ||
      p.NAME ||
      p.ST_NM ||
      p.state ||
      p.STATE_NAME ||
      p.ADMIN ||
      p.NAME_EN ||
      'State'
    );
  };

  const getFeatureStateCode = (feature: any): string => {
    const p = feature?.properties || {};
    return (
      p.code ||
      p.iso_3166_2 ||
      p.STATE ||
      p.id ||
      (p.ID_1 !== undefined ? String(p.ID_1) : '') ||
      p.iso_a2 ||
      ''
    );
  };

  // Helper to match GeoJSON feature name to tracked country
  const getCountryMatch = (feature: any): TrackedCountry | undefined => {
    const props = feature.properties || {};
    const featureName = (props.name || props.ADMIN || props.NAME || props.NAME_EN || '').toLowerCase().trim();
    const rawCode = (props.iso_a2 || props.ISO_A2 || props.id || '').toUpperCase().trim();
    const featureCode = rawCode && rawCode !== '-99' && /^[A-Z]{2,3}$/.test(rawCode) ? rawCode : '';

    const GEO_NAME_TO_ISO: Record<string, string> = {
      'united states of america': 'US',
      'usa': 'US',
      'united republic of tanzania': 'TZ',
      'democratic republic of the congo': 'CD',
      'republic of the congo': 'CG',
      'czechia': 'CZ',
      'russian federation': 'RU',
      'ivory coast': 'CI',
      "côte d'ivoire": 'CI',
      'republic of serbia': 'RS',
      'the bahamas': 'BS',
      'eswatini': 'SZ',
      'swaziland': 'SZ',
      'timor-leste': 'TL',
      'east timor': 'TL'
    };
    const fallbackIso = GEO_NAME_TO_ISO[featureName] || '';

    return trackedCountries.find(c => {
      const cName = c.countryName.toLowerCase().trim();
      const cCode = c.countryCode.toUpperCase().trim();
      return (
        (featureCode && cCode === featureCode) ||
        (fallbackIso && cCode === fallbackIso) ||
        (Boolean(featureName) && cName === featureName)
      );
    });
  };

  // Helper to match GeoJSON feature name to tracked state
  const getStateMatch = (feature: any): TrackedState | undefined => {
    const stateName = getFeatureStateName(feature).toLowerCase().trim();
    const stateCode = getFeatureStateCode(feature).toUpperCase().trim();
    const p = feature?.properties || {};
    const varNames = (p.VARNAME_1 || '')
      .toLowerCase()
      .split('|')
      .map((v: string) => v.trim())
      .filter(Boolean);
    const regionName = (p.region || '').toLowerCase().trim();

    return trackedStates.find(s => {
      const sName = s.stateName.toLowerCase().trim();
      const sCode = s.stateCode ? s.stateCode.toUpperCase().trim() : '';
      return (
        sName === stateName ||
        (stateCode && sCode === stateCode) ||
        (regionName && sName === regionName) ||
        varNames.includes(sName) ||
        (stateName.length > 3 && sName.length > 3 && (stateName.includes(sName) || sName.includes(stateName)))
      );
    });
  };

  // Initialize or re-render Vector Map on activeSubNav change
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [25, 0],
        zoom: 2,
        minZoom: 1.8,
        maxZoom: 8,
        zoomControl: false,
        attributionControl: false,
        maxBounds: [[-85, -180], [85, 180]],
        maxBoundsViscosity: 0.8
      });

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;

      const resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    const map = mapInstanceRef.current;
    if (!map) return;

    // Remove existing GeoJSON layer and markers
    if (geoLayerRef.current) {
      map.removeLayer(geoLayerRef.current);
      geoLayerRef.current = null;
    }
    if (markersLayerRef.current) {
      markersLayerRef.current.clearLayers();
    }

    const isDarkMode = theme === 'dark';
    const defaultFill = isDarkMode ? '#111827' : '#ffffff';
    const defaultStroke = isDarkMode ? '#475569' : '#cbd5e1';
    const hoverFill = isDarkMode ? '#1e293b' : '#e2e8f0';

    // Helper to ensure diagonal striped patterns in Leaflet SVG container
    const ensurePatterns = () => {
      try {
        const svg = map.getContainer().querySelector('svg');
        if (!svg) return;
        let defs = svg.querySelector('defs#myatlas-striped-defs') as SVGDefsElement | null;
        if (!defs) {
          defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
          defs.setAttribute('id', 'myatlas-striped-defs');
          svg.insertBefore(defs, svg.firstChild);
        }
        const colors = [
          ...SOLID_VISITED_PALETTES.map(p => p.hex),
          ...LIGHT_BUCKET_PALETTES.map(p => p.hex),
          '#38bdf8', '#ff6b4a', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#6366f1', '#14b8a6', '#e11d48'
        ];
        colors.forEach(hex => {
          const cleanId = `stripe-${hex.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`;
          if (!defs!.querySelector(`#${cleanId}`)) {
            const pattern = document.createElementNS('http://www.w3.org/2000/svg', 'pattern');
            pattern.setAttribute('id', cleanId);
            pattern.setAttribute('width', '8');
            pattern.setAttribute('height', '8');
            pattern.setAttribute('patternTransform', 'rotate(45 0 0)');
            pattern.setAttribute('patternUnits', 'userSpaceOnUse');

            const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            bg.setAttribute('width', '8');
            bg.setAttribute('height', '8');
            bg.setAttribute('fill', hex);
            bg.setAttribute('fill-opacity', '0.22');
            pattern.appendChild(bg);

            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', '0');
            line.setAttribute('y1', '0');
            line.setAttribute('x2', '0');
            line.setAttribute('y2', '8');
            line.setAttribute('stroke', hex);
            line.setAttribute('stroke-width', '2.5');
            line.setAttribute('stroke-opacity', '0.9');
            pattern.appendChild(line);

            defs!.appendChild(pattern);
          }
        });
      } catch {
        // Safe fallback
      }
    };

    const getStripedFill = (colorHex: string) => {
      try {
        const svg = map.getContainer().querySelector('svg');
        if (svg) {
          let defs = svg.querySelector('defs#myatlas-striped-defs') as SVGDefsElement | null;
          if (!defs) {
            defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
            defs.setAttribute('id', 'myatlas-striped-defs');
            svg.insertBefore(defs, svg.firstChild);
          }
          const cleanId = `stripe-${(colorHex || '#38bdf8').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`;
          if (!defs.querySelector(`#${cleanId}`)) {
            const pattern = document.createElementNS('http://www.w3.org/2000/svg', 'pattern');
            pattern.setAttribute('id', cleanId);
            pattern.setAttribute('width', '8');
            pattern.setAttribute('height', '8');
            pattern.setAttribute('patternTransform', 'rotate(45 0 0)');
            pattern.setAttribute('patternUnits', 'userSpaceOnUse');

            const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            bg.setAttribute('width', '8');
            bg.setAttribute('height', '8');
            bg.setAttribute('fill', colorHex);
            bg.setAttribute('fill-opacity', '0.22');
            pattern.appendChild(bg);

            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', '0');
            line.setAttribute('y1', '0');
            line.setAttribute('x2', '0');
            line.setAttribute('y2', '8');
            line.setAttribute('stroke', colorHex);
            line.setAttribute('stroke-width', '2.5');
            line.setAttribute('stroke-opacity', '0.9');
            pattern.appendChild(line);

            defs.appendChild(pattern);
          }
        }
      } catch {
        // Safe fallback
      }
      const cleanId = `stripe-${(colorHex || '#38bdf8').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`;
      return `url(#${cleanId})`;
    };

    ensurePatterns();

    // 1. RENDER WORLD MAP
    if (activeSubNav === 'world' && worldGeoJson) {
      map.setView([25, 0], 2);

      const geoLayer = L.geoJSON(worldGeoJson, {
        style: (feature: any) => {
          const tracked = getCountryMatch(feature);
          const isVisited = tracked?.status === 'visited';
          const isBucket = tracked?.status === 'bucket_list';

          return {
            fillColor: isVisited ? tracked.color : isBucket ? getStripedFill(tracked?.color || '#38bdf8') : defaultFill,
            fillOpacity: isVisited ? 0.95 : isBucket ? 1 : 1,
            color: defaultStroke,
            weight: isDarkMode ? 1.2 : 0.9,
            opacity: 1
          };
        },
        onEachFeature: (feature: any, layer: L.Layer) => {
          const props = feature.properties || {};
          const countryName = props.name || props.ADMIN || props.NAME || 'Country';
          const tracked = getCountryMatch(feature);
          const isVisited = tracked?.status === 'visited';
          const isBucket = tracked?.status === 'bucket_list';

          // Sleek animated popup tooltip on hover
          (layer as any).bindTooltip(`
            <div class="roammap-tooltip-content">
              <span class="tooltip-name">${tracked?.countryName || countryName}</span>
              ${isVisited ? '<span class="tooltip-badge visited">Visited</span>' : isBucket ? '<span class="tooltip-badge bucket">Bucket List</span>' : ''}
            </div>
          `, {
            sticky: true,
            direction: 'auto',
            className: 'roammap-custom-leaflet-tooltip',
            opacity: 1
          });

          layer.on({
            mouseover: (e: L.LeafletMouseEvent) => {
              const target = e.target;
              target.setStyle({
                fillColor: isVisited ? tracked?.color : isBucket ? getStripedFill(tracked?.color || '#38bdf8') : hoverFill,
                fillOpacity: 1,
                weight: 1.8,
                color: isDarkMode ? '#94a3b8' : '#64748b'
              });
              if (!isVisited) {
                try {
                  target.bringToFront();
                } catch {
                  // Safe fallback
                }
              }
            },
            mouseout: (e: L.LeafletMouseEvent) => {
              const target = e.target;
              target.setStyle({
                fillColor: isVisited ? tracked?.color : isBucket ? getStripedFill(tracked?.color || '#38bdf8') : defaultFill,
                fillOpacity: isVisited ? 0.95 : isBucket ? 1 : 1,
                color: defaultStroke,
                weight: isDarkMode ? 1.2 : 0.9
              });
            },
            click: () => {
              const rawIso = (props.iso_a2 || props.ISO_A2 || '').toUpperCase().trim();
              const validIso = rawIso && rawIso !== '-99' && /^[A-Z]{2}$/.test(rawIso) ? rawIso : undefined;
              handleOpenCountryDrawer(countryName, tracked, validIso);
            }
          });
        }
      }).addTo(map);

      geoLayerRef.current = geoLayer;
    }

    // 2. RENDER HOME COUNTRY STATES MAP
    if (activeSubNav === 'home' && homeGeoJson) {
      const homeConfig = getHomeCountryConfig(homeCountryCode);

      const geoLayer = L.geoJSON(homeGeoJson, {
        style: (feature: any) => {
          const tracked = getStateMatch(feature);
          const isVisited = tracked?.status === 'visited';
          const isBucket = tracked?.status === 'bucket_list';

          return {
            fillColor: isVisited ? tracked.color : isBucket ? getStripedFill(tracked?.color || '#38bdf8') : defaultFill,
            fillOpacity: isVisited ? 0.95 : isBucket ? 1 : 1,
            color: defaultStroke,
            weight: isDarkMode ? 1.3 : 1,
            opacity: 1
          };
        },
        onEachFeature: (feature: any, layer: L.Layer) => {
          const stateName = getFeatureStateName(feature);
          const stateCode = getFeatureStateCode(feature);
          const tracked = getStateMatch(feature);
          const isVisited = tracked?.status === 'visited';
          const isBucket = tracked?.status === 'bucket_list';

          // Sleek animated popup tooltip on hover
          (layer as any).bindTooltip(`
            <div class="roammap-tooltip-content">
              <span class="tooltip-name">${stateName}</span>
              ${isVisited ? '<span class="tooltip-badge visited">Visited</span>' : isBucket ? '<span class="tooltip-badge bucket">Bucket List</span>' : ''}
            </div>
          `, {
            sticky: true,
            direction: 'auto',
            className: 'roammap-custom-leaflet-tooltip',
            opacity: 1
          });

          layer.on({
            mouseover: (e: L.LeafletMouseEvent) => {
              const target = e.target;
              target.setStyle({
                fillColor: isVisited ? tracked?.color : isBucket ? getStripedFill(tracked?.color || '#38bdf8') : hoverFill,
                fillOpacity: 1,
                weight: 1.8,
                color: isDarkMode ? '#94a3b8' : '#64748b'
              });
              if (!isVisited) {
                try {
                  target.bringToFront();
                } catch {
                  // Safe fallback
                }
              }
            },
            mouseout: (e: L.LeafletMouseEvent) => {
              const target = e.target;
              target.setStyle({
                fillColor: isVisited ? tracked?.color : isBucket ? getStripedFill(tracked?.color || '#38bdf8') : defaultFill,
                fillOpacity: isVisited ? 0.95 : isBucket ? 1 : 1,
                color: defaultStroke,
                weight: isDarkMode ? 1.3 : 1
              });
            },
            click: () => {
              handleOpenStateDrawer(stateName, stateCode, tracked);
            }
          });
        }
      }).addTo(map);

      geoLayerRef.current = geoLayer;

      // Automatically frame and fit map bounds to home country
      try {
        const bounds = geoLayer.getBounds();
        if (bounds && bounds.isValid()) {
          map.fitBounds(bounds, { padding: [30, 30], maxZoom: 6 });
        } else {
          map.setView(homeConfig.center, homeConfig.zoom);
        }
      } catch {
        map.setView(homeConfig.center, homeConfig.zoom);
      }
    }
  }, [activeSubNav, worldGeoJson, homeGeoJson, homeCountryCode, trackedCountries, trackedStates, theme]);

  // Open Drawer for Country
  const handleOpenCountryDrawer = (countryName: string, existing?: TrackedCountry, featureIsoCode?: string) => {
    const meta = resolveCountryMeta(countryName, featureIsoCode);
    const currentYear = new Date().getFullYear();
    const initialColor = existing ? existing.color : SOLID_VISITED_PALETTES[0].hex;

    if (existing) {
      setActiveCountry({
        ...existing,
        flag: existing.flag || meta.flag,
        continent: existing.continent || meta.continent,
        yearVisited: existing.status === 'bucket_list' ? Math.max(currentYear, existing.yearVisited || currentYear) : (existing.yearVisited || currentYear)
      });
    } else {
      setActiveCountry({
        countryCode: meta.countryCode,
        countryName: meta.countryName,
        flag: meta.flag || '📍',
        continent: meta.continent,
        status: 'visited',
        color: initialColor,
        coordinates: meta.coordinates,
        yearVisited: currentYear,
        rating: 5,
        notes: ''
      });
    }
    setActiveState(null);
    setIsEditModalOpen(true);
  };

  // Open Drawer for State
  const handleOpenStateDrawer = (stateName: string, stateCode: string, existing?: TrackedState) => {
    const currentYear = new Date().getFullYear();
    const initialColor = existing ? existing.color : SOLID_VISITED_PALETTES[0].hex;

    if (existing) {
      setActiveState({
        ...existing,
        yearVisited: existing.status === 'bucket_list' ? Math.max(currentYear, existing.yearVisited || currentYear) : (existing.yearVisited || currentYear)
      });
    } else {
      setActiveState({
        countryCode: homeCountryCode,
        stateCode: stateCode || stateName.slice(0, 2).toUpperCase(),
        stateName,
        status: 'visited',
        color: initialColor,
        yearVisited: currentYear,
        rating: 5,
        notes: ''
      });
    }
    setActiveCountry(null);
    setIsEditModalOpen(true);
  };

  // Save Country
  const handleSaveCountry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCountry || !activeCountry.countryCode || !activeCountry.countryName) return;

    const currentYear = new Date().getFullYear();
    const targetStatus = activeCountry.status || 'visited';
    const rawVal = activeCountry.yearVisited;
    const num = typeof rawVal === 'number' && !isNaN(rawVal) ? rawVal : parseInt(String(rawVal || ''), 10);
    const validYear = isNaN(num) || num < 1900 ? currentYear : num;
    const finalYear = targetStatus === 'bucket_list'
      ? Math.max(currentYear, validYear)
      : Math.min(currentYear, validYear);

    const countryToSave: TrackedCountry = {
      countryCode: activeCountry.countryCode,
      countryName: activeCountry.countryName,
      flag: activeCountry.flag || '📍',
      continent: activeCountry.continent || 'Europe',
      status: targetStatus,
      color: activeCountry.color || '#ff6b4a',
      coordinates: activeCountry.coordinates || [0, 0],
      yearVisited: finalYear,
      rating: activeCountry.rating,
      notes: activeCountry.notes,
      updatedAt: new Date().toISOString()
    };

    const updatedList = saveTrackedCountry(countryToSave, userId);
    setTrackedCountries(updatedList);
    if (userId) syncAtlasToPublicRegistry(userId);

    if (countryToSave.status === 'visited') {
      try {
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
      } catch (err) {
        // Safe fallback
      }
      toast.success(`Marked ${countryToSave.flag} ${countryToSave.countryName} as Visited!`, 'My Atlas Updated');
    } else {
      toast.success(`Bookmarked ${countryToSave.flag} ${countryToSave.countryName}!`, 'Bucket List Updated');
    }

    setIsEditModalOpen(false);
    setActiveCountry(null);
  };

  // Delete Country
  const handleDeleteCountry = (countryCode: string) => {
    const updatedList = deleteTrackedCountry(countryCode, userId);
    setTrackedCountries(updatedList);
    if (userId) syncAtlasToPublicRegistry(userId);
    toast.info('Removed country from My Atlas.');
    setIsEditModalOpen(false);
    setActiveCountry(null);
  };

  // Save State
  const handleSaveState = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeState || !activeState.stateName) return;

    const currentYear = new Date().getFullYear();
    const targetStatus = activeState.status || 'visited';
    const rawVal = activeState.yearVisited;
    const num = typeof rawVal === 'number' && !isNaN(rawVal) ? rawVal : parseInt(String(rawVal || ''), 10);
    const validYear = isNaN(num) || num < 1900 ? currentYear : num;
    const finalYear = targetStatus === 'bucket_list'
      ? Math.max(currentYear, validYear)
      : Math.min(currentYear, validYear);

    const stateToSave: TrackedState = {
      countryCode: activeState.countryCode || homeCountryCode,
      stateCode: activeState.stateCode || activeState.stateName.slice(0, 2).toUpperCase(),
      stateName: activeState.stateName,
      status: targetStatus,
      color: activeState.color || '#ff6b4a',
      yearVisited: finalYear,
      rating: activeState.rating,
      notes: activeState.notes,
      updatedAt: new Date().toISOString()
    };

    const updatedList = saveTrackedState(stateToSave, userId);
    setTrackedStates(updatedList);
    if (userId) syncAtlasToPublicRegistry(userId);

    if (stateToSave.status === 'visited') {
      try {
        confetti({ particleCount: 40, spread: 50, origin: { y: 0.6 } });
      } catch (err) {
        // Safe fallback
      }
      toast.success(`Marked ${stateToSave.stateName} as Visited!`, 'State Explored');
    } else {
      toast.success(`Bookmarked ${stateToSave.stateName}!`, 'Bucket List Updated');
    }

    setIsEditModalOpen(false);
    setActiveState(null);
  };

  // Delete State
  const handleDeleteState = (stateName: string) => {
    const updatedList = deleteTrackedState(homeCountryCode, stateName, userId);
    setTrackedStates(updatedList);
    if (userId) syncAtlasToPublicRegistry(userId);
    toast.info('Removed state from My Atlas.');
    setIsEditModalOpen(false);
    setActiveState(null);
  };

  // Map Navigation Zoom Controls
  const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut();
  const handleResetZoom = () => {
    if (activeSubNav === 'world') {
      mapInstanceRef.current?.setView([25, 0], 2);
    } else {
      if (geoLayerRef.current) {
        try {
          const bounds = geoLayerRef.current.getBounds();
          if (bounds && bounds.isValid()) {
            mapInstanceRef.current?.fitBounds(bounds, { padding: [30, 30], maxZoom: 6 });
            return;
          }
        } catch {
          // fallback
        }
      }
      const homeConfig = getHomeCountryConfig(homeCountryCode);
      mapInstanceRef.current?.setView(homeConfig.center, homeConfig.zoom);
    }
  };

  // Filter Search results for Autocomplete Dropdown
  const searchResults = searchQuery.trim().length >= 2 ? (
    activeSubNav === 'world'
      ? ALL_WORLD_COUNTRIES
          .filter(c => {
            const q = searchQuery.trim().toLowerCase();
            return c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q;
          })
          .slice(0, 8)
          .map(c => ({
            countryCode: c.code,
            countryName: c.name,
            flag: c.flag,
            continent: c.continent
          }))
      : (homeGeoJson?.features || [])
          .map((f: any) => ({
            name: getFeatureStateName(f),
            code: getFeatureStateCode(f)
          }))
          .filter((item: any) => item.name && item.name !== 'State' && item.name.toLowerCase().includes(searchQuery.trim().toLowerCase()))
          .slice(0, 8)
  ) : [];

  const homeConfig = getHomeCountryConfig(homeCountryCode);
  const homeVisitedCount = trackedStates.filter(s => s.status === 'visited').length;

  return (
    <div className="roammap-container">
      {/* Top Header & Sub-Navigations */}
      <div className="roammap-header">
        <div className="roammap-title-row">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <span className="roammap-world-icon-wrapper" style={{ width: '28px', height: '28px' }} aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <radialGradient id="titleGlobeGrad" cx="30%" cy="30%" r="70%">
                      <stop offset="0%" stopColor="#38bdf8" />
                      <stop offset="60%" stopColor="#0284c7" />
                      <stop offset="100%" stopColor="#0369a1" />
                    </radialGradient>
                  </defs>
                  <circle cx="18" cy="18" r="16" fill="url(#titleGlobeGrad)" />
                  <path d="M11 7C11.8 7 13.5 8.2 13.5 9.5C13.5 10.5 12.5 11 11.5 11.5C10.5 12 9 13.5 9 15C9 16.5 10.5 17 11.5 18C12.5 19 13 21 12 22.5C11 24 9.5 25.5 8.5 25.5C7.5 25.5 6.5 24 6.5 22C6.5 20 5.5 19 4 19C3 19 2.5 17.5 2.5 16.5C2.5 14 3.5 11 5 9C7 6.5 9.5 7 11 7Z" fill="#22c55e" opacity="0.95" />
                  <path d="M19 5.5C21 5.5 24 7 25 8.5C26 10 27.5 11 29 11.5C30.5 12 32.5 11.5 33 13C33.5 14.5 32 16 30 16.5C28 17 26.5 15.5 24.5 15.5C22.5 15.5 21 17 21 19C21 21 23 23 24.5 24.5C26 26 25.5 28 24 29C22.5 30 20.5 30.5 19 29C17.5 27.5 17 25.5 17.5 23.5C18 21.5 17 20 16 19C15 18 15 16 16 14C17 12 17 9.5 17 8C17 6.5 17.5 5.5 19 5.5Z" fill="#22c55e" opacity="0.95" />
                  <path d="M26 25C27.5 25 29.5 26 29.5 27.5C29.5 29 28 30 26.5 30C25 30 24 28.5 24 27.5C24 26.5 24.5 25 26 25Z" fill="#22c55e" opacity="0.95" />
                  <circle cx="18" cy="18" r="15.5" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
                  <ellipse cx="18" cy="18" rx="7" ry="15.5" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" />
                  <line x1="2.5" y1="18" x2="33.5" y2="18" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" />
                </svg>
              </span>
              <h1 style={{ fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-0.02em', margin: 0 }}>
                My Atlas
              </h1>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
              Your personal travel canvas — track every place you've journeyed and map where to wander next.
            </p>
          </div>

          {/* Sub-Navigation Tabs: World Map vs Home Country */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div className="nav-segmented-controls atlas-sub-nav" style={{ background: 'var(--bg-surface-elevated)', padding: '4px' }}>
              <button
                type="button"
                className={`nav-segment-btn ${activeSubNav === 'world' ? 'active' : ''}`}
                onClick={() => {
                  setActiveSubNav('world');
                  setSearchQuery('');
                }}
                style={{ padding: '0.45rem 1.1rem' }}
              >
                <Globe size={15} />
                <span>World Map</span>
              </button>

              <button
                type="button"
                className={`nav-segment-btn ${activeSubNav === 'home' ? 'active' : ''}`}
                onClick={() => {
                  setActiveSubNav('home');
                  setSearchQuery('');
                }}
                style={{ padding: '0.45rem 1.1rem' }}
              >
                <Home size={15} />
                <span>Home Country ({homeConfig.flag} {homeConfig.name})</span>
              </button>
            </div>

            {/* Share Atlas Profile Button */}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              data-triptrail-action="share_atlas" onClick={() => setIsShareModalOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', height: '38px', borderRadius: 'var(--radius-full)' }}
              title="Share Atlas & Passport Profile"
            >
              <Share2 size={15} />
              <span>Share Atlas</span>
            </button>

            {onBackToLanding && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onBackToLanding}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', height: '38px', borderRadius: 'var(--radius-full)' }}
                title="Back to Trip Studio"
              >
                <ArrowLeft size={15} />
                <span>Trip Studio</span>
              </button>
            )}
          </div>
        </div>

        {/* Dynamic World / Home Stats Summary Bar */}
        <div className="roammap-stats-bar" data-tour="atlas-stats-pills">
          {activeSubNav === 'world' && stats && (
            <>
              <div className="roammap-stat-pill">
                <span className="stat-pill-label">Visited:</span>
                <span className="stat-pill-val" style={{ color: '#10b981' }}>{stats.visitedCount} / 195</span>
                <span className="stat-pill-sub">({stats.worldPercentage}% of world)</span>
              </div>
              <div className="roammap-stat-pill">
                <span className="stat-pill-label">Bucket List:</span>
                <span className="stat-pill-val" style={{ color: '#f97316' }}>{stats.bucketListCount} countries</span>
              </div>
              <div className="roammap-stat-pill">
                <span className="stat-pill-label">Continents:</span>
                <span className="stat-pill-val">{stats.continentsExplored} / 7</span>
              </div>
              <div className="roammap-stat-pill" style={{ marginLeft: 'auto' }}>
                <span className="stat-pill-label">Explorer Tier:</span>
                <span className="stat-pill-val" style={{ color: 'var(--accent-sunset)' }}>{stats.rankEmoji} {stats.explorerRank}</span>
              </div>
            </>
          )}

          {activeSubNav === 'home' && (
            <>
              {homeConfig.isStateLevel ? (
                <>
                  <div className="roammap-stat-pill">
                    <span className="stat-pill-label">{homeConfig.flag} {homeConfig.name} States Visited:</span>
                    <span className="stat-pill-val" style={{ color: '#10b981' }}>{homeVisitedCount} / {homeGeoJson?.features?.length || homeConfig.totalStates}</span>
                    <span className="stat-pill-sub">({Math.round((homeVisitedCount / (homeGeoJson?.features?.length || homeConfig.totalStates || 1)) * 100)}% explored)</span>
                  </div>
                  <div className="roammap-stat-pill">
                    <span className="stat-pill-label">Bucket List States:</span>
                    <span className="stat-pill-val" style={{ color: '#06b6d4' }}>
                      {trackedStates.filter(s => s.status === 'bucket_list').length}
                    </span>
                  </div>
                </>
              ) : (
                <div className="roammap-stat-pill">
                  <span className="stat-pill-label">Home Country:</span>
                  <span className="stat-pill-val" style={{ color: 'var(--accent-sunset)' }}>{homeConfig.flag} {homeConfig.name}</span>
                  <span className="stat-pill-sub">(Set in Profile)</span>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Vector Map Canvas Wrapper */}
      <div className="roammap-canvas-wrapper" data-tour="atlas-map-container">
        {/* Floating Frosted Glass Search Bar at Top Center */}
        <div className="roammap-floating-search" data-tour="atlas-search-box">
          <div className="roammap-search-input-box">
            <Search size={15} color="var(--text-muted)" />
            <input
              type="text"
              placeholder={
                activeSubNav === 'world'
                  ? 'Search country (e.g. Italy, Brazil, Japan)...'
                  : homeConfig.code === 'IN'
                  ? 'Search state or union territory (e.g. Maharashtra, Goa, Kerala)...'
                  : `Search ${homeConfig.name} state or region (e.g. California, Texas)...`
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="roammap-search-input"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown */}
          {searchResults.length > 0 && (
            <div className="roammap-search-dropdown">
              {searchResults.map((item: any) => {
                const name = typeof item === 'string' ? item : (item.countryName || item.name);
                const flag = typeof item === 'string' ? '📍' : (item.flag || '📍');
                return (
                  <div
                    key={name}
                    className="roammap-dropdown-item"
                    onClick={() => {
                      setSearchQuery('');
                      if (activeSubNav === 'world') {
                        const itemCode = typeof item === 'string' ? undefined : item.countryCode;
                        const tracked = trackedCountries.find(
                          c => (itemCode && c.countryCode.toUpperCase() === itemCode.toUpperCase()) || c.countryName.toLowerCase() === name.toLowerCase()
                        );
                        handleOpenCountryDrawer(name, tracked, itemCode);
                      } else {
                        const code = typeof item === 'string' ? '' : (item.code || '');
                        const tracked = trackedStates.find(s => s.stateName.toLowerCase() === name.toLowerCase() || (code && s.stateCode === code));
                        handleOpenStateDrawer(name, code, tracked);
                      }
                    }}
                  >
                    <span>{flag} {name}</span>
                    <ArrowRight size={13} color="var(--text-muted)" />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Zoom & Reset Floating Controls */}
        <div className="roammap-zoom-controls">
          <button type="button" onClick={handleZoomIn} title="Zoom In">
            <ZoomIn size={16} />
          </button>
          <button type="button" onClick={handleZoomOut} title="Zoom Out">
            <ZoomOut size={16} />
          </button>
          <button type="button" onClick={handleResetZoom} title="Reset Map View">
            <RotateCcw size={15} />
          </button>
        </div>

        {/* Loading overlay for GeoJSON vector canvas */}
        {isLoadingGeo && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(11, 15, 23, 0.7)', zIndex: 1001, gap: '0.75rem', backdropFilter: 'blur(6px)' }}>
            <Loader2 size={32} className="spin" color="var(--accent-sunset)" />
            <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#ffffff' }}>Loading vector canvas...</span>
          </div>
        )}

        {/* Blank Vector Map Element (Leaflet with GeoJSON Layer) */}
        <div ref={mapContainerRef} className="roammap-leaflet-canvas" />

        {/* Status Legend Bar at Bottom */}
        <div className="roammap-palette-legend">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginRight: '0.1rem' }}>
              Legend:
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <div
                style={{
                  width: '13px',
                  height: '13px',
                  borderRadius: '3px',
                  background: '#10b981',
                  border: '1px solid rgba(16, 185, 129, 0.4)'
                }}
                title="Solid Color = Visited"
              />
              <span className="tooltip-badge visited" style={{ fontSize: '0.72rem', padding: '2px 7px' }}>
                Visited
              </span>
            </div>

            <div style={{ width: '1px', height: '12px', background: 'var(--border-medium)', margin: '0 0.15rem' }} />

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <div
                style={{
                  width: '13px',
                  height: '13px',
                  borderRadius: '3px',
                  background: 'repeating-linear-gradient(45deg, #f97316, #f97316 2px, rgba(249, 115, 22, 0.22) 2px, rgba(249, 115, 22, 0.22) 5px)',
                  border: '1px solid rgba(249, 115, 22, 0.4)'
                }}
                title="Striped Pattern = Bucket List"
              />
              <span className="tooltip-badge bucket" style={{ fontSize: '0.72rem', padding: '2px 7px' }}>
                Bucket List
              </span>
            </div>
          </div>

          <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
            • Click any territory to color & track
          </span>
        </div>
      </div>

      {/* Small Country / State Detail & Color Editor Popup */}
      {isEditModalOpen && (activeCountry || activeState) && (
        <div
          className="roammap-popup-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsEditModalOpen(false);
          }}
        >
          <div className="roammap-small-popup">
            {/* 1. Header: Country name & flag (or State name & home country flag) */}
            <div className="roammap-popup-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <span style={{ fontSize: '1.6rem', lineHeight: 1 }}>
                  {activeCountry ? activeCountry.flag : homeConfig.flag}
                </span>
                <div>
                  <h3 style={{ fontSize: '1.12rem', fontWeight: 800, margin: '0 0 0.1rem', color: 'var(--text-primary)' }}>
                    {activeCountry ? activeCountry.countryName : activeState?.stateName}
                  </h3>
                  <p style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', margin: 0 }}>
                    {activeCountry ? (activeCountry.continent || 'World Canvas') : `${homeConfig.name} • Home Canvas`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsEditModalOpen(false)}
                title="Close"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={activeCountry ? handleSaveCountry : handleSaveState}>
              <div className="roammap-popup-body">
                {/* 2. Mark status (Visited or Bucket list) */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.76rem', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Mark Status
                  </label>
                  <div className="nav-segmented-controls" style={{ width: '100%', display: 'flex', background: 'var(--bg-surface)', padding: '4px' }}>
                    <button
                      type="button"
                      className={`nav-segment-btn ${(activeCountry?.status || activeState?.status) === 'visited' ? 'active' : ''}`}
                      onClick={() => {
                        const currentYear = new Date().getFullYear();
                        const nextColor = SOLID_VISITED_PALETTES[0].hex;
                        if (activeCountry) {
                          const prev = activeCountry.yearVisited || currentYear;
                          setActiveCountry({
                            ...activeCountry,
                            status: 'visited',
                            color: activeCountry.color || nextColor,
                            yearVisited: prev > currentYear ? currentYear : prev
                          });
                        }
                        if (activeState) {
                          const prev = activeState.yearVisited || currentYear;
                          setActiveState({
                            ...activeState,
                            status: 'visited',
                            color: activeState.color || nextColor,
                            yearVisited: prev > currentYear ? currentYear : prev
                          });
                        }
                      }}
                      style={{ flex: 1, justifyContent: 'center', padding: '0.45rem 0.5rem' }}
                    >
                      <CheckCircle2 size={14} />
                      <span>Visited</span>
                    </button>

                    <button
                      type="button"
                      className={`nav-segment-btn ${(activeCountry?.status || activeState?.status) === 'bucket_list' ? 'active' : ''}`}
                      onClick={() => {
                        const currentYear = new Date().getFullYear();
                        const nextColor = LIGHT_BUCKET_PALETTES[0].hex;
                        if (activeCountry) {
                          const prev = activeCountry.yearVisited || currentYear;
                          setActiveCountry({
                            ...activeCountry,
                            status: 'bucket_list',
                            color: activeCountry.color || nextColor,
                            yearVisited: prev < currentYear ? currentYear : prev
                          });
                        }
                        if (activeState) {
                          const prev = activeState.yearVisited || currentYear;
                          setActiveState({
                            ...activeState,
                            status: 'bucket_list',
                            color: activeState.color || nextColor,
                            yearVisited: prev < currentYear ? currentYear : prev
                          });
                        }
                      }}
                      style={{ flex: 1, justifyContent: 'center', padding: '0.45rem 0.5rem' }}
                    >
                      <Bookmark size={14} />
                      <span>Bucket List</span>
                    </button>
                  </div>
                </div>

                {/* 3. Year Visited or Target Year depending on mark status */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.76rem', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {(activeCountry?.status || activeState?.status) === 'visited' ? 'Year Visited' : 'Target Year (Current or Future)'}
                  </label>
                  {(() => {
                    const currentYear = new Date().getFullYear();
                    const isBucket = (activeCountry?.status || activeState?.status) === 'bucket_list';
                    const rawVal = activeCountry ? activeCountry.yearVisited : activeState?.yearVisited;
                    const valueStr = rawVal === undefined || rawVal === null ? '' : String(rawVal);

                    const quickPills = isBucket
                      ? [currentYear, currentYear + 1, currentYear + 2, currentYear + 5]
                      : [currentYear, currentYear - 1, currentYear - 2, 2020];

                    const handleStep = (delta: number) => {
                      const base = (typeof rawVal === 'number' && !isNaN(rawVal)) ? rawVal : currentYear;
                      let nextVal = base + delta;
                      if (isBucket) nextVal = Math.max(currentYear, nextVal);
                      else nextVal = Math.min(currentYear, Math.max(1900, nextVal));

                      if (activeCountry) setActiveCountry({ ...activeCountry, yearVisited: nextVal });
                      if (activeState) setActiveState({ ...activeState, yearVisited: nextVal });
                    };

                    const handleSelectYear = (yr: number) => {
                      if (activeCountry) setActiveCountry({ ...activeCountry, yearVisited: yr });
                      if (activeState) setActiveState({ ...activeState, yearVisited: yr });
                    };

                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <button
                            type="button"
                            onClick={() => handleStep(-1)}
                            disabled={isBucket && (rawVal ?? currentYear) <= currentYear}
                            style={{
                              background: 'var(--bg-surface-hover)',
                              border: '1px solid var(--border-subtle)',
                              borderRadius: 'var(--radius-md)',
                              width: '40px',
                              height: '40px',
                              flexShrink: 0,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--text-primary)',
                              cursor: (isBucket && (rawVal ?? currentYear) <= currentYear) ? 'not-allowed' : 'pointer',
                              opacity: (isBucket && (rawVal ?? currentYear) <= currentYear) ? 0.4 : 1,
                              fontSize: '1.1rem',
                              fontWeight: 700
                            }}
                            title="Previous Year"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            className="input-field"
                            min={isBucket ? currentYear : 1900}
                            max={isBucket ? 2099 : currentYear}
                            placeholder={isBucket ? `e.g. ${currentYear}` : `e.g. ${currentYear}`}
                            value={valueStr}
                            onChange={(e) => {
                              const text = e.target.value;
                              if (text === '') {
                                if (activeCountry) setActiveCountry({ ...activeCountry, yearVisited: undefined as any });
                                if (activeState) setActiveState({ ...activeState, yearVisited: undefined as any });
                                return;
                              }
                              const parsed = parseInt(text, 10);
                              if (!isNaN(parsed)) {
                                if (activeCountry) setActiveCountry({ ...activeCountry, yearVisited: parsed });
                                if (activeState) setActiveState({ ...activeState, yearVisited: parsed });
                              }
                            }}
                            onBlur={() => {
                              let num = typeof rawVal === 'number' && !isNaN(rawVal) ? rawVal : parseInt(String(rawVal || ''), 10);
                              if (isNaN(num) || num < 1900) {
                                num = currentYear;
                              } else if (isBucket && num < currentYear) {
                                num = currentYear;
                              } else if (!isBucket && num > currentYear) {
                                num = currentYear;
                              }
                              if (activeCountry) setActiveCountry({ ...activeCountry, yearVisited: num });
                              if (activeState) setActiveState({ ...activeState, yearVisited: num });
                            }}
                            style={{ height: '40px', minHeight: '40px', padding: '0 0.75rem', fontSize: '0.95rem', textAlign: 'center', fontWeight: 700 }}
                          />
                          <button
                            type="button"
                            onClick={() => handleStep(1)}
                            disabled={!isBucket && (rawVal ?? currentYear) >= currentYear}
                            style={{
                              background: 'var(--bg-surface-hover)',
                              border: '1px solid var(--border-subtle)',
                              borderRadius: 'var(--radius-md)',
                              width: '40px',
                              height: '40px',
                              flexShrink: 0,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--text-primary)',
                              cursor: (!isBucket && (rawVal ?? currentYear) >= currentYear) ? 'not-allowed' : 'pointer',
                              opacity: (!isBucket && (rawVal ?? currentYear) >= currentYear) ? 0.4 : 1,
                              fontSize: '1.1rem',
                              fontWeight: 700
                            }}
                            title="Next Year"
                          >
                            +
                          </button>
                        </div>

                        {/* Quick Presets */}
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          {quickPills.map(yr => (
                            <button
                              key={yr}
                              type="button"
                              onClick={() => handleSelectYear(yr)}
                              style={{
                                background: (rawVal === yr || (!rawVal && yr === currentYear)) ? 'var(--accent-sunset)' : 'var(--bg-surface-hover)',
                                color: (rawVal === yr || (!rawVal && yr === currentYear)) ? '#ffffff' : 'var(--text-secondary)',
                                border: '1px solid var(--border-subtle)',
                                borderRadius: 'var(--radius-full)',
                                padding: '0.2rem 0.55rem',
                                fontSize: '0.74rem',
                                fontWeight: (rawVal === yr || (!rawVal && yr === currentYear)) ? 700 : 500,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              {yr === currentYear ? `This Year (${yr})` : yr}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* 4. Choose color - Visited(solid colors), Bucket list(light colors) */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.76rem', marginBottom: '0.45rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Color
                  </label>
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    {((activeCountry?.status || activeState?.status) === 'visited' ? SOLID_VISITED_PALETTES : LIGHT_BUCKET_PALETTES).map(palette => {
                      const currentSelectedColor = activeCountry ? activeCountry.color : activeState?.color;
                      return (
                        <button
                          key={palette.hex}
                          type="button"
                          className={`color-picker-bubble ${currentSelectedColor === palette.hex ? 'active' : ''}`}
                          style={{ backgroundColor: palette.hex, width: '26px', height: '26px' }}
                          onClick={() => {
                            if (activeCountry) setActiveCountry({ ...activeCountry, color: palette.hex });
                            if (activeState) setActiveState({ ...activeState, color: palette.hex });
                          }}
                          title={palette.name}
                        />
                      );
                    })}
                    <label
                      className="custom-color-bubble"
                      title="Pick custom color"
                    >
                      <input
                        type="color"
                        value={(activeCountry ? activeCountry.color : activeState?.color) || '#ff6b4a'}
                        onChange={(e) => {
                          if (activeCountry) setActiveCountry({ ...activeCountry, color: e.target.value });
                          if (activeState) setActiveState({ ...activeState, color: e.target.value });
                        }}
                      />
                      <Pipette size={12} color="#ffffff" style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.85))', pointerEvents: 'none' }} />
                    </label>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="roammap-popup-footer">
                {activeCountry && trackedCountries.some(c => c.countryCode === activeCountry.countryCode) ? (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleDeleteCountry(activeCountry.countryCode!)}
                    style={{
                      border: '1px solid rgba(255, 107, 74, 0.45)',
                      background: 'rgba(255, 107, 74, 0.08)',
                      color: 'var(--accent-sunset)',
                      padding: '0.4rem 0.8rem',
                      borderRadius: 'var(--radius-md)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontWeight: 700,
                      fontSize: '0.84rem'
                    }}
                  >
                    <Trash2 size={14} color="var(--accent-sunset)" />
                    <span>Unmark</span>
                  </button>
                ) : activeState && trackedStates.some(s => s.stateName.toLowerCase() === activeState.stateName?.toLowerCase()) ? (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleDeleteState(activeState.stateName!)}
                    style={{
                      border: '1px solid rgba(255, 107, 74, 0.45)',
                      background: 'rgba(255, 107, 74, 0.08)',
                      color: 'var(--accent-sunset)',
                      padding: '0.4rem 0.8rem',
                      borderRadius: 'var(--radius-md)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontWeight: 700,
                      fontSize: '0.84rem'
                    }}
                  >
                    <Trash2 size={14} color="var(--accent-sunset)" />
                    <span>Unmark</span>
                  </button>
                ) : <div />}

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setIsEditModalOpen(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    style={{
                      background: 'linear-gradient(135deg, var(--accent-sunset) 0%, var(--accent-rose) 100%)',
                      color: '#ffffff',
                      borderColor: 'transparent',
                      boxShadow: '0 4px 14px rgba(255, 107, 74, 0.35)',
                      fontWeight: 700
                    }}
                  >
                    <CheckCircle2 size={14} />
                    <span>Apply Color</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Share Atlas Profile Modal */}
      {isShareModalOpen && (
        <ShareAtlasModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          userId={userId}
        />
      )}
    </div>
  );
};
