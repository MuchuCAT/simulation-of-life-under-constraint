export interface Theme {
    name: string;
    background: number;
    cellYoung: number;
    cellMid: number;
    cellOld: number;
    gridLines: number;
    selection: number;
    bloomStrength: number;
}

export const THEMES: Record<string, Theme> = {
    'Chill Night': {
        name: 'Chill Night',
        background: 0x020617, // Slate 950
        cellYoung: 0xFFFFFF,  // White
        cellMid: 0x8B5CF6,    // Violet 500
        cellOld: 0x1E1B4B,    // Indigo 950
        gridLines: 0x1E293B,  // Slate 800
        selection: 0x00FFFF,  // Cyan
        bloomStrength: 1.5,
    },
    'Neon Lab': {
        name: 'Neon Lab',
        background: 0x050505, // Almost Black
        cellYoung: 0x00FF00,  // Lime Green
        cellMid: 0x0088FF,    // Electric Blue
        cellOld: 0xFF00FF,    // Magenta
        gridLines: 0x333333,  // Dark Grey
        selection: 0xFFD700,  // Gold
        bloomStrength: 2.5,
    },
    'Paper Ink': {
        name: 'Paper Ink',
        background: 0xF8FAFC, // Slate 50
        cellYoung: 0x0F172A,  // Slate 900
        cellMid: 0x475569,    // Slate 600
        cellOld: 0x94A3B8,    // Slate 400
        gridLines: 0xE2E8F0,  // Slate 200
        selection: 0xEF4444,  // Red 500
        bloomStrength: 0,     // No bloom
    },
};

// Start color interpolation helper
export function interpolateColor(c1: number, c2: number, t: number): number {
    const r1 = (c1 >> 16) & 0xFF;
    const g1 = (c1 >> 8) & 0xFF;
    const b1 = c1 & 0xFF;

    const r2 = (c2 >> 16) & 0xFF;
    const g2 = (c2 >> 8) & 0xFF;
    const b2 = c2 & 0xFF;

    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);

    return (r << 16) | (g << 8) | b;
}
