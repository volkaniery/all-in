import React from 'react';
import type { CategoryTheme } from '../styles/categoryThemes';

interface PixelSceneBackgroundProps {
  theme: CategoryTheme;
}

/**
 * Full-bleed atmospheric retro pixel-art SVG backdrop (160x90 pixel grid, crispEdges).
 * Every category renders a distinct pixel scene + cohesive dark palette.
 */
export const PixelSceneBackground: React.FC<PixelSceneBackgroundProps> = ({ theme }) => {
  const renderSceneArt = () => {
    switch (theme.key) {
      case 'WORLD GEOGRAPHY':
        return (
          <>
            {/* Pixel stars */}
            <rect x="18" y="10" width="1" height="1" fill="#8BBCE8" opacity="0.7" />
            <rect x="44" y="16" width="1" height="1" fill="#8BBCE8" opacity="0.5" />
            <rect x="112" y="12" width="1" height="1" fill="#8BBCE8" opacity="0.7" />
            <rect x="140" y="20" width="1" height="1" fill="#8BBCE8" opacity="0.6" />
            {/* Pixel drifting clouds */}
            <g fill="#2B466B" opacity="0.7">
              <rect x="8" y="24" width="26" height="2" />
              <rect x="12" y="22" width="16" height="2" />
              <rect x="108" y="28" width="32" height="2" />
              <rect x="116" y="26" width="18" height="2" />
            </g>
            {/* Tiny pixel plane + dotted contrail */}
            <rect x="34" y="42" width="7" height="1" fill="#9BC9ED" />
            <rect x="36" y="41" width="2" height="1" fill="#9BC9ED" />
            <rect x="43" y="42" width="4" height="1" fill="#5CC8FF" opacity="0.45" />
            <rect x="49" y="42" width="3" height="1" fill="#5CC8FF" opacity="0.3" />
            <rect x="54" y="42" width="2" height="1" fill="#5CC8FF" opacity="0.2" />
            {/* Stepped pixel mountain peaks */}
            <polygon points="10,90 42,56 74,90" fill="#182C47" />
            <polygon points="34,64 42,56 50,64 46,66 42,63 38,66" fill="#7EAED6" opacity="0.55" />
            <polygon points="62,90 104,48 148,90" fill="#1B3252" />
            <polygon points="94,58 104,48 114,58 109,60 104,56 99,60" fill="#9BC9ED" opacity="0.6" />
            {/* Pixel mist band */}
            <rect x="0" y="82" width="160" height="8" fill="#132238" opacity="0.85" />
          </>
        );

      case 'SCIENCE & NATURE':
        return (
          <>
            {/* Pixel constellation & ringed planet */}
            <g fill="#4EE08A" opacity="0.6">
              <rect x="24" y="14" width="2" height="2" />
              <rect x="42" y="22" width="1" height="1" />
              <rect x="58" y="16" width="2" height="2" />
              <rect x="122" y="18" width="6" height="6" rx="0" opacity="0.35" />
              <rect x="118" y="20" width="14" height="2" opacity="0.55" />
            </g>
            {/* Glowing fireflies */}
            <rect x="20" y="62" width="2" height="2" fill="#4EE08A" opacity="0.7" />
            <rect x="134" y="58" width="2" height="2" fill="#4EE08A" opacity="0.65" />
            <rect x="86" y="66" width="1" height="1" fill="#4EE08A" opacity="0.8" />
            {/* Stepped pixel pine forest horizon */}
            {[6, 18, 30, 44, 110, 124, 138, 150].map((x, i) => {
              const h = 16 + (i % 3) * 6;
              const y = 90 - h;
              return (
                <g key={x} fill="#0F2621">
                  <rect x={x + 4} y={y} width="2" height="3" />
                  <rect x={x + 2} y={y + 3} width="6" height="4" />
                  <rect x={x} y={y + 7} width="10" height={h - 7} />
                </g>
              );
            })}
            <rect x="0" y="84" width="160" height="6" fill="#091A16" />
          </>
        );

      case 'HISTORY':
        return (
          <>
            {/* Pixel crescent moon & desert stars */}
            <rect x="128" y="14" width="6" height="6" fill="#F0AE4A" opacity="0.55" />
            <rect x="130" y="14" width="4" height="4" fill={theme.skyTop} />
            <rect x="26" y="16" width="1" height="1" fill="#F0AE4A" opacity="0.6" />
            <rect x="66" y="12" width="1" height="1" fill="#F0AE4A" opacity="0.5" />
            {/* Stepped pixel pyramids & ancient dunes */}
            <polygon points="14,90 48,54 82,90" fill="#2A1D15" />
            <polygon points="48,54 82,90 56,90" fill="#3D2A1D" opacity="0.65" />
            <polygon points="78,90 118,46 156,90" fill="#302117" />
            <polygon points="118,46 156,90 128,90" fill="#473122" opacity="0.65" />
            {/* Horizon dune */}
            <rect x="0" y="82" width="160" height="8" fill="#1B130E" />
          </>
        );

      case 'CINEMA & TELEVISION':
        return (
          <>
            {/* Diagonal pixel projector beam */}
            <polygon points="0,12 160,44 160,64 0,20" fill="#F56E6E" opacity="0.06" />
            {/* Pixel marquee rooftop silhouette */}
            <rect x="10" y="62" width="24" height="28" fill="#1E1118" />
            <rect x="14" y="66" width="4" height="4" fill="#F56E6E" opacity="0.35" />
            <rect x="22" y="66" width="4" height="4" fill="#F56E6E" opacity="0.2" />
            <rect x="120" y="54" width="30" height="36" fill="#1E1118" />
            <rect x="124" y="58" width="22" height="4" fill="#F56E6E" opacity="0.3" />
            <rect x="38" y="72" width="80" height="18" fill="#160D12" />
            {/* Film sprocket strip along very bottom */}
            {Array.from({ length: 16 }).map((_, i) => (
              <rect
                key={i}
                x={i * 10 + 2}
                y="86"
                width="5"
                height="2"
                fill="#F56E6E"
                opacity="0.2"
              />
            ))}
          </>
        );

      case 'MUSIC':
        return (
          <>
            {/* Retro pixel halftone dots (inspired by arcade card reference) */}
            {Array.from({ length: 10 }).map((_, col) =>
              Array.from({ length: 5 }).map((__, row) => (
                <rect
                  key={`${col}-${row}`}
                  x={col * 16 + (row % 2 === 0 ? 4 : 12)}
                  y={row * 14 + 6}
                  width="3"
                  height="3"
                  fill="#DF7BFF"
                  opacity="0.1"
                />
              )),
            )}
            {/* Pixel equalizer bars along bottom horizon */}
            {[14, 24, 18, 32, 20, 12, 26, 36, 22, 16, 28, 18, 30, 20, 14, 24].map(
              (h, i) => (
                <g key={i}>
                  <rect
                    x={i * 10 + 1}
                    y={90 - h}
                    width="8"
                    height={h}
                    fill="#34205E"
                    opacity="0.7"
                  />
                  <rect
                    x={i * 10 + 1}
                    y={90 - h}
                    width="8"
                    height="2"
                    fill="#DF7BFF"
                    opacity="0.45"
                  />
                </g>
              ),
            )}
          </>
        );

      case 'LITERATURE':
        return (
          <>
            {/* Warm candlelit gothic study skyline */}
            <rect x="8" y="48" width="22" height="42" fill="#29181D" />
            <rect x="14" y="54" width="4" height="8" fill="#ECC76E" opacity="0.35" />
            <rect x="20" y="54" width="4" height="8" fill="#ECC76E" opacity="0.2" />
            <rect x="128" y="44" width="24" height="46" fill="#29181D" />
            <rect x="134" y="52" width="4" height="8" fill="#ECC76E" opacity="0.38" />
            <rect x="142" y="52" width="4" height="8" fill="#ECC76E" opacity="0.25" />
            {/* Floating ember sparks */}
            <rect x="46" y="22" width="2" height="2" fill="#ECC76E" opacity="0.4" />
            <rect x="108" y="28" width="2" height="2" fill="#ECC76E" opacity="0.35" />
            <rect x="0" y="82" width="160" height="8" fill="#1A1013" />
          </>
        );

      case 'TECHNOLOGY':
        return (
          <>
            {/* Crisp CRT dot grid & pixel circuit traces */}
            <g stroke="#42E3B4" strokeWidth="1" opacity="0.16" fill="none">
              <polyline points="0,24 28,24 36,32 52,32" />
              <polyline points="160,28 132,28 122,38 104,38" />
              <polyline points="0,72 34,72 44,62 64,62" />
              <polyline points="160,76 124,76 114,66 96,66" />
            </g>
            <g fill="#42E3B4" opacity="0.45">
              <rect x="52" y="31" width="2" height="2" />
              <rect x="102" y="37" width="2" height="2" />
              <rect x="64" y="61" width="2" height="2" />
              <rect x="94" y="65" width="2" height="2" />
            </g>
            <rect x="0" y="84" width="160" height="6" fill="#08101A" />
          </>
        );

      case 'SPORT':
        return (
          <>
            {/* Stadium floodlight towers */}
            <rect x="16" y="26" width="3" height="64" fill="#1F3626" />
            <rect x="11" y="22" width="13" height="5" fill="#A8E84C" opacity="0.35" />
            <rect x="141" y="26" width="3" height="64" fill="#1F3626" />
            <rect x="136" y="22" width="13" height="5" fill="#A8E84C" opacity="0.35" />
            {/* Stadium horizon & pitch stripes */}
            <rect x="0" y="76" width="160" height="14" fill="#142619" />
            <rect x="0" y="76" width="160" height="1" fill="#A8E84C" opacity="0.35" />
            <rect x="79" y="76" width="2" height="14" fill="#A8E84C" opacity="0.22" />
          </>
        );

      case 'ART & ARCHITECTURE':
        return (
          <>
            {/* Stepped pixel classical dome & colonnade */}
            <rect x="62" y="54" width="36" height="4" fill="#3B2942" />
            <rect x="68" y="48" width="24" height="6" fill="#3B2942" />
            <rect x="74" y="44" width="12" height="4" fill="#F59173" opacity="0.25" />
            <rect x="20" y="62" width="120" height="4" fill="#322238" />
            {[26, 42, 58, 74, 90, 106, 122, 134].map((x) => (
              <rect key={x} x={x} y="66" width="4" height="24" fill="#2A1D30" />
            ))}
            <rect x="0" y="84" width="160" height="6" fill="#1A121E" />
          </>
        );

      case 'FOOD & CULTURE':
        return (
          <>
            {/* Hanging glowing izakaya pixel lanterns */}
            {[24, 132].map((x) => (
              <g key={x}>
                <rect x={x + 2} y="0" width="1" height="18" fill="#5E3B2B" />
                <rect x={x} y="18" width="5" height="9" fill="#F79D42" opacity="0.45" />
                <rect x={x + 1} y="20" width="3" height="5" fill="#FFD18A" opacity="0.5" />
              </g>
            ))}
            {/* Stepped pixel tiled rooftops */}
            <rect x="0" y="74" width="44" height="16" fill="#261812" />
            <rect x="4" y="70" width="36" height="4" fill="#38221A" />
            <rect x="116" y="74" width="44" height="16" fill="#261812" />
            <rect x="120" y="70" width="36" height="4" fill="#38221A" />
            <rect x="0" y="84" width="160" height="6" fill="#1A100C" />
          </>
        );

      default:
        // DEFAULT: Wonderhop-inspired atmospheric pixel twilight sky, clouds, peaks & floating balloon
        return (
          <>
            <rect x="20" y="12" width="1" height="1" fill="#E8B042" opacity="0.7" />
            <rect x="52" y="18" width="1" height="1" fill="#C4D3F0" opacity="0.6" />
            <rect x="118" y="14" width="1" height="1" fill="#E8B042" opacity="0.7" />
            <rect x="142" y="22" width="1" height="1" fill="#C4D3F0" opacity="0.5" />
            {/* Layered pixel clouds */}
            <g fill="#2F3C59" opacity="0.75">
              <rect x="4" y="26" width="38" height="2" />
              <rect x="12" y="24" width="22" height="2" />
              <rect x="112" y="30" width="40" height="2" />
              <rect x="120" y="28" width="24" height="2" />
              <rect x="60" y="38" width="36" height="2" opacity="0.45" />
            </g>
            {/* Tiny pixel hot-air balloon */}
            <g>
              <rect x="126" y="44" width="6" height="6" fill="#D99B4E" opacity="0.85" />
              <rect x="128" y="44" width="2" height="6" fill="#F2E4C9" opacity="0.85" />
              <rect x="127" y="50" width="4" height="2" fill="#8C6239" />
              <rect x="128" y="53" width="2" height="2" fill="#6B4A2B" />
            </g>
            {/* Snow-capped pixel mountain peaks */}
            <polygon points="18,90 54,58 90,90" fill="#1C2438" />
            <polygon points="46,66 54,58 62,66 58,68 54,65 50,68" fill="#B5C4E0" opacity="0.5" />
            <polygon points="74,90 108,62 142,90" fill="#202940" />
            <polygon points="101,69 108,62 115,69 111,71 108,68 105,71" fill="#B5C4E0" opacity="0.45" />
            <rect x="0" y="83" width="160" height="7" fill="#131826" opacity="0.9" />
          </>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden transition-colors duration-300 pointer-events-none"
      style={{ backgroundColor: theme.skyTop }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 160 90"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
        className="h-full w-full"
        style={{ imageRendering: 'pixelated' }}
      >
        {/* Stepped 3-band pixel sky */}
        <rect x="0" y="0" width="160" height="32" fill={theme.skyTop} />
        <rect x="0" y="32" width="160" height="32" fill={theme.skyMid} />
        <rect x="0" y="64" width="160" height="26" fill={theme.skyBot} />
        {renderSceneArt()}
      </svg>

      {/* Subtle retro CRT scanlines */}
      <div className="crt-scanlines absolute inset-0" />
    </div>
  );
};
