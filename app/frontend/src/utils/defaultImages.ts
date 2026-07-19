export const DEFAULT_LITTER_IMAGE_DATA_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" role="img" aria-label="Imagem indisponível">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f4fbf9" />
      <stop offset="100%" stop-color="#e6f6f2" />
    </linearGradient>
  </defs>

  <rect width="800" height="600" fill="url(#bgGrad)"/>
  
  <rect x="40" y="40" width="720" height="520" rx="32" fill="none" stroke="#d1ebe4" stroke-width="2" stroke-dasharray="8 6"/>

  <g fill="#00a279" opacity="0.15">
    <circle cx="335" cy="225" r="24" />
    <circle cx="378" cy="190" r="26" />
    <circle cx="422" cy="190" r="26" />
    <circle cx="465" cy="225" r="24" />
    <path d="M340,265 C328,310 472,310 460,265 C442,242 422,252 400,252 C378,252 358,242 340,265 Z" />
  </g>

  <text x="400" y="375" text-anchor="middle" font-size="26" font-weight="600" fill="#2d3748" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">
    Nenhuma imagem disponível
  </text>
  <text x="400" y="410" text-anchor="middle" font-size="16" font-weight="400" fill="#718096" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">
    As fotos da ninhada serão exibidas em breve
  </text>
</svg>
`)}`;