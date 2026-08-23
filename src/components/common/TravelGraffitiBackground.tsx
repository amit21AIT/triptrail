import React from 'react';

export const TravelGraffitiBackground: React.FC = () => {
  return (
    <div className="travel-graffiti-container" aria-hidden="true">
      <svg
        className="travel-graffiti-svg"
        viewBox="0 0 1440 900"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Top Left: Flight Route Curve with Plane */}
        <g className="graffiti-element flight-route-1">
          <path
            d="M -50,180 C 180,60 360,240 540,110 C 660,20 820,140 980,50"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="6 8"
            fill="none"
          />
          {/* Airplane at arc peak */}
          <g transform="translate(540, 110) rotate(-25)">
            <path
              d="M 0,-10 L 4,-3 L 14,0 L 4,3 L 0,10 L -2,4 L -8,0 L -2,-4 Z"
              fill="currentColor"
            />
          </g>
        </g>

        {/* Bottom Right: Second Flight Trajectory */}
        <g className="graffiti-element flight-route-2">
          <path
            d="M 600,850 C 780,680 1020,780 1200,620 C 1340,500 1480,640 1600,560"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="6 8"
            fill="none"
          />
          <g transform="translate(1200, 620) rotate(-35)">
            <path
              d="M 0,-10 L 4,-3 L 14,0 L 4,3 L 0,10 L -2,4 L -8,0 L -2,-4 Z"
              fill="currentColor"
            />
          </g>
        </g>

        {/* Passport Stamp 1: Tokyo Arrival (Top Left) */}
        <g transform="translate(140, 120) rotate(-12)" className="graffiti-stamp">
          <circle cx="0" cy="0" r="46" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="0" cy="0" r="41" stroke="currentColor" strokeWidth="1" />
          <text x="0" y="-20" textAnchor="middle" fill="currentColor" fontSize="8" fontWeight="800" letterSpacing="2">
            PASSPORT CONTROL
          </text>
          <path d="M -30,-8 L 30,-8" stroke="currentColor" strokeWidth="1" />
          <text x="0" y="4" textAnchor="middle" fill="currentColor" fontSize="13" fontWeight="900" letterSpacing="1">
            TOKYO • HND
          </text>
          <path d="M -30,12 L 30,12" stroke="currentColor" strokeWidth="1" />
          <text x="0" y="24" textAnchor="middle" fill="currentColor" fontSize="8" fontWeight="700" letterSpacing="1">
            ENTRY VISA • 2026
          </text>
        </g>

        {/* London Big Ben Tower (Upper Left Margin) */}
        <g transform="translate(65, 290) scale(0.85)" className="graffiti-landmark">
          <line x1="0" y1="-56" x2="0" y2="-46" stroke="currentColor" strokeWidth="1" />
          <path d="M 0 -46 L -7 -30 L 7 -30 Z" stroke="currentColor" strokeWidth="1" fill="none" />
          <rect x="-10" y="-30" width="20" height="18" stroke="currentColor" strokeWidth="1" fill="none" />
          <circle cx="0" cy="-21" r="6" stroke="currentColor" strokeWidth="1" fill="none" />
          <line x1="0" y1="-21" x2="0" y2="-25" stroke="currentColor" strokeWidth="0.8" />
          <line x1="0" y1="-21" x2="3" y2="-21" stroke="currentColor" strokeWidth="0.8" />
          <path d="M -9 -12 L -9 28 L 9 28 L 9 -12 Z" stroke="currentColor" strokeWidth="1" fill="none" />
          <line x1="-4" y1="-10" x2="-4" y2="26" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 2" />
          <line x1="0" y1="-10" x2="0" y2="26" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 2" />
          <line x1="4" y1="-10" x2="4" y2="26" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 2" />
          <line x1="-14" y1="28" x2="14" y2="28" stroke="currentColor" strokeWidth="1" />
          <text x="0" y="37" textAnchor="middle" fill="currentColor" fontSize="6.5" fontWeight="800" letterSpacing="1.2">LONDON</text>
        </g>

        {/* Mountain Peaks Silhouette Doodle (Left Center) */}
        <g transform="translate(60, 480)" className="graffiti-mountains">
          <path
            d="M 0,55 L 35,15 L 55,38 L 85,0 L 130,55 Z"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
            strokeLinejoin="round"
          />
          <path d="M 28,24 L 35,15 L 42,24 L 38,28 L 32,26 Z" fill="currentColor" opacity="0.45" />
          <path d="M 76,14 L 85,0 L 94,14 L 88,18 L 82,15 Z" fill="currentColor" opacity="0.45" />
        </g>

        {/* Passport Stamp 2: Paris Departure (Bottom Left) */}
        <g transform="translate(180, 730) rotate(15)" className="graffiti-stamp">
          <rect x="-55" y="-35" width="110" height="70" rx="8" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 3" />
          <rect x="-50" y="-30" width="100" height="60" rx="6" stroke="currentColor" strokeWidth="1" />
          <text x="0" y="-12" textAnchor="middle" fill="currentColor" fontSize="8" fontWeight="800" letterSpacing="1.5">
            REPUBLIQUE FRANÇAISE
          </text>
          <text x="0" y="7" textAnchor="middle" fill="currentColor" fontSize="14" fontWeight="900" letterSpacing="2">
            PARIS CDG
          </text>
          <text x="0" y="22" textAnchor="middle" fill="currentColor" fontSize="8" fontWeight="600" letterSpacing="1">
            ★ IMMIGRATION ★
          </text>
        </g>

        {/* Polaroid Frame Doodle (Far Bottom Left) */}
        <g transform="translate(70, 810) rotate(-8)" className="graffiti-polaroid">
          <rect x="0" y="0" width="44" height="52" rx="3" stroke="currentColor" strokeWidth="1.2" fill="none" />
          <rect x="4" y="4" width="36" height="34" rx="1" stroke="currentColor" strokeWidth="0.8" fill="none" />
          <circle cx="22" cy="20" r="5" stroke="currentColor" strokeWidth="0.8" fill="none" />
        </g>

        {/* Japanese Torii Gate (Bottom Left Center) */}
        <g transform="translate(340, 810) scale(0.85)" className="graffiti-landmark">
          <path d="M -26 -16 C -12 -19, 12 -19, 26 -16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M -22 -11 L 22 -11" stroke="currentColor" strokeWidth="1.2" />
          <line x1="-14" y1="-11" x2="-16" y2="18" stroke="currentColor" strokeWidth="1.8" />
          <line x1="14" y1="-11" x2="16" y2="18" stroke="currentColor" strokeWidth="1.8" />
          <rect x="-3" y="-15" width="6" height="5" stroke="currentColor" strokeWidth="0.8" fill="currentColor" opacity="0.35" />
          <line x1="-24" y1="18" x2="24" y2="18" stroke="currentColor" strokeWidth="0.9" />
          <text x="0" y="27" textAnchor="middle" fill="currentColor" fontSize="6" fontWeight="800" letterSpacing="1.5">KYOTO</text>
        </g>

        {/* Coordinates Watermark (Top Center) */}
        <g transform="translate(720, 65)" className="graffiti-coords">
          <text x="0" y="0" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="700" letterSpacing="4">
            35°41'22"N • 139°41'30"E
          </text>
        </g>

        {/* Hot Air Balloon Doodle (Mid-Left Upper) */}
        <g transform="translate(490, 220)" className="graffiti-balloon">
          <ellipse cx="0" cy="0" rx="16" ry="21" stroke="currentColor" strokeWidth="1.2" fill="none" />
          <path d="M -9,-17 C -3,-10 -3,10 -9,17" stroke="currentColor" strokeWidth="0.8" fill="none" />
          <path d="M 9,-17 C 3,-10 3,10 9,17" stroke="currentColor" strokeWidth="0.8" fill="none" />
          <path d="M -5,21 L -3,28 M 5,21 L 3,28" stroke="currentColor" strokeWidth="0.8" />
          <rect x="-4" y="28" width="8" height="6" rx="1" stroke="currentColor" strokeWidth="1" fill="none" />
        </g>

        {/* Passport Stamp 3: New York JFK (Top Right) */}
        <g transform="translate(1280, 120) rotate(8)" className="graffiti-stamp">
          <polygon
            points="0,-48 34,-34 48,0 34,34 0,48 -34,34 -48,0 -34,-34"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <text x="0" y="-14" textAnchor="middle" fill="currentColor" fontSize="7.5" fontWeight="800" letterSpacing="1.5">
            UNITED STATES
          </text>
          <text x="0" y="5" textAnchor="middle" fill="currentColor" fontSize="12" fontWeight="900" letterSpacing="1.5">
            NEW YORK JFK
          </text>
          <text x="0" y="22" textAnchor="middle" fill="currentColor" fontSize="8" fontWeight="700">
            2026 • ADMITTED
          </text>
        </g>

        {/* Taj Mahal Dome & Minarets (Upper Right Margin) */}
        <g transform="translate(1360, 270) scale(0.82)" className="graffiti-landmark">
          <line x1="0" y1="-42" x2="0" y2="-34" stroke="currentColor" strokeWidth="1" />
          <circle cx="0" cy="-43" r="1.2" fill="currentColor" />
          <path d="M 0 -34 C -13 -34, -19 -19, -17 -7 L 17 -7 C 19 -19, 13 -34, 0 -34 Z" stroke="currentColor" strokeWidth="1.2" fill="none" />
          <rect x="-21" y="-7" width="42" height="26" stroke="currentColor" strokeWidth="1" fill="none" />
          <path d="M -10 19 L -10 4 C -10 -4, 10 -4, 10 4 L 10 19" stroke="currentColor" strokeWidth="1.2" fill="none" />
          <line x1="-30" y1="-26" x2="-30" y2="19" stroke="currentColor" strokeWidth="1" />
          <circle cx="-30" cy="-28" r="2.2" stroke="currentColor" strokeWidth="0.8" fill="none" />
          <line x1="-32" y1="-10" x2="-28" y2="-10" stroke="currentColor" strokeWidth="0.8" />
          <line x1="-32" y1="4" x2="-28" y2="4" stroke="currentColor" strokeWidth="0.8" />
          <line x1="30" y1="-26" x2="30" y2="19" stroke="currentColor" strokeWidth="1" />
          <circle cx="30" cy="-28" r="2.2" stroke="currentColor" strokeWidth="0.8" fill="none" />
          <line x1="28" y1="-10" x2="32" y2="-10" stroke="currentColor" strokeWidth="0.8" />
          <line x1="28" y1="4" x2="32" y2="4" stroke="currentColor" strokeWidth="0.8" />
          <line x1="-38" y1="19" x2="38" y2="19" stroke="currentColor" strokeWidth="1" />
          <text x="0" y="28" textAnchor="middle" fill="currentColor" fontSize="6.5" fontWeight="800" letterSpacing="1.5">AGRA</text>
        </g>

        {/* Compass Rose (Center Right Margin) */}
        <g transform="translate(1380, 450)" className="graffiti-compass">
          <circle cx="0" cy="0" r="48" stroke="currentColor" strokeWidth="1" strokeDasharray="2 4" />
          <circle cx="0" cy="0" r="38" stroke="currentColor" strokeWidth="1.2" />
          <path d="M 0,-38 L 6,-10 L 0,-2 L -6,-10 Z" fill="currentColor" />
          <path d="M 0,38 L 6,10 L 0,2 L -6,10 Z" fill="currentColor" opacity="0.4" />
          <path d="M 38,0 L 10,6 L 2,0 L 10,-6 Z" fill="currentColor" opacity="0.6" />
          <path d="M -38,0 L -10,6 L -2,0 L -10,-6 Z" fill="currentColor" opacity="0.4" />
          <text x="0" y="-43" textAnchor="middle" fill="currentColor" fontSize="8" fontWeight="900">N</text>
          <text x="0" y="51" textAnchor="middle" fill="currentColor" fontSize="8" fontWeight="900">S</text>
          <text x="48" y="3" textAnchor="start" fill="currentColor" fontSize="8" fontWeight="900">E</text>
          <text x="-48" y="3" textAnchor="end" fill="currentColor" fontSize="8" fontWeight="900">W</text>
        </g>

        {/* Paris Eiffel Tower Architectural Line Art (Lower Right Margin) */}
        <g transform="translate(1300, 630) scale(0.9)" className="graffiti-landmark">
          {/* Spire & Beacon Rays */}
          <line x1="0" y1="-75" x2="0" y2="-62" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="0" cy="-76" r="1.5" fill="currentColor" />
          <line x1="-6" y1="-80" x2="-2" y2="-77" stroke="currentColor" strokeWidth="0.75" strokeDasharray="1 2" />
          <line x1="6" y1="-80" x2="2" y2="-77" stroke="currentColor" strokeWidth="0.75" strokeDasharray="1 2" />
          {/* Dome / Top Platform */}
          <path d="M -3 -62 L 3 -62 L 4 -54 L -4 -54 Z" stroke="currentColor" strokeWidth="1" fill="none" />
          <rect x="-6" y="-54" width="12" height="3" rx="0.5" stroke="currentColor" strokeWidth="0.9" fill="none" />
          {/* Upper Tower Taper Section */}
          <path d="M -3 -51 L -7 -28 L 7 -28 L 3 -51 Z" stroke="currentColor" strokeWidth="1" fill="none" />
          <line x1="-4" y1="-42" x2="4" y2="-42" stroke="currentColor" strokeWidth="0.7" />
          <line x1="-5" y1="-35" x2="5" y2="-35" stroke="currentColor" strokeWidth="0.7" />
          <line x1="-3" y1="-51" x2="6" y2="-30" stroke="currentColor" strokeWidth="0.6" strokeDasharray="2 2" />
          <line x1="3" y1="-51" x2="-6" y2="-30" stroke="currentColor" strokeWidth="0.6" strokeDasharray="2 2" />
          {/* Middle Platform */}
          <rect x="-12" y="-28" width="24" height="4" rx="0.5" stroke="currentColor" strokeWidth="1" fill="none" />
          {/* Lower Tower Section */}
          <path d="M -9 -24 L -20 20 L -10 20 L -4 -24 Z" stroke="currentColor" strokeWidth="1" fill="none" />
          <path d="M 9 -24 L 20 20 L 10 20 L 4 -24 Z" stroke="currentColor" strokeWidth="1" fill="none" />
          <line x1="-6" y1="-10" x2="6" y2="-10" stroke="currentColor" strokeWidth="0.75" />
          <line x1="-8" y1="5" x2="8" y2="5" stroke="currentColor" strokeWidth="0.75" />
          {/* Base Grand Arch */}
          <path d="M -12 20 C -12 2, 12 2, 12 20" stroke="currentColor" strokeWidth="1.2" fill="none" />
          {/* Ground Base Pillars */}
          <rect x="-24" y="20" width="10" height="3" rx="0.5" stroke="currentColor" strokeWidth="0.9" fill="none" />
          <rect x="14" y="20" width="10" height="3" rx="0.5" stroke="currentColor" strokeWidth="0.9" fill="none" />
          <line x1="-28" y1="23" x2="28" y2="23" stroke="currentColor" strokeWidth="0.8" opacity="0.6" />
          <text x="0" y="32" textAnchor="middle" fill="currentColor" fontSize="6.5" fontWeight="800" letterSpacing="1.5">PARIS</text>
        </g>

        {/* Rome Colosseum Arcade (Bottom Right Center) */}
        <g transform="translate(1140, 770) scale(0.85)" className="graffiti-landmark">
          <path d="M -28 15 L -28 -10 C -18 -15, 18 -15, 28 -10 L 28 15 Z" stroke="currentColor" strokeWidth="1.2" fill="none" />
          <path d="M -20 15 L -20 0 C -20 -4, -13 -4, -13 0 L -13 15" stroke="currentColor" strokeWidth="0.9" fill="none" />
          <path d="M -7 15 L -7 0 C -7 -4, 0 -4, 0 0 L 0 15" stroke="currentColor" strokeWidth="0.9" fill="none" />
          <path d="M 6 15 L 6 0 C 6 -4, 13 -4, 13 0 L 13 15" stroke="currentColor" strokeWidth="0.9" fill="none" />
          <path d="M 19 15 L 19 0 C 19 -4, 26 -4, 26 0 L 26 15" stroke="currentColor" strokeWidth="0.9" fill="none" />
          <line x1="-26" y1="-3" x2="26" y2="-3" stroke="currentColor" strokeWidth="0.75" />
          <line x1="-32" y1="15" x2="32" y2="15" stroke="currentColor" strokeWidth="1" />
          <text x="0" y="25" textAnchor="middle" fill="currentColor" fontSize="6.5" fontWeight="800" letterSpacing="1.5">ROMA</text>
        </g>

        {/* Vintage Postmark Waves (Bottom Far Right) */}
        <g transform="translate(1080, 830)" className="graffiti-waves">
          <path
            d="M 0,0 C 20,-12 40,12 60,0 C 80,-12 100,12 120,0 M 0,10 C 20,-2 40,22 60,10 C 80,-2 100,22 120,10 M 0,20 C 20,8 40,32 60,20 C 80,8 100,32 120,20"
            stroke="currentColor"
            strokeWidth="1.2"
            fill="none"
          />
        </g>
      </svg>
    </div>
  );
};
