export function BrandMark({
  inverted = false,
  size = 'md',
}: {
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const iconSize = size === 'sm' ? 32 : size === 'lg' ? 44 : 40;

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/assets/nature-field-logo.png"
        alt=""
        width={iconSize}
        height={iconSize}
        className="shrink-0 object-contain"
      />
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
