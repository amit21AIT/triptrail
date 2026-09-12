import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import L from 'leaflet';
import {
  Globe,
  Home,
  Compass,
  ArrowRight,
  Lock,
  Loader2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  fetchPublicAtlasProfile,
  generateUsername
} from '../services/atlasShareService';
import type { SharedAtlasProfile } from '../services/atlasShareService';
import {
  getCountryByCode,
  getHomeCountryConfig,
  SOLID_VISITED_PALETTES,
  LIGHT_BUCKET_PALETTES
} from '../services/travelTrackerStorage';
import { getSavedTrips } from '../services/storage';
import { Navbar } from '../components/Navbar';
import { UserProfileModal } from '../components/UserProfileModal';
import { useToast } from '../components/Toast';

export const SharedAtlasPage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const { currentUser, updateProfile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const toast = useToast();

  const userSavedTrips = currentUser ? getSavedTrips(currentUser.id) : [];

  const [profile, setProfile] = useState<SharedAtlasProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeMapNav, setActiveMapNav] = useState<'world' | 'home'>('world');
  const [worldGeoJson, setWorldGeoJson] = useState<any>(null);
  const [homeGeoJson, setHomeGeoJson] = useState<any>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);

  // Load public atlas profile asynchronously
  useEffect(() => {
    let isMounted = true;
    if (!username) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const cleanUsername = decodeURIComponent(username).trim();
    fetchPublicAtlasProfile(cleanUsername, currentUser).then(data => {
      if (isMounted) {
        setProfile(data);
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [username, currentUser]);

  // Load GeoJSON data
  useEffect(() => {
    fetch('/geo/world-countries-clean.json')
      .then(res => res.json())
      .then(data => setWorldGeoJson(data))
      .catch(err => console.error('Failed to load world geojson:', err));
  }, []);

  const homeConfig = profile ? getHomeCountryConfig(profile.homeCountry) : null;

  useEffect(() => {
    if (homeConfig?.file) {
      fetch(homeConfig.file)
        .then(res => res.json())
        .then(data => setHomeGeoJson(data))
        .catch(err => console.error('Failed to load home geojson:', err));
    }
  }, [homeConfig?.file]);

  // Initialize Leaflet Map lifecycle
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: false,
        attributionControl: false,
        scrollWheelZoom: true,
        dragging: true,
        doubleClickZoom: true,
        minZoom: 1.5,
        maxZoom: 9
      });

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    if (mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [isLoading]);

  // Render static snapshot Leaflet Map matching My Atlas dark theme
  useEffect(() => {
    if (!mapContainerRef.current || !profile || !mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (geoLayerRef.current) {
      map.removeLayer(geoLayerRef.current);
      geoLayerRef.current = null;
    }

    const isDarkMode = theme === 'dark';
    const defaultFill = isDarkMode ? '#111827' : '#f8fafc';
    const defaultStroke = isDarkMode ? '#334155' : '#cbd5e1';
    const hoverFill = isDarkMode ? '#1e293b' : '#e2e8f0';

    // Helper to ensure diagonal striped patterns in Leaflet SVG container
    const ensurePatterns = () => {
      try {
        const svg = map.getContainer().querySelector('svg');
        if (!svg) return;
        let defs = svg.querySelector('defs#shared-atlas-striped-defs') as SVGDefsElement | null;
        if (!defs) {
          defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
          defs.setAttribute('id', 'shared-atlas-striped-defs');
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
      const cleanId = `stripe-${(colorHex || '#38bdf8').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`;
      return `url(#${cleanId})`;
    };

    ensurePatterns();

    const getCountryMatch = (feature: any) => {
      const props = feature.properties || {};
      const name = (props.name || props.ADMIN || props.NAME || '').toLowerCase();
      const code = (props.iso_a2 || props.ISO_A2 || props.id || '').toUpperCase();

      return profile.trackedCountries.find(c =>
        (c.countryCode && c.countryCode.toUpperCase() === code) ||
        (c.countryName && c.countryName.toLowerCase() === name)
      );
    };

    const getStateMatch = (feature: any) => {
      const props = feature.properties || {};
      const name = (props.name || props.NAME_1 || props.name_en || props.st_nm || props.STATE_NAME || '').toLowerCase().trim();
      const code = (props.code || props.iso_3166_2 || props.postal || '').toUpperCase().trim();
      const region = (props.region || '').toLowerCase().trim();

      return profile.trackedStates.find(s => {
        const sName = s.stateName.toLowerCase().trim();
        const sCode = s.stateCode ? s.stateCode.toUpperCase().trim() : '';
        return (
          (sCode && sCode === code) ||
          sName === name ||
          (region && sName === region) ||
          (name.length > 3 && sName.length > 3 && (name.includes(sName) || sName.includes(name)))
        );
      });
    };

    // Render World Map Snapshot
    if (activeMapNav === 'world' && worldGeoJson) {
      map.setView([22, 0], 2);

      const geoLayer = L.geoJSON(worldGeoJson, {
        style: (feature: any) => {
          const tracked = getCountryMatch(feature);
          const isVisited = tracked?.status === 'visited' || tracked?.status === 'lived';
          const isBucket = tracked?.status === 'bucket_list';

          return {
            fillColor: isVisited ? (tracked?.color || '#ff6b4a') : isBucket ? getStripedFill(tracked?.color || '#38bdf8') : defaultFill,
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
          const isVisited = tracked?.status === 'visited' || tracked?.status === 'lived';
          const isBucket = tracked?.status === 'bucket_list';

          (layer as any).bindTooltip(`
            <div class="roammap-tooltip-content">
              <span class="tooltip-name">${tracked?.flag || '📍'} ${tracked?.countryName || countryName}</span>
              ${isVisited ? `<span class="tooltip-badge visited">• Visited ${tracked?.yearVisited || ''}</span>` : ''}
              ${isBucket ? `<span class="tooltip-badge bucket">• Target ${tracked?.targetYear || ''}</span>` : ''}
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
                fillColor: isVisited ? (tracked?.color || '#ff6b4a') : isBucket ? getStripedFill(tracked?.color || '#38bdf8') : hoverFill,
                fillOpacity: 1,
                weight: 1.8,
                color: isDarkMode ? '#94a3b8' : '#64748b'
              });
            },
            mouseout: (e: L.LeafletMouseEvent) => {
              const target = e.target;
              target.setStyle({
                fillColor: isVisited ? (tracked?.color || '#ff6b4a') : isBucket ? getStripedFill(tracked?.color || '#38bdf8') : defaultFill,
                fillOpacity: isVisited ? 0.95 : isBucket ? 1 : 1,
                color: defaultStroke,
                weight: isDarkMode ? 1.2 : 0.9
              });
            }
          });
        }
      }).addTo(map);

      geoLayerRef.current = geoLayer;
    }

    // Render Home Territory Snapshot
    if (activeMapNav === 'home' && homeGeoJson && homeConfig) {
      const geoLayer = L.geoJSON(homeGeoJson, {
        style: (feature: any) => {
          const tracked = getStateMatch(feature);
          const isVisited = tracked?.status === 'visited' || tracked?.status === 'lived';
          const isBucket = tracked?.status === 'bucket_list';

          return {
            fillColor: isVisited ? (tracked?.color || '#ff6b4a') : isBucket ? getStripedFill(tracked?.color || '#38bdf8') : defaultFill,
            fillOpacity: isVisited ? 0.95 : isBucket ? 1 : 1,
            color: defaultStroke,
            weight: isDarkMode ? 1.2 : 0.9,
            opacity: 1
          };
        },
        onEachFeature: (feature: any, layer: L.Layer) => {
          const props = feature.properties || {};
          const stateName = props.name || props.NAME_1 || props.name_en || props.st_nm || props.STATE_NAME || 'Region';
          const tracked = getStateMatch(feature);
          const isVisited = tracked?.status === 'visited' || tracked?.status === 'lived';
          const isBucket = tracked?.status === 'bucket_list';

          (layer as any).bindTooltip(`
            <div class="roammap-tooltip-content">
              <span class="tooltip-name">🏡 ${tracked?.stateName || stateName}</span>
              ${isVisited ? `<span class="tooltip-badge visited">• Explored ${tracked?.yearVisited || ''}</span>` : ''}
              ${isBucket ? `<span class="tooltip-badge bucket">• Wishlist ${tracked?.yearVisited ? `Target '${String(tracked.yearVisited).slice(-2)}` : ''}</span>` : ''}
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
                fillColor: isVisited ? (tracked?.color || '#ff6b4a') : isBucket ? getStripedFill(tracked?.color || '#38bdf8') : hoverFill,
                fillOpacity: 1,
                weight: 1.8,
                color: isDarkMode ? '#94a3b8' : '#64748b'
              });
            },
            mouseout: (e: L.LeafletMouseEvent) => {
              const target = e.target;
              target.setStyle({
                fillColor: isVisited ? (tracked?.color || '#ff6b4a') : isBucket ? getStripedFill(tracked?.color || '#38bdf8') : defaultFill,
                fillOpacity: isVisited ? 0.95 : isBucket ? 1 : 1,
                color: defaultStroke,
                weight: isDarkMode ? 1.2 : 0.9
              });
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
  }, [profile, worldGeoJson, homeGeoJson, activeMapNav, homeConfig, theme]);

  if (isLoading) {
    return (
      <div className="app-container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <Loader2 className="animate-spin" size={40} color="var(--accent-sunset)" style={{ margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Opening Traveler Atlas Scrapbook...</p>
        </div>
      </div>
    );
  }

  // Not Found State
  if (!profile) {
    return (
      <div className="app-container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Navbar
          currentTrip={null}
          currentUser={currentUser}
          viewMode="roammap"
          theme={theme}
          visitedCountriesCount={0}
          onToggleTheme={toggleTheme}
          onNavigateLanding={() => navigate('/')}
          onNavigateRoamMap={() => navigate('/myatlas')}
          onSwitchViewMode={() => navigate('/')}
          onOpenAuth={() => navigate('/auth')}
          onOpenProfile={() => setIsProfileModalOpen(true)}
        />
        <main className="main-content" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem 1.5rem' }}>
          <div style={{ textAlign: 'center', maxWidth: '480px' }}>
            <Compass size={48} color="var(--accent-sunset)" style={{ margin: '0 auto 1rem' }} />
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.6rem' }}>
              Traveler Atlas Not Found
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.75rem', lineHeight: 1.5 }}>
              The Atlas profile for <strong>@{username}</strong> could not be found. It may have been removed or the link might be incorrect.
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/myatlas')}>
              <span>Open My Own Atlas</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </main>
      </div>
    );
  }

  // Ownership and Privacy Checks
  const isOwner = Boolean(
    currentUser && (currentUser.id === profile.userId || generateUsername(currentUser) === profile.username)
  );

  if (!profile.isAtlasPublic && !isOwner) {
    return (
      <div className="app-container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Navbar
          currentTrip={null}
          currentUser={currentUser}
          viewMode="roammap"
          theme={theme}
          visitedCountriesCount={0}
          onToggleTheme={toggleTheme}
          onNavigateLanding={() => navigate('/')}
          onNavigateRoamMap={() => navigate('/myatlas')}
          onSwitchViewMode={() => navigate('/')}
          onOpenAuth={() => navigate('/auth')}
          onOpenProfile={() => setIsProfileModalOpen(true)}
        />
        <main className="main-content" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem 1.5rem' }}>
          <div style={{ textAlign: 'center', maxWidth: '480px' }}>
            <div className="lock-icon-circle" style={{ margin: '0 auto 1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(255, 107, 74, 0.12)' }}>
              <Lock size={32} color="var(--accent-sunset)" />
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.6rem' }}>
              This World Atlas is Private
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.75rem', lineHeight: 1.5 }}>
              <strong>{profile.name}</strong> has marked their travel tracking atlas and scratch map as private.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={() => navigate('/')}>
                <Globe size={16} />
                <span>Back to Trip Studio</span>
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/myatlas')}>
                <span>View My Own Atlas</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const homeCountryInfo = getCountryByCode(profile.homeCountry) || {
    code: profile.homeCountry,
    name: 'Home Country',
    flag: '🏡',
    continent: 'World'
  };

  const visitedCountries = profile.trackedCountries.filter(c => c.status === 'visited' || c.status === 'lived');
  const bucketListCountries = profile.trackedCountries.filter(c => c.status === 'bucket_list');
  const visitedStates = profile.trackedStates.filter(s => s.status === 'visited' || s.status === 'lived');
  const bucketListStates = profile.trackedStates.filter(s => s.status === 'bucket_list');
  const isHomeView = activeMapNav === 'home';
  const displayName = profile.name || 'Traveler';
  const possessiveName = displayName.endsWith('s') || displayName.endsWith('S')
    ? `${displayName}'`
    : `${displayName}'s`;

  return (
    <div className="app-container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: theme === 'dark' ? '#0b1120' : '#f8fafc' }}>
      {/* Top Navigation */}
      <Navbar
        currentTrip={null}
        currentUser={currentUser}
        viewMode="roammap"
        theme={theme}
        visitedCountriesCount={visitedCountries.length}
        onToggleTheme={toggleTheme}
        onNavigateLanding={() => navigate('/')}
        onNavigateRoamMap={() => navigate('/myatlas')}
        onSwitchViewMode={() => navigate('/')}
        onOpenAuth={() => navigate('/auth')}
        onOpenProfile={() => setIsProfileModalOpen(true)}
      />

      <main className="main-content" style={{ flex: 1, padding: '2rem 1.5rem 5rem', maxWidth: '1140px', margin: '0 auto', width: '100%' }}>
        {/* Prominent Shared Traveler Ribbon */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-medium)',
            borderRadius: '16px',
            padding: '0.85rem 1.4rem',
            marginBottom: '1.75rem',
            boxShadow: 'var(--shadow-sm)',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <img
              src={profile.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'}
              alt={displayName}
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '2px solid var(--accent-sunset)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.25)'
              }}
            />
            <div>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--accent-sunset)', fontWeight: 800 }}>
                🌍 Traveler Atlas Shared by
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--text-primary)' }}>
                {displayName}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <span className="badge" style={{ background: 'rgba(255,107,74,0.12)', color: 'var(--accent-sunset)', border: '1px solid rgba(255,107,74,0.25)', fontSize: '0.8rem', fontWeight: 700 }}>
              📍 {visitedCountries.length} Countries Visited
            </span>
            <span className="badge" style={{ background: 'rgba(56,189,248,0.12)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.25)', fontSize: '0.8rem', fontWeight: 700 }}>
              ⭐️ {bucketListCountries.length} Wishlist Goals
            </span>
          </div>
        </div>

        {/* SCRAPBOOK POSTER CONTAINER */}
        <div
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-medium)',
            borderRadius: '24px',
            padding: '3rem 2.5rem 3.5rem',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.4)',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Top Decorative Flight Dashed Trail with Airplane */}
          <div
            style={{
              position: 'absolute',
              top: '20px',
              right: '25px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              color: 'var(--accent-sunset)',
              opacity: 0.65,
              fontSize: '0.8rem',
              fontWeight: 700
            }}
          >
            <span>✈️ - - - - - - - - - 📍</span>
          </div>

          {/* SCRAPBOOK HEADER: Bold Flaunt Typography + Personalized Cursive Script */}
          <div style={{ textAlign: 'center', marginBottom: '2.5rem', position: 'relative' }}>
            <div
              style={{
                fontFamily: 'serif',
                fontStyle: 'italic',
                fontSize: 'clamp(1.6rem, 3.6vw, 2.3rem)',
                color: 'var(--accent-sunset)',
                marginBottom: '-6px',
                fontWeight: 700,
                letterSpacing: '0.02em',
                textShadow: '0 2px 12px rgba(255, 107, 74, 0.2)'
              }}
            >
              {possessiveName} Travel Expeditions &
            </div>
            <h1
              style={{
                fontSize: 'clamp(2.5rem, 6vw, 4.2rem)',
                fontWeight: 900,
                color: 'var(--text-primary)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                margin: 0,
                lineHeight: 1.1
              }}
            >
              WORLD ATLAS
            </h1>
            <p
              style={{
                color: 'var(--text-secondary)',
                fontSize: '1rem',
                maxWidth: '680px',
                margin: '0.85rem auto 0',
                lineHeight: 1.5,
                fontWeight: 500
              }}
            >
              {profile.bio
                ? `"${profile.bio}"`
                : `Flaunting my global travel footprint across ${visitedCountries.length} countries and counting! 🌍✈️`}
            </p>

            {/* Traveler Flaunt Badge Capsule */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.85rem',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-medium)',
                padding: '0.5rem 1.25rem',
                borderRadius: 'var(--radius-full)',
                marginTop: '1.25rem',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
                flexWrap: 'wrap',
                justifyContent: 'center'
              }}
            >
              <div style={{ fontWeight: 900, color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                {displayName}
              </div>
              <span style={{ color: 'var(--text-muted)' }}>•</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                {homeCountryInfo.flag} {homeCountryInfo.name} {profile.homeCity ? `(${profile.homeCity})` : ''}
              </span>
              <span style={{ color: 'var(--text-muted)' }}>•</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--accent-emerald)', fontWeight: 800 }}>
                {profile.stats.rankEmoji} {profile.stats.explorerRank}
              </span>
              <span style={{ color: 'var(--text-muted)' }}>•</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--accent-sunset)', fontWeight: 800 }}>
                🌍 {visitedCountries.length} Countries ({profile.stats.worldPercentage}%)
              </span>
            </div>
          </div>

          {/* STATIC FILLED ATLAS MAP SNAPSHOT CANVAS */}
          <div style={{ marginBottom: '3rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '0.85rem',
                flexWrap: 'wrap',
                gap: '0.75rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.25rem' }}>🗺️</span>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                  Filled Travel Footprint Snapshot
                </h3>
              </div>

              {/* Sub Navigation Switcher */}
              <div style={{ display: 'flex', gap: '0.4rem', background: theme === 'dark' ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.06)', padding: '3px', borderRadius: 'var(--radius-full)' }}>
                <button
                  type="button"
                  onClick={() => setActiveMapNav('world')}
                  style={{
                    border: 'none',
                    background: activeMapNav === 'world' ? 'var(--accent-sunset)' : 'transparent',
                    color: activeMapNav === 'world' ? '#ffffff' : 'var(--text-secondary)',
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Globe size={13} />
                  <span>World ({visitedCountries.length} Visited)</span>
                </button>

                {homeConfig?.isStateLevel && (
                  <button
                    type="button"
                    onClick={() => setActiveMapNav('home')}
                    style={{
                      border: 'none',
                      background: activeMapNav === 'home' ? 'var(--accent-sunset)' : 'transparent',
                      color: activeMapNav === 'home' ? '#ffffff' : 'var(--text-secondary)',
                      padding: '4px 12px',
                      borderRadius: 'var(--radius-full)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Home size={13} />
                    <span>{homeCountryInfo.flag} {homeCountryInfo.name}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Map Frame */}
            <div
              className="roammap-canvas-wrapper"
              style={{
                height: '460px',
                width: '100%',
                borderRadius: '16px',
                position: 'relative'
              }}
            >
              <div
                ref={mapContainerRef}
                className="roammap-leaflet-canvas"
                style={{ width: '100%', height: '100%' }}
              />

              {/* Map Legend Overlay */}
              <div
                style={{
                  position: 'absolute',
                  bottom: '12px',
                  left: '12px',
                  zIndex: 400,
                  background: 'rgba(15, 23, 42, 0.88)',
                  backdropFilter: 'blur(8px)',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  color: '#ffffff'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#ff6b4a' }} />
                  <span>{isHomeView ? 'Explored States' : 'Visited Countries'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'repeating-linear-gradient(45deg, #38bdf8, #38bdf8 2px, rgba(56, 189, 248, 0.2) 2px, rgba(56, 189, 248, 0.2) 4px)' }} />
                  <span>{isHomeView ? 'State Wishlist' : 'Bucket List'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* COMPACT LIST OF VISITED & BUCKET LIST (COUNTRIES OR HOME STATES) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1.75rem',
              marginBottom: '2.5rem'
            }}
          >
            {/* Column 1: Visited Countries OR Visited States */}
            <div
              style={{
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '16px',
                padding: '1.4rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <span style={{ fontSize: '1.2rem' }}>{isHomeView ? '🏛️' : '📍'}</span>
                  <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                    {isHomeView
                      ? `States & Regions Visited (${visitedStates.length})`
                      : `Countries Visited (${visitedCountries.length})`}
                  </h4>
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-sunset)', background: 'rgba(255,107,74,0.1)', padding: '2px 8px', borderRadius: 'var(--radius-full)' }}>
                  {isHomeView
                    ? `${visitedStates.length} of ${homeConfig?.totalStates || 1} Explored`
                    : `${profile.stats.worldPercentage}% World`}
                </span>
              </div>

              {isHomeView ? (
                visitedStates.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: 0 }}>No home states logged as visited yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {visitedStates.map((s) => (
                      <div
                        key={s.stateName}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 10px',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-medium)',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.15)'
                        }}
                      >
                        <span style={{ fontSize: '1rem' }}>🏛️</span>
                        <span>{s.stateName}</span>
                        {s.yearVisited && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--accent-sunset-light)', fontWeight: 800, background: 'rgba(255,107,74,0.14)', padding: '1px 5px', borderRadius: '4px' }}>
                            '{String(s.yearVisited).slice(-2)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )
              ) : (
                visitedCountries.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: 0 }}>No visited countries logged yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {visitedCountries.map((c) => (
                      <div
                        key={c.countryCode}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 10px',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-medium)',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.15)'
                        }}
                      >
                        <span style={{ fontSize: '1rem' }}>{c.flag}</span>
                        <span>{c.countryName}</span>
                        {c.yearVisited && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--accent-sunset-light)', fontWeight: 800, background: 'rgba(255,107,74,0.14)', padding: '1px 5px', borderRadius: '4px' }}>
                            '{String(c.yearVisited).slice(-2)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>

            {/* Column 2: Bucket List Goals (Countries OR Home States) */}
            <div
              style={{
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '16px',
                padding: '1.4rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <span style={{ fontSize: '1.2rem' }}>{isHomeView ? '✨' : '⭐️'}</span>
                  <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                    {isHomeView
                      ? `States in Bucket List (${bucketListStates.length})`
                      : `Bucket List Goals (${bucketListCountries.length})`}
                  </h4>
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#38bdf8', background: 'rgba(56,189,248,0.1)', padding: '2px 8px', borderRadius: 'var(--radius-full)' }}>
                  {isHomeView ? 'Home Wishlist' : 'Dream Wishlist'}
                </span>
              </div>

              {isHomeView ? (
                bucketListStates.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: 0 }}>No home states in bucket list yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {bucketListStates.map((s) => (
                      <div
                        key={s.stateName}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 10px',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-medium)',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.15)'
                        }}
                      >
                        <span style={{ fontSize: '1rem' }}>✨</span>
                        <span>{s.stateName}</span>
                        {s.yearVisited && (
                          <span style={{ fontSize: '0.7rem', color: '#38bdf8', fontWeight: 800, background: 'rgba(56,189,248,0.14)', padding: '1px 5px', borderRadius: '4px' }}>
                            '{String(s.yearVisited).slice(-2)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )
              ) : (
                bucketListCountries.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: 0 }}>No bucket list destinations logged yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {bucketListCountries.map((c) => (
                      <div
                        key={c.countryCode}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 10px',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-medium)',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.15)'
                        }}
                      >
                        <span style={{ fontSize: '1rem' }}>{c.flag}</span>
                        <span>{c.countryName}</span>
                        {c.targetYear && (
                          <span style={{ fontSize: '0.7rem', color: '#38bdf8', fontWeight: 800, background: 'rgba(56,189,248,0.14)', padding: '1px 5px', borderRadius: '4px' }}>
                            '{String(c.targetYear).slice(-2)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>

          {/* HOME COUNTRY PROFILE COMPACT CARD */}
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(56, 189, 248, 0.06) 100%)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              borderRadius: '16px',
              padding: '1.25rem 1.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <span style={{ fontSize: '2rem' }}>{homeCountryInfo.flag}</span>
              <div>
                <div style={{ fontSize: '1rem', fontWeight: 900, color: 'var(--text-primary)' }}>
                  Home Country Base: {homeCountryInfo.name}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  {profile.homeCity ? `Base City: ${profile.homeCity} • ` : ''}
                  {homeConfig?.isStateLevel
                    ? `${visitedStates.length} of ${homeConfig.totalStates} regions & states explored`
                    : 'Home Nation Headquarters'}
                </div>
              </div>
            </div>

            {!isOwner && (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => navigate('/myatlas')}
                style={{ borderRadius: 'var(--radius-full)' }}
              >
                <Compass size={14} />
                <span>Create My Own Atlas</span>
              </button>
            )}
          </div>
        </div>
      </main>



      {/* Profile Modal */}
      {isProfileModalOpen && currentUser && (
        <UserProfileModal
          isOpen={isProfileModalOpen}
          user={currentUser}
          trips={userSavedTrips}
          onClose={() => setIsProfileModalOpen(false)}
          onUpdateUser={(updated) => {
            updateProfile(updated);
            toast.success('Your profile settings have been updated.', 'Profile Saved');
          }}
          onSignOut={() => {
            signOut();
            setIsProfileModalOpen(false);
            navigate('/auth');
          }}
        />
      )}
    </div>
  );
};
