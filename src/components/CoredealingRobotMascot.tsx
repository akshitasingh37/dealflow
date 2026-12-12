import React, { useId } from 'react';

export type RobotExpression =
  | 'idle'
  | 'welcome'
  | 'thinking'
  | 'searching'
  | 'success'
  | 'error';

interface CoredealingRobotMascotProps {
  expression?: RobotExpression;
  size?: 'floating' | 'header' | 'mini';
  isHovered?: boolean;
  lookOffset?: { x: number; y: number };
  disableFloat?: boolean;
  className?: string;
}

export function CoredealingRobotMascot({
  expression = 'idle',
  size = 'floating',
  isHovered = false,
  lookOffset = { x: 0, y: 0 },
  disableFloat = false,
  className = '',
}: CoredealingRobotMascotProps) {
  const uid = useId().replace(/:/g, '');

  const isHeader = size === 'header';
  const isMini = size === 'mini';
  const dimensions = isHeader
    ? 'w-11 h-11'
    : isMini
    ? 'w-7 h-7'
    : 'w-[86px] h-[96px] sm:w-[96px] sm:h-[106px]';

  // Clamp subtle eye gaze offset so eyes stay comfortably inside the dark visor
  const eyeDx = Math.max(-3.2, Math.min(3.2, lookOffset.x));
  const eyeDy = Math.max(-2.2, Math.min(2.2, lookOffset.y));

  // Derive active expression when hovering over an idle mascot
  const activeExpr: RobotExpression =
    isHovered && expression === 'idle' ? 'welcome' : expression;

  const isWavingActive = activeExpr === 'welcome' || isHovered;
  const isSuccess = activeExpr === 'success';
  const isThinking = activeExpr === 'thinking';
  const isSearching = activeExpr === 'searching';
  const isError = activeExpr === 'error';

  // Antenna orb color responds gently to state
  const antennaColor = isError
    ? '#F59E0B'
    : isSuccess
    ? '#34D399'
    : isSearching
    ? '#38BDF8'
    : '#60A5FA';

  const eyeMainColor = isError ? '#93C5FD' : isSuccess ? '#7DD3FC' : '#5CE1FF';

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${dimensions} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 120 136"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
      >
        <defs>
          {/* Soft 3D porcelain-white head & body gradient */}
          <radialGradient id={`${uid}-shell`} cx="35%" cy="22%" r="78%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="58%" stopColor="#F4F7FC" />
            <stop offset="88%" stopColor="#DCE6F5" />
            <stop offset="100%" stopColor="#C1D2EB" />
          </radialGradient>

          {/* Slightly cooler ceramic body gradient */}
          <linearGradient id={`${uid}-body`} x1="25%" y1="0%" x2="75%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#EEF3FB" />
            <stop offset="100%" stopColor="#CBD9EE" />
          </linearGradient>

          {/* Deep royal navy trim */}
          <linearGradient id={`${uid}-navy`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1B3C73" />
            <stop offset="55%" stopColor="#0E2240" />
            <stop offset="100%" stopColor="#08152A" />
          </linearGradient>

          {/* Royal blue decorative accent */}
          <linearGradient id={`${uid}-royal`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>

          {/* Glossy dark curved face visor */}
          <linearGradient id={`${uid}-visor`} x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#162E54" />
            <stop offset="45%" stopColor="#0C1D38" />
            <stop offset="100%" stopColor="#071225" />
          </linearGradient>

          {/* Subtle visor glass sheen */}
          <linearGradient id={`${uid}-sheen`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          {/* Glowing blue eye gradient */}
          <radialGradient id={`${uid}-eye`} cx="45%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#E0F7FF" />
            <stop offset="42%" stopColor={eyeMainColor} />
            <stop offset="100%" stopColor="#1D6FE2" />
          </radialGradient>

          {/* Soft glow filter for eyes & antenna */}
          <filter id={`${uid}-glow`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Subtle drop shadow for 3D depth */}
          <filter id={`${uid}-depth`} x="-15%" y="-15%" width="130%" height="135%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#0E2240" floodOpacity="0.16" />
          </filter>

          {/* Visor clip path for searching scanner beam */}
          <clipPath id={`${uid}-visor-clip`}>
            <rect x="28" y="34" width="64" height="39" rx="18" />
          </clipPath>
        </defs>

        {/* Ground Shadow (only on full floating mascot) */}
        {!isHeader && !isMini && (
          <ellipse
            cx="60"
            cy="128"
            rx="27"
            ry="5.5"
            fill="#0E2240"
            className={disableFloat ? 'opacity-25' : 'robot-shadow-anim'}
          />
        )}

        {/* Main Floating Companion Group */}
        <g
          className={
            disableFloat || isHeader || isMini
              ? isSuccess
                ? 'robot-success-bounce'
                : ''
              : isSuccess
              ? 'robot-success-bounce'
              : 'robot-float-anim'
          }
          filter={isMini ? undefined : `url(#${uid}-depth)`}
        >
          {/* Ambient soft royal-blue aura behind mascot */}
          {!isMini && (
            <circle
              cx="60"
              cy="62"
              r="42"
              fill="#3B82F6"
              opacity={isHovered || isSuccess ? 0.14 : 0.08}
              className="transition-opacity duration-300"
            />
          )}

          {/* === BODY, ARMS & FEET (hidden in tight mini/header if desired, kept compact for full charm) === */}
          <g>
            {/* Rounded Feet */}
            <g>
              {/* Left foot */}
              <rect
                x="41"
                y="108"
                width="14"
                height="11"
                rx="5.5"
                fill={`url(#${uid}-body)`}
                stroke="#C5D5EC"
                strokeWidth="1"
              />
              <path
                d="M42.5 115.5 C44 118.2, 52 118.2, 53.5 115.5"
                stroke={`url(#${uid}-navy)`}
                strokeWidth="3.2"
                strokeLinecap="round"
              />

              {/* Right foot */}
              <rect
                x="65"
                y="108"
                width="14"
                height="11"
                rx="5.5"
                fill={`url(#${uid}-body)`}
                stroke="#C5D5EC"
                strokeWidth="1"
              />
              <path
                d="M66.5 115.5 C68 118.2, 76 118.2, 77.5 115.5"
                stroke={`url(#${uid}-navy)`}
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </g>

            {/* Left Arm */}
            <g
              style={{
                transform: isSuccess
                  ? 'rotate(24deg)'
                  : isThinking
                  ? 'rotate(12deg)'
                  : 'rotate(0deg)',
                transformBox: 'fill-box',
                transformOrigin: '85% 20%',
                transition: 'transform 280ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {/* Shoulder joint */}
              <circle cx="34" cy="91" r="4.8" fill={`url(#${uid}-navy)`} />
              {/* Cute rounded arm & hand */}
              <path
                d="M32 90 C23 92, 20 100, 24 106 C27 110, 33 107, 34 101"
                fill={`url(#${uid}-body)`}
                stroke="#C5D5EC"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <circle cx="26.5" cy="105" r="4.2" fill={`url(#${uid}-shell)`} stroke="#C5D5EC" strokeWidth="1" />
            </g>

            {/* Right Arm (Waves cheerfully!) */}
            <g
              className={
                isWavingActive
                  ? 'robot-arm-wave-active'
                  : !isHeader && !isMini && activeExpr === 'idle'
                  ? 'robot-arm-wave-idle'
                  : ''
              }
              style={
                isSuccess
                  ? {
                      transform: 'rotate(-28deg)',
                      transformBox: 'fill-box',
                      transformOrigin: '20% 20%',
                      transition: 'transform 280ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }
                  : undefined
              }
            >
              {/* Shoulder joint */}
              <circle cx="86" cy="91" r="4.8" fill={`url(#${uid}-navy)`} />
              {/* Arm & waving hand */}
              <path
                d="M88 90 C97 92, 100 100, 96 106 C93 110, 87 107, 86 101"
                fill={`url(#${uid}-body)`}
                stroke="#C5D5EC"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <circle cx="93.5" cy="105" r="4.2" fill={`url(#${uid}-shell)`} stroke="#C5D5EC" strokeWidth="1" />
            </g>

            {/* Compact Rounded White Torso */}
            <path
              d="M36 86 C36 81, 43 79, 60 79 C77 79, 84 81, 84 86 L82 103 C81 110, 73 113, 60 113 C47 113, 39 110, 38 103 Z"
              fill={`url(#${uid}-body)`}
              stroke="#C9D8EE"
              strokeWidth="1.2"
            />

            {/* Navy Collar Ring */}
            <path
              d="M44 81.5 C50 84.5, 70 84.5, 76 81.5"
              stroke={`url(#${uid}-navy)`}
              strokeWidth="4.2"
              strokeLinecap="round"
            />

            {/* Chest Royal-Navy Core Emblem */}
            <rect
              x="48"
              y="89.5"
              width="24"
              height="13.5"
              rx="6.75"
              fill={`url(#${uid}-navy)`}
            />
            {/* Glowing Coredealing Chest Pill / Core Light */}
            <circle
              cx="55.5"
              cy="96.2"
              r="2.6"
              fill={isSuccess ? '#34D399' : '#60A5FA'}
              filter={`url(#${uid}-glow)`}
            />
            <rect
              x="61"
              y="94.6"
              width="7.5"
              height="3.2"
              rx="1.6"
              fill={`url(#${uid}-royal)`}
            />
            {/* Gloss highlight on belly */}
            <ellipse cx="47" cy="95" rx="2.8" ry="6" fill="#FFFFFF" opacity="0.55" />
          </g>

          {/* === OVERSIZED CUTE ROUNDED HEAD === */}
          <g
            className={activeExpr === 'idle' && !isHovered ? 'robot-head-sway' : ''}
            style={{
              transform: isThinking
                ? 'rotate(-5deg)'
                : isError
                ? 'rotate(4deg)'
                : isHovered
                ? 'rotate(2.5deg)'
                : undefined,
              transformBox: 'fill-box',
              transformOrigin: '50% 85%',
              transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Tiny Cute Antenna on Top */}
            <g>
              <path
                d="M54 22 C56 19, 64 19, 66 22"
                fill={`url(#${uid}-navy)`}
              />
              <line
                x1="60"
                y1="20"
                x2="60"
                y2="11.5"
                stroke="#1B3C73"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {/* Antenna glowing tip */}
              <circle
                cx="60"
                cy="9"
                r="5.2"
                fill={antennaColor}
                opacity="0.32"
                className="robot-antenna-glow"
              />
              <circle
                cx="60"
                cy="9"
                r="3.8"
                fill={antennaColor}
                filter={`url(#${uid}-glow)`}
              />
              <circle cx="58.7" cy="7.7" r="1.2" fill="#FFFFFF" opacity="0.9" />
            </g>

            {/* Left & Right Navy/Royal Ear Pods */}
            <rect x="13" y="42" width="10" height="22" rx="5" fill={`url(#${uid}-navy)`} />
            <rect x="15.5" y="47" width="3" height="12" rx="1.5" fill={`url(#${uid}-royal)`} />

            <rect x="97" y="42" width="10" height="22" rx="5" fill={`url(#${uid}-navy)`} />
            <rect x="101.5" y="47" width="3" height="12" rx="1.5" fill={`url(#${uid}-royal)`} />

            {/* Oversized Rounded Ceramic Head */}
            <rect
              x="19"
              y="21"
              width="82"
              height="61"
              rx="29"
              fill={`url(#${uid}-shell)`}
              stroke="#C8D7ED"
              strokeWidth="1.4"
            />

            {/* Royal Blue Forehead Crown Accent */}
            <path
              d="M48 22.8 C54 21.5, 66 21.5, 72 22.8"
              stroke={`url(#${uid}-royal)`}
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Soft 3D Specular Gloss Highlight on Upper Head */}
            <path
              d="M32 30 C39 24.5, 53 23.5, 68 25"
              stroke="#FFFFFF"
              strokeWidth="3.8"
              strokeLinecap="round"
              opacity="0.88"
            />

            {/* Glossy Dark Curved Visor Screen */}
            <rect
              x="27.5"
              y="33.5"
              width="65"
              height="40"
              rx="18.5"
              fill={`url(#${uid}-visor)`}
              stroke="#1E3F75"
              strokeWidth="1.8"
            />

            {/* Visor Top Glass Reflection */}
            <path
              d="M36 37.5 H84 C86 37.5, 87 42, 83 43.5 C68 47, 46 47, 36 43 C33 41.8, 34 37.5, 36 37.5 Z"
              fill={`url(#${uid}-sheen)`}
            />

            {/* Searching Mode Scanner Line inside Visor */}
            {isSearching && (
              <g clipPath={`url(#${uid}-visor-clip)`}>
                <rect
                  x="28"
                  y="49"
                  width="64"
                  height="3.5"
                  rx="1.75"
                  fill="#38BDF8"
                  filter={`url(#${uid}-glow)`}
                  className="robot-scan-line"
                />
                <rect
                  x="28"
                  y="43"
                  width="64"
                  height="14"
                  fill="#38BDF8"
                  opacity="0.12"
                  className="robot-scan-line"
                />
              </g>
            )}

            {/* === EXPRESSIVE GLOWING FACE === */}
            <g
              className={isThinking ? 'robot-think-gaze' : ''}
              style={{
                transform: `translate3d(${eyeDx}px, ${eyeDy}px, 0)`,
                transition: 'transform 160ms ease-out',
              }}
            >
              {/* Soft Cute Cheek Glows */}
              <ellipse
                cx="37"
                cy="60.5"
                rx="4.2"
                ry="2.2"
                fill={isSuccess ? '#34D399' : '#60A5FA'}
                opacity={isHovered || isSuccess || activeExpr === 'welcome' ? 0.38 : 0.16}
                className="transition-opacity duration-300"
              />
              <ellipse
                cx="83"
                cy="60.5"
                rx="4.2"
                ry="2.2"
                fill={isSuccess ? '#34D399' : '#60A5FA'}
                opacity={isHovered || isSuccess || activeExpr === 'welcome' ? 0.38 : 0.16}
                className="transition-opacity duration-300"
              />

              {/* EYES BY EXPRESSION */}
              {isSuccess ? (
                /* Excited happy sparkling curved eyes (^ ^) */
                <g filter={`url(#${uid}-glow)`}>
                  <path
                    d="M38 53 C41 44, 51 44, 54 53"
                    stroke="#7DD3FC"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M66 53 C69 44, 79 44, 82 53"
                    stroke="#7DD3FC"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {/* Tiny star sparkles */}
                  <circle cx="46" cy="43" r="1.4" fill="#FFFFFF" />
                  <circle cx="74" cy="43" r="1.4" fill="#FFFFFF" />
                </g>
              ) : activeExpr === 'welcome' ? (
                /* Happy bright eyes with friendly warmth */
                <g filter={`url(#${uid}-glow)`}>
                  <g className="robot-eye-blink">
                    <ellipse cx="46" cy="50.5" rx="7.6" ry="8.4" fill={`url(#${uid}-eye)`} />
                    <ellipse cx="74" cy="50.5" rx="7.6" ry="8.4" fill={`url(#${uid}-eye)`} />
                    {/* Happy lower lid curve */}
                    <path
                      d="M38 56.5 Q46 53 54 56.5"
                      stroke="#0C1D38"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M66 56.5 Q74 53 82 56.5"
                      stroke="#0C1D38"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    {/* Crisp specular catchlights */}
                    <circle cx="43.5" cy="47.5" r="2.4" fill="#FFFFFF" />
                    <circle cx="49" cy="51.2" r="1.1" fill="#FFFFFF" opacity="0.85" />
                    <circle cx="71.5" cy="47.5" r="2.4" fill="#FFFFFF" />
                    <circle cx="77" cy="51.2" r="1.1" fill="#FFFFFF" opacity="0.85" />
                  </g>
                </g>
              ) : isThinking ? (
                /* Thinking Mode: raised eyebrows + focused shifting eyes */
                <g>
                  <path
                    d="M39 40.5 Q46 37.5 52 40"
                    stroke="#93C5FD"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M68 41.5 Q74 38 81 39.5"
                    stroke="#93C5FD"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <g filter={`url(#${uid}-glow)`}>
                    <ellipse cx="46" cy="51" rx="6.8" ry="6.8" fill={`url(#${uid}-eye)`} />
                    <ellipse cx="74" cy="51" rx="6.8" ry="6.8" fill={`url(#${uid}-eye)`} />
                    <circle cx="44" cy="48.5" r="2.1" fill="#FFFFFF" />
                    <circle cx="72" cy="48.5" r="2.1" fill="#FFFFFF" />
                  </g>
                </g>
              ) : isSearching ? (
                /* Searching Mode: curious wide bright eyes */
                <g filter={`url(#${uid}-glow)`}>
                  <ellipse cx="46" cy="50.5" rx="7.6" ry="8.8" fill={`url(#${uid}-eye)`} />
                  <ellipse cx="74" cy="50.5" rx="7.6" ry="8.8" fill={`url(#${uid}-eye)`} />
                  {/* Inner focus ring */}
                  <circle cx="46" cy="50.5" r="4.2" stroke="#E0F7FF" strokeWidth="1.2" opacity="0.7" />
                  <circle cx="74" cy="50.5" r="4.2" stroke="#E0F7FF" strokeWidth="1.2" opacity="0.7" />
                  <circle cx="43.5" cy="47.2" r="2.3" fill="#FFFFFF" />
                  <circle cx="71.5" cy="47.2" r="2.3" fill="#FFFFFF" />
                </g>
              ) : isError ? (
                /* Error Mode: gentle concerned eyebrows and soft sympathetic eyes */
                <g>
                  <path
                    d="M39 43 L52 39.5"
                    stroke="#93C5FD"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M81 43 L68 39.5"
                    stroke="#93C5FD"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                  <g filter={`url(#${uid}-glow)`}>
                    <ellipse cx="46" cy="51.5" rx="6.6" ry="6.6" fill={`url(#${uid}-eye)`} />
                    <ellipse cx="74" cy="51.5" rx="6.6" ry="6.6" fill={`url(#${uid}-eye)`} />
                    <circle cx="44" cy="49.2" r="2" fill="#FFFFFF" />
                    <circle cx="72" cy="49.2" r="2" fill="#FFFFFF" />
                  </g>
                </g>
              ) : (
                /* Idle Mode: large adorable glowing blue eyes with natural blink */
                <g filter={`url(#${uid}-glow)`}>
                  <g className="robot-eye-blink">
                    <ellipse cx="46" cy="50.5" rx="7.2" ry="8.2" fill={`url(#${uid}-eye)`} />
                    <ellipse cx="74" cy="50.5" rx="7.2" ry="8.2" fill={`url(#${uid}-eye)`} />
                    {/* Glossy twin catchlights */}
                    <circle cx="43.5" cy="47.5" r="2.4" fill="#FFFFFF" />
                    <circle cx="48.8" cy="52" r="1.05" fill="#FFFFFF" opacity="0.85" />
                    <circle cx="71.5" cy="47.5" r="2.4" fill="#FFFFFF" />
                    <circle cx="76.8" cy="52" r="1.05" fill="#FFFFFF" opacity="0.85" />
                  </g>
                </g>
              )}

              {/* MOUTH BY EXPRESSION */}
              {isSuccess ? (
                <path
                  d="M52.5 61.5 Q60 68.5 67.5 61.5"
                  stroke="#7DD3FC"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  fill="none"
                  filter={`url(#${uid}-glow)`}
                />
              ) : isThinking ? (
                <path
                  d="M56 63.2 Q60 61.6 64 63.2"
                  stroke="#93C5FD"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : isSearching ? (
                <circle
                  cx="60"
                  cy="63"
                  r="2.4"
                  stroke="#7DD3FC"
                  strokeWidth="2.1"
                  fill="none"
                />
              ) : isError ? (
                <path
                  d="M55 64.8 Q60 61.2 65 64.8"
                  stroke="#93C5FD"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : (
                /* Friendly cute smile for idle & welcome */
                <path
                  d={
                    activeExpr === 'welcome'
                      ? 'M53.5 61.5 Q60 67.2 66.5 61.5'
                      : 'M55 62 Q60 66 65 62'
                  }
                  stroke="#7DD3FC"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  fill="none"
                  filter={`url(#${uid}-glow)`}
                />
              )}
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
