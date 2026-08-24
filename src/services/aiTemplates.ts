import type { AITripTemplate, DayPlan, Activity, PartyType } from '../types/trip';
import { formatCurrency, sortActivitiesByTime } from '../types/trip';
import { getCuratedDestination, getRandomPlacePhoto, getDestinationCenterCoordinates } from './destinationsData';

export function generateAITripTemplates(
  destination: string,
  daysCount: number,
  partyType: PartyType,
  vibes: string[],
  budget: number = 75000,
  specialInstructions?: string,
  startDate?: string,
  endDate?: string,
  selectedCoordinates?: [number, number],
  currency: string = 'INR'
): AITripTemplate[] {
  const curated = getCuratedDestination(destination);
  const cityName = curated ? curated.name : destination;
  const destinationCenter = selectedCoordinates || (curated ? curated.center : getDestinationCenterCoordinates(destination));
  const centerLat = destinationCenter[0];
  const centerLng = destinationCenter[1];
  const instructionNote = specialInstructions && specialInstructions.trim() ? ` (Preferences: ${specialInstructions.trim()})` : '';

  // Rich daily procedural themes with unique districts, activity categories, and realistic offsets
  const dailyThemePrototypes = [
    {
      theme: 'Historic Heart & Royal Heritage',
      district: `Old Town, ${cityName}`,
      morning: { name: `${cityName} Imperial Palace & Heritage Plaza`, cat: 'culture' as const, note: 'Explore royal architecture, ancient gates, and courtyards.' },
      afternoon: { name: `Artisan Guild Quarter & Traditional Cafe`, cat: 'food' as const, note: 'Sample authentic heritage dishes and specialty coffee.' },
      evening: { name: `${cityName} Illuminated Grand Square`, cat: 'sightseeing' as const, note: 'Evening twilight stroll with live street musicians.' },
      latOffset: 0.005, lngOffset: -0.003
    },
    {
      theme: 'Botanical Wonders & City Panorama',
      district: `North Hills, ${cityName}`,
      morning: { name: `${cityName} Royal Botanical Sanctuary`, cat: 'nature' as const, note: 'Walk through exotic greenhouse pavilions and serene lotus ponds.' },
      afternoon: { name: `Hillside Organic Bistro & Tea House`, cat: 'food' as const, note: 'Farm-to-table lunch overlooking the lush valley.' },
      evening: { name: `${cityName} Skydeck Panoramic Viewpoint`, cat: 'sightseeing' as const, note: 'Golden hour sunset views of the entire metropolitan basin.' },
      latOffset: 0.018, lngOffset: 0.012
    },
    {
      theme: 'Culinary Alleyways & Vibrant Markets',
      district: `Market District, ${cityName}`,
      morning: { name: `${cityName} Central Spice & Flower Market`, cat: 'shopping' as const, note: 'Immerse in vibrant scents, fresh produce, and local crafts.' },
      afternoon: { name: `Signature Street Food Tasting Trail`, cat: 'food' as const, note: 'Handcrafted skewers, fresh pastries, and authentic regional bites.' },
      evening: { name: `Atmospheric Lantern Alleyways & Taverns`, cat: 'culture' as const, note: 'Nighttime cultural stroll with local craft beverages.' },
      latOffset: -0.008, lngOffset: 0.004
    },
    {
      theme: 'Waterfront Promenade & Modern Arts',
      district: `Harbor & Marina, ${cityName}`,
      morning: { name: `${cityName} Contemporary Art & Design Pavilion`, cat: 'culture' as const, note: 'Interactive art installations and waterfront sculpture garden.' },
      afternoon: { name: `Marina Seafood Wharf & Boardwalk`, cat: 'food' as const, note: 'Fresh catch of the day with sparkling harbor views.' },
      evening: { name: `Sunset Harbor Cruise & Pier Promenade`, cat: 'sightseeing' as const, note: 'Scenic golden hour breeze along the illuminated shoreline.' },
      latOffset: -0.015, lngOffset: -0.010
    },
    {
      theme: 'Ancient Sanctuaries & Forest Tranquility',
      district: `East Foothills, ${cityName}`,
      morning: { name: `${cityName} Sacred Forest Shrine & Zen Gardens`, cat: 'wellness' as const, note: 'Peaceful morning walk through tall bamboo and cedar groves.' },
      afternoon: { name: `Traditional Zen Tea House & Garden Lounge`, cat: 'wellness' as const, note: 'Meditation gardens, ceremonial matcha, and artisanal sweets.' },
      evening: { name: `Mountain Pass Overlook & Twilight Pavilion`, cat: 'sightseeing' as const, note: 'Watch dusk settle over the misty mountain slopes.' },
      latOffset: 0.012, lngOffset: 0.020
    },
    {
      theme: 'Bohemian Quarter & Vintage Boutiques',
      district: `Creative District, ${cityName}`,
      morning: { name: `${cityName} Creative Arts Warehouse & Murals`, cat: 'culture' as const, note: 'Explore dynamic street art alleys and indie artist studios.' },
      afternoon: { name: `Artisan Bakery & Specialty Roastery`, cat: 'food' as const, note: 'Freshly baked pastries and single-origin coffee.' },
      evening: { name: `Rooftop Jazz Terrace & Craft Cocktails`, cat: 'sightseeing' as const, note: 'Stunning city lights accompanied by smooth live melodies.' },
      latOffset: -0.004, lngOffset: 0.015
    },
    {
      theme: 'Scenic Highland Excursion & Adventure',
      district: `Highland Ridge, ${cityName}`,
      morning: { name: `${cityName} Canyon Trail & Waterfall Lookout`, cat: 'adventure' as const, note: 'Invigorating morning hike along rugged river canyon trails.' },
      afternoon: { name: `Alpine Chalet Grill & Mountain Brews`, cat: 'food' as const, note: 'Hearty alpine lunch with panoramic valley vistas.' },
      evening: { name: `Starry Stargazing Observatory Deck`, cat: 'nature' as const, note: 'Clear mountain night sky away from city light pollution.' },
      latOffset: 0.025, lngOffset: -0.018
    },
    {
      theme: 'Royal Canals & Hidden Courtyards',
      district: `Canal Quarter, ${cityName}`,
      morning: { name: `${cityName} Canal Walkways & Historic Bridges`, cat: 'sightseeing' as const, note: 'Charming cobblestone walkways lined with historic canal houses.' },
      afternoon: { name: `Waterside Bistro & Wine Cellar`, cat: 'food' as const, note: 'Regional cheese pairings and slow-cooked delicacies.' },
      evening: { name: `Acoustic Concert in Historic Chapel`, cat: 'culture' as const, note: 'Intimate evening performance in centuries-old acoustics.' },
      latOffset: 0.008, lngOffset: -0.008
    },
    {
      theme: 'Hidden Artisan Villages & Craft Trail',
      district: `Artisan Valley, ${cityName}`,
      morning: { name: `${cityName} Ceramics & Pottery Workshop Village`, cat: 'culture' as const, note: 'Watch master craftsmen and try hand-sculpting clay.' },
      afternoon: { name: `Valley Garden Kitchen & Orchard`, cat: 'food' as const, note: 'Rustic dining surrounded by blossoming fruit trees.' },
      evening: { name: `Sunset Vineyard Overlook & Tasting`, cat: 'nature' as const, note: 'Golden hour stroll through tiered hillside vines.' },
      latOffset: -0.020, lngOffset: 0.022
    },
    {
      theme: 'Farewell Splendors & Golden Memories',
      district: `Grand Boulevard, ${cityName}`,
      morning: { name: `${cityName} Historic Souvenir Arcade & Perfumeries`, cat: 'shopping' as const, note: 'Pick up hand-curated memories, regional spices, and local crafts.' },
      afternoon: { name: `Celebratory Farewell High Tea & Patisserie`, cat: 'food' as const, note: 'Refined afternoon tea service with delicate dessert towers.' },
      evening: { name: `Grand Promenade Farewell Light Show`, cat: 'sightseeing' as const, note: 'A breathtaking musical light installation to wrap up an unforgettable journey.' },
      latOffset: 0.002, lngOffset: 0.002
    }
  ];

  // Helper to build day plans for a given template theme
  const buildDays = (paceType: 'relaxed' | 'balanced' | 'active', styleOffset: number): DayPlan[] => {
    const days: DayPlan[] = [];

    for (let d = 1; d <= daysCount; d++) {
      const themeProto = dailyThemePrototypes[(d - 1 + styleOffset) % dailyThemePrototypes.length];
      const dayActs: Activity[] = [];

      // Morning
      dayActs.push({
        id: `act-${d}-1-${styleOffset}-${Date.now()}`,
        name: themeProto.morning.name,
        locationName: themeProto.district,
        category: themeProto.morning.cat,
        coordinates: [centerLat + themeProto.latOffset, centerLng + themeProto.lngOffset],
        durationMinutes: 120,
        timeOfDay: 'morning',
        notes: `Activities: ${themeProto.morning.note}\nTips: Best photo light in early morning. ${partyType === 'couple' ? 'Romantic atmosphere.' : partyType === 'family' ? 'Family-friendly with easy walking.' : 'Great for exploratory strolling.'}${instructionNote}`,
        photoUrl: getRandomPlacePhoto(themeProto.morning.name, themeProto.morning.cat),
        booking: undefined
      });

      // Afternoon
      dayActs.push({
        id: `act-${d}-2-${styleOffset}-${Date.now()}`,
        name: themeProto.afternoon.name,
        locationName: themeProto.district,
        category: themeProto.afternoon.cat,
        coordinates: [centerLat + themeProto.latOffset - 0.002, centerLng + themeProto.lngOffset + 0.003],
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        notes: `Activities: ${themeProto.afternoon.note}\nTips: Reserve a table in advance during peak hours.${instructionNote}`,
        photoUrl: getRandomPlacePhoto(themeProto.afternoon.name, themeProto.afternoon.cat),
        booking: undefined
      });

      // Evening (for balanced & active)
      if (paceType !== 'relaxed' || d % 2 === 1) {
        dayActs.push({
          id: `act-${d}-3-${styleOffset}-${Date.now()}`,
          name: themeProto.evening.name,
          locationName: themeProto.district,
          category: themeProto.evening.cat,
          coordinates: [centerLat + themeProto.latOffset + 0.003, centerLng + themeProto.lngOffset - 0.002],
          durationMinutes: 120,
          timeOfDay: 'evening',
          notes: `Activities: ${themeProto.evening.note}\nTips: Arrive 30 mins before sunset for breathtaking golden hour views.${instructionNote}`,
          photoUrl: getRandomPlacePhoto(themeProto.evening.name, themeProto.evening.cat),
          booking: undefined
        });
      }

      days.push({
        dayNumber: d,
        title: `Day ${d}: ${themeProto.theme}`,
        theme: themeProto.theme,
        activities: sortActivitiesByTime(dayActs),
        notes: `Enjoy a ${paceType} pace through ${themeProto.district} tailored for ${partyType} travelers.${instructionNote}`
      });
    }

    return days;
  };

  // Template 1: Curated Highlights & Balanced Pace (100% of target budget)
  const template1Days = buildDays('balanced', 0);
  const tpl1Locations = Array.from(new Set(template1Days.flatMap(d => d.activities.map(a => a.name.split(' (')[0].trim())))).slice(0, 6);
  const template1: AITripTemplate = {
    id: 'tpl-curated-balanced',
    title: `The Essential ${cityName} Discovery`,
    tagline: `A harmonious blend of iconic highlights, scenic nature, and signature local flavors.`,
    summary: `Designed for ${partyType} travelers seeking a well-balanced narrative through ${cityName}. This blueprint covers iconic landmarks alongside authentic culinary spots with smooth pacing matching your exact budget of ${formatCurrency(budget, currency)}.${instructionNote}`,
    style: partyType === 'couple' ? 'Romantic Trail' : partyType === 'family' ? 'Family Explorer' : partyType === 'friends' ? 'Friends Trail' : 'Solo Discovery',
    pace: 'Balanced',
    budget,
    budgetTier: 'Target Budget',
    vibeHighlights: vibes.length > 0 ? vibes.slice(0, 3) : ['Culture', 'Nature', 'Food & Culinary'],
    keyLocations: tpl1Locations,
    days: template1Days,
    specialInstructions: specialInstructions?.trim() || undefined,
    startDate,
    endDate,
    centerCoordinates: destinationCenter
  };

  // Template 2: Coastal & Serene Vibe (~85% of budget, high value)
  const budget2 = Math.round(budget * 0.85);
  const template2Days = buildDays('relaxed', 1);
  const tpl2Locations = Array.from(new Set(template2Days.flatMap(d => d.activities.map(a => a.name.split(' (')[0].trim())))).slice(0, 6);
  const template2: AITripTemplate = {
    id: 'tpl-coastal-serene',
    title: `The Coastal & Serene ${cityName} Getaway`,
    tagline: `Unrushed mornings, coastal viewpoints, wellness moments, and scenic dinners.`,
    summary: `Tailored for travelers who value mindful immersion over rushing between sights. Experience relaxed mornings, coastal paths, local teahouses, and sunset vistas in ${cityName} at a comfortable value-optimized budget of ${formatCurrency(budget2, currency)}.${instructionNote}`,
    style: 'Mindful & Coastal',
    pace: 'Relaxed',
    budget: budget2,
    budgetTier: 'Value Optimized',
    vibeHighlights: ['Beach & Coastal', 'Spiritual & Wellness', 'Scenic Sunset'],
    keyLocations: tpl2Locations,
    days: template2Days,
    specialInstructions: specialInstructions?.trim() || undefined,
    startDate,
    endDate,
    centerCoordinates: destinationCenter
  };

  // Template 3: Active Adventure & Hidden Gems (~115% of budget, premium experiences)
  const budget3 = Math.round(budget * 1.15);
  const template3Days = buildDays('active', 2);
  const tpl3Locations = Array.from(new Set(template3Days.flatMap(d => d.activities.map(a => a.name.split(' (')[0].trim())))).slice(0, 6);
  const template3: AITripTemplate = {
    id: 'tpl-adventure-explorer',
    title: `The Ultimate ${cityName} Adventurer & Hidden Gems`,
    tagline: `Panoramic viewpoints, active outdoor trails, offbeat artisan alleys, and authentic street food.`,
    summary: `An exhilarating route designed to maximize discovery. Takes you from breathtaking high-altitude viewpoints to vibrant back-alley markets and adrenaline-pumping excursions across ${cityName} within ${formatCurrency(budget3, currency)}.${instructionNote}`,
    style: 'Active Adventure',
    pace: 'Active',
    budget: budget3,
    budgetTier: 'Premium Experience',
    vibeHighlights: ['Adventure & Thrills', 'Hidden Gems', 'Connect with Nature'],
    keyLocations: tpl3Locations,
    days: template3Days,
    specialInstructions: specialInstructions?.trim() || undefined,
    startDate,
    endDate,
    centerCoordinates: destinationCenter
  };

  return [template1, template2, template3];
}


