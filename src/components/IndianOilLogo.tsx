import React from 'react';

interface IndianOilLogoProps {
  className?: string;
}

export const IndianOilLogo: React.FC<IndianOilLogoProps> = ({ className = "w-16 h-20 sm:w-20 sm:h-24" }) => {
  return (
    <svg
      viewBox="0 0 200 230"
      className={`${className} object-contain filter drop-shadow-sm`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Indian Oil Corporation Logo"
    >
      <defs>
        <clipPath id="ioc-inner-circle-clip">
          <circle cx="100" cy="80" r="62" />
        </clipPath>
      </defs>

      {/* 1. Outer Deep Navy Ring */}
      <circle cx="100" cy="80" r="74" fill="#001B49" />

      {/* 2. Concentric White Gap Ring */}
      <circle cx="100" cy="80" r="71" fill="#FFFFFF" />

      {/* 3. Inner Deep Navy Ring */}
      <circle cx="100" cy="80" r="66" fill="#001B49" />

      {/* 4. Main Saffron/Orange Circle Content */}
      <circle cx="100" cy="80" r="62" fill="#F37021" />

      {/* 5. Center Navy Horizontal Band with Devanagari Text */}
      <g clipPath="url(#ioc-inner-circle-clip)">
        <rect x="10" y="61" width="180" height="38" fill="#001B49" />
        <text
          x="100"
          y="80"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#FFFFFF"
          fontSize="20"
          fontWeight="800"
          fontFamily="'Noto Sans Devanagari', 'Mangal', 'Kohinoor Devanagari', 'Segoe UI', system-ui, sans-serif"
          letterSpacing="0.5"
        >
          इंडियनऑयल
        </text>
      </g>

      {/* 6. English Text "IndianOil" Below the Emblem Circle */}
      <text
        x="100"
        y="195"
        textAnchor="middle"
        dominantBaseline="middle"
        fill="#001B49"
        fontSize="36"
        fontWeight="900"
        fontFamily="Arial, Helvetica, sans-serif"
        letterSpacing="-0.5"
      >
        IndianOil
      </text>
    </svg>
  );
};

export default IndianOilLogo;

