export function BrandMark({
  inverted = false,
  size = 'md',
}: {
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 40 : 34;

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="20" cy="20" r="18.5" fill="#C34740" stroke="#FFFEFA" strokeWidth="1.5" />
        <circle cx="20" cy="20" r="13.5" fill="#DFE4C9" />
        <path
          d="M13 26C13.5 18.5 19.5 13 27 12.5C26.5 20 20.5 25.5 13 26Z"
          fill="#285B3B"
        />
        <path
          d="M12.5 27.5C16.5 22.5 21 18.5 26 15.5"
          stroke="#1D472D"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M21 24.5C22.5 21.5 25.5 19.5 29 19.5C28 23 25 25 21 24.5Z"
          fill="#6F734B"
        />
      </svg>
      <span
        className={`font-editorial text-lg font-semibold tracking-tight leading-none whitespace-nowrap ${
          inverted ? 'text-[#FFFEFA]' : 'text-[#1D472D]'
        }`}
      >
        Nature Field
      </span>
    </span>
  );
}
