export function LeafMark({ className = 'w-3.5 h-4 ml-0.5 -mt-2.5' }) {
  return (
    <svg
      viewBox="0 0 20 24"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 pointer-events-none select-none ${className}`}
    >
      <path
        d="M18 2C9 3 3 10 2 18C2 20 4 22 7 22C14 22 19 15 19 6C19 4 19 3 18 2Z"
        fill="#45A77A"
      />
    </svg>
  );
}

export function CornerLeaf({
  color = '#C9F5D8',
  className = 'hidden sm:block -top-4 -right-3 w-[56px] h-[70px] lg:w-[66px] lg:h-[82px]',
}) {
  return (
    <svg
      viewBox="0 0 80 100"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none absolute z-0 ${className}`}
    >
      <path
        d="M74 4C36 6 10 34 6 72C5 84 12 95 24 96C58 98 78 66 78 24C78 14 77 8 74 4Z"
        fill={color}
      />
    </svg>
  );
}
