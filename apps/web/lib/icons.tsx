export function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}

export function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M5 19 19 5" />
    </svg>
  );
}

export function EnglishIcon() {
  return (
    <svg viewBox="0 0 60 30" aria-hidden="true" className="lang-icon">
      <path fill="#012169" d="M0 0h60v30H0z" />
      <path stroke="#fff" strokeWidth="6" d="M0 0l60 30M60 0L0 30" />
      <path stroke="#C8102E" strokeWidth="4" d="M0 0l60 30M60 0L0 30" />
      <path stroke="#fff" strokeWidth="10" d="M30 0v30M0 15h60" />
      <path stroke="#C8102E" strokeWidth="6" d="M30 0v30M0 15h60" />
    </svg>
  );
}

export function ArabicIcon() {
  return (
    <svg viewBox="0 0 300 200" aria-hidden="true" className="lang-icon">
      <rect width="300" height="200" fill="#006C35" />
      <text
        x="150"
        y="72"
        textAnchor="middle"
        fill="#fff"
        fontSize="32"
        fontWeight="700"
        style={{ fontFamily: "var(--font-arabic), Tahoma, sans-serif" }}
      >
        لا إله إلا الله
      </text>
      <text
        x="150"
        y="108"
        textAnchor="middle"
        fill="#fff"
        fontSize="32"
        fontWeight="700"
        style={{ fontFamily: "var(--font-arabic), Tahoma, sans-serif" }}
      >
        محمد رسول الله
      </text>
      <polygon points="28,148 196,144 196,154" fill="#fff" />
      <rect x="192" y="136" width="6" height="26" fill="#fff" />
      <rect x="198" y="145" width="24" height="8" rx="2" fill="#fff" />
      <circle cx="228" cy="149" r="6" fill="#fff" />
    </svg>
  );
}
