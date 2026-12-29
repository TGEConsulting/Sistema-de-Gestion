// Monograma propio de Gestión SGC: tres letras de trazo continuo, enlazadas.
// Usa currentColor para adaptarse a fondo claro u oscuro.
const TRAZOS = [
  "M33 14A9 6 0 0 0 24 8H19A8 8 0 0 0 19 24H25A8 8 0 0 1 25 40H20A9 6 0 0 1 11 34",
  "M69.3 12.7A16 16 0 1 0 74 24H60",
  "M103.3 12.7A16 16 0 1 0 103.3 35.3",
];

export function LogoSGC({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="4 1 110 46"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="9"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label="Gestión SGC"
    >
      {TRAZOS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

// Versión de ícono de aplicación: monograma blanco sobre recuadro azul.
export function IconoSGC({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 128 128" className={className} role="img" aria-label="Gestión SGC">
      <rect width="128" height="128" rx="28" fill="#0b4c8c" />
      <g
        transform="translate(9.5 43) scale(0.92)"
        fill="none"
        stroke="#fff"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {TRAZOS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}
