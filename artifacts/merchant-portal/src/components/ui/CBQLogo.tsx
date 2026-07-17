interface CBQLogoProps {
  variant?: "full" | "mark";
  className?: string;
  /** force light text/colors regardless of context */
  light?: boolean;
}

/**
 * Commercial Bank of Qatar – Portal Logo
 * Full variant: mark + wordmark stacked
 * Mark variant: icon only (sidebar collapsed / favicon use)
 */
export function CBQLogo({ variant = "full", className = "", light = false }: CBQLogoProps) {
  const red = "#C8102E";
  const textColor = light ? "#FFFFFF" : "#1A1A2E";

  if (variant === "mark") {
    return (
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Commercial Bank of Qatar"
      >
        {/* Outer ring */}
        <circle cx="20" cy="20" r="19" stroke={red} strokeWidth="2" fill="none" />
        {/* Stylised CB ligature */}
        <path
          d="M14 13 C14 13 10 16 10 20 C10 24 14 27 14 27 L16 27 C16 27 12 24 12 20 C12 16 16 13 16 13 Z"
          fill={red}
        />
        <path
          d="M17 13 H22 C25.3 13 28 15.7 28 19 C28 20.7 27.3 22.2 26.2 23.3 C27.3 24.4 28 25.9 28 27.5 C28 30.5 25.5 33 22.5 33 H17 V30 H22.5 C23.9 30 25 28.9 25 27.5 C25 26.1 23.9 25 22.5 25 H17 V22 H22 C23.7 22 25 20.7 25 19 C25 17.3 23.7 16 22 16 H17 Z"
          fill={red}
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 240 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Commercial Bank of Qatar"
    >
      {/* Logo mark */}
      <circle cx="28" cy="28" r="26" stroke={red} strokeWidth="2.5" fill="none" />
      <path
        d="M19 19 C19 19 14 22.5 14 28 C14 33.5 19 37 19 37 L21.5 37 C21.5 37 16.5 33.5 16.5 28 C16.5 22.5 21.5 19 21.5 19 Z"
        fill={red}
      />
      <path
        d="M23 19 H29.5 C33.6 19 37 22.4 37 26.5 C37 28.6 36.1 30.5 34.7 31.8 C36.1 33.1 37 35 37 37.1 C37 41 33.9 44 30 44 H23 V40.5 H30 C31.9 40.5 33.5 39 33.5 37.1 C33.5 35.2 31.9 33.7 30 33.7 H23 V30.2 H29.5 C31.4 30.2 33 28.5 33 26.5 C33 24.5 31.4 22.8 29.5 22.8 H23 Z"
        fill={red}
      />

      {/* Wordmark */}
      <text
        x="64"
        y="24"
        fontFamily="'Inter', 'Segoe UI', sans-serif"
        fontWeight="700"
        fontSize="13"
        fill={red}
        letterSpacing="1"
      >
        COMMERCIAL BANK
      </text>
      <text
        x="64"
        y="38"
        fontFamily="'Inter', 'Segoe UI', sans-serif"
        fontWeight="400"
        fontSize="10"
        fill={light ? "rgba(255,255,255,0.75)" : "#666"}
        letterSpacing="0.5"
      >
        Merchant Portal
      </text>
      <text
        x="64"
        y="50"
        fontFamily="'Noto Naskh Arabic', 'Arial', sans-serif"
        fontWeight="400"
        fontSize="9"
        fill={light ? "rgba(255,255,255,0.55)" : "#999"}
      >
        البنك التجاري
      </text>
    </svg>
  );
}
