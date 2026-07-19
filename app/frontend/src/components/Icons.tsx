import React from 'react';

// ── Base type ────────────────────────────────────────────────────────────────
interface IconProps extends React.SVGProps<SVGSVGElement> {
    size?: number;
    color?: string;
}

// Helper: every icon shares these defaults
const defaults = (size: number, color: string, props: React.SVGProps<SVGSVGElement>) => ({
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none' as const,
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    style: { flexShrink: 0, display: 'inline-block', verticalAlign: 'middle', ...props.style },
    ...props,
});

// ── Heart (fillable) ─────────────────────────────────────────────────────────
export const IconHeart: React.FC<IconProps & { filled?: boolean }> = ({
    size = 24, color = 'currentColor', filled = false, ...props
}) => (
    <svg {...defaults(size, color, props)} fill={filled ? color : 'none'}>
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
);

// ── Star (fillable) ──────────────────────────────────────────────────────────
export const IconStar: React.FC<IconProps & { filled?: boolean }> = ({
    size = 24, color = 'currentColor', filled = false, ...props
}) => (
    <svg {...defaults(size, color, props)} fill={filled ? color : 'none'}>
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
);

// ── Paw ──────────────────────────────────────────────────────────────────────
export const IconPaw: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M8.35 3C9.53 2.83 10.78 4.12 11.14 5.9c.36 1.77-.29 3.35-1.47 3.53-1.17.18-2.43-1.11-2.8-2.89C6.5 4.77 7.17 3.19 8.35 3zM15.5 3c1.19.19 1.85 1.77 1.5 3.54-.38 1.78-1.63 3.07-2.81 2.89-1.19-.18-1.84-1.76-1.47-3.53C13.08 4.12 14.33 2.83 15.5 3zM3 7.6c1.14-.49 2.69.4 3.5 1.95C7.26 11.13 7 12.79 5.87 13.28c-1.13.49-2.67-.39-3.46-1.96C1.62 9.75 1.9 8.08 3 7.6zM21 7.6c1.1.48 1.38 2.15.59 3.72-.79 1.57-2.33 2.45-3.46 1.96C17 12.79 16.74 11.13 17.5 9.55 18.31 8 19.86 7.11 21 7.6zM19.33 18.38c.04.94-.68 1.98-1.54 2.37C15.97 21.57 13.88 19.87 11.89 19.87S7.76 21.64 6 20.75C5 20.26 4.31 18.96 4.44 17.88c.18-1.49 1.97-2.29 3.03-3.38C8.88 13.09 9.88 10.44 11.89 10.44s3.06 2.61 4.41 4.06c1.11 1.22 2.96 2.25 3.03 3.88z" />
    </svg>
);

// ── Cake / Birthday ──────────────────────────────────────────────────────────
export const IconCake: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8" />
        <path d="M4 16h16" />
        <path d="M12 7V3" />
        <path d="M8 7V5" />
        <path d="M16 7V5" />
        <path d="M12 11V7" />
        <path d="M2 21h20" />
    </svg>
);

// ── User ─────────────────────────────────────────────────────────────────────
export const IconUser: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
    </svg>
);

// ── Phone ────────────────────────────────────────────────────────────────────
export const IconPhone: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
);

// ── Email / Mail ─────────────────────────────────────────────────────────────
export const IconEmail: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
);

// ── Location / Map Pin ───────────────────────────────────────────────────────
export const IconLocation: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
        <circle cx="12" cy="10" r="3" />
    </svg>
);

// ── Globe / Website ──────────────────────────────────────────────────────────
export const IconGlobe: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
);

// ── Instagram (Camera) ───────────────────────────────────────────────────────
export const IconCamera: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="17.5" cy="6.5" r="1.5" fill={color} stroke="none" />
    </svg>
);

// ── Facebook ─────────────────────────────────────────────────────────────────
export const IconFacebook: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
);

// ── WhatsApp / Message Bubble ────────────────────────────────────────────────
export const IconWhatsApp: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
);

// ── Pencil / Edit ────────────────────────────────────────────────────────────
export const IconPencil: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z" />
    </svg>
);

// ── File / Document / Scroll ─────────────────────────────────────────────────
export const IconScroll: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6" />
        <path d="M16 13H8" />
        <path d="M16 17H8" />
        <path d="M10 9H8" />
    </svg>
);

// ── Clipboard ────────────────────────────────────────────────────────────────
export const IconClipboard: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <rect x="8" y="2" width="8" height="4" rx="1" />
    </svg>
);

// ── Calendar ─────────────────────────────────────────────────────────────────
export const IconCalendar: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4" />
        <path d="M8 2v4" />
        <path d="M3 10h18" />
    </svg>
);

// ── Hourglass ────────────────────────────────────────────────────────────────
export const IconHourglass: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M5 22h14" />
        <path d="M5 2h14" />
        <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" />
        <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
    </svg>
);
// Keep old name as alias
export const HourGlassIcon = IconHourglass;
export const IconHourGlass = IconHourglass;

// ── Check / Tick ─────────────────────────────────────────────────────────────
export const IconCheck: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M20 6 9 17l-5-5" />
    </svg>
);
export const IconSuccess = IconCheck;

// ── X / Close ────────────────────────────────────────────────────────────────
export const IconClose: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
    </svg>
);

// ── Error / Circle X ─────────────────────────────────────────────────────────
export const IconError: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <circle cx="12" cy="12" r="10" />
        <path d="m15 9-6 6" />
        <path d="m9 9 6 6" />
    </svg>
);

// ── Plus ─────────────────────────────────────────────────────────────────────
export const IconPlus: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M12 5v14" />
        <path d="M5 12h14" />
    </svg>
);

// ── Trash / Delete ───────────────────────────────────────────────────────────
export const IconTrash: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M3 6h18" />
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
        <path d="M10 11v6" />
        <path d="M14 11v6" />
    </svg>
);

// ── Attach / Paperclip ───────────────────────────────────────────────────────
export const IconAttach: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </svg>
);

// ── Upload ───────────────────────────────────────────────────────────────────
export const IconUpload: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
);

// ── Download ─────────────────────────────────────────────────────────────────
export const IconDownload: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
);

// ── Lock ─────────────────────────────────────────────────────────────────────
export const IconLock: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
);

// ── Logout ───────────────────────────────────────────────────────────────────
export const IconLogout: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <polyline points="16 17 21 12 16 7" />
        <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
);

// ── Eye / Visibility ─────────────────────────────────────────────────────────
export const IconEye: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

// ── Shield ───────────────────────────────────────────────────────────────────
export const IconShield: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
);

// ── Settings / Gear ──────────────────────────────────────────────────────────
export const IconSettings: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
);

// ── Arrow Left ───────────────────────────────────────────────────────────────
export const IconArrowLeft: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="m15 18-6-6 6-6" />
    </svg>
);

// ── Arrow Right ──────────────────────────────────────────────────────────────
export const IconArrowRight: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="m9 18 6-6-6-6" />
    </svg>
);

// ── Home ─────────────────────────────────────────────────────────────────────
export const IconHome: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
);

// ── Admin ────────────────────────────────────────────────────────────────────
export const IconAdmin: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="10" r="3" />
        <path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" />
    </svg>
);

// ── Baby ─────────────────────────────────────────────────────────────────────
export const IconBaby: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <circle cx="12" cy="12" r="10" />
        <circle cx="9" cy="10" r="1" fill={color} stroke="none" />
        <circle cx="15" cy="10" r="1" fill={color} stroke="none" />
        <path d="M9.5 15a3.5 3.5 0 0 0 5 0" />
    </svg>
);

// ── Search ───────────────────────────────────────────────────────────────────
export const IconSearch: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.35-4.35" />
    </svg>
);

// ── Copy ─────────────────────────────────────────────────────────────────────
export const IconCopy: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <rect x="9" y="9" width="13" height="13" rx="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
);

// ── Warning / Alert Triangle ─────────────────────────────────────────────────
export const IconWarning: React.FC<IconProps> = ({ size = 24, color = 'currentColor', ...props }) => (
    <svg {...defaults(size, color, props)}>
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z" />
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
    </svg>
);