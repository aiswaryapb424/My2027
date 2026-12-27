export const BotanicalBranch = ({ className = 'w-24 h-24 text-[#C6B7A2]/40' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M20 105C38 82 58 58 96 18"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M44 76C34 70 28 58 31 46C42 48 51 58 49 70"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M58 60C70 61 81 55 86 45C75 42 63 47 59 57"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M72 44C66 34 65 23 71 14C80 19 84 30 78 40"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M36 86C47 89 58 86 65 78C56 73 45 75 38 83"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const BotanicalDivider = ({ className = 'w-32 h-5 text-[#C6B7A2]' }) => (
  <svg
    viewBox="0 0 160 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path d="M4 10H64" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
    <path d="M96 10H156" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
    <path
      d="M80 4C83.5 7 83.5 13 80 16C76.5 13 76.5 7 80 4Z"
      stroke="currentColor"
      strokeWidth="1.1"
    />
    <circle cx="71" cy="10" r="1.5" fill="currentColor" />
    <circle cx="89" cy="10" r="1.5" fill="currentColor" />
  </svg>
);
