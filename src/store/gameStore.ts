import { create } from 'zustand';

export type InteractionMode = 'pan' | 'draw' | 'erase' | 'select';

export interface GameStore {
    isRunning: boolean;
    speed: number; // Multiplier or ticks/sec
    zoom: number;
    generation: number;

    // Interaction
    interactionMode: InteractionMode;
    selectedPattern: string; // Key from PATTERNS
    customPattern: { width: number, height: number, data: Uint8Array } | null; // For RLE imports
    patternRotation: number; // 0, 90, 180, 270
    selection: { x: number, y: number, width: number, height: number } | null;

    // Visuals (Admin Controls)
    cellShape: 'square' | 'rounded' | 'circle';
    fadeAlpha: number; // 0.05 - 0.5
    bloomStrength: number; // 0 - 5
    theme: string;
    setTheme: (theme: string) => void;

    // Simulation Settings
    targetTPS: number; // Ticks Per Second (default 60)
    setTargetTPS: (tps: number) => void;

    randomDensity: number; // 0.15 default
    setRandomDensity: (density: number) => void;
    seed: number;
    setSeed: (seed: number) => void;

    // Triggers (One-off events)
    stepTrigger: number;
    resetTrigger: number;
    randomizeTrigger: number;
    clearTrigger: number;
    scenarioTrigger: number;
    activeScenario: 'gosper' | 'oscillators' | 'gliders' | 'r_pentomino' | 'chaos';
    worldWrap: boolean; // default true

    // Time Control
    fastForwardFactor: number; // 1, 10, 100

    // Actions
    togglePlay: () => void;
    setSpeed: (speed: number) => void;
    setZoom: (zoom: number) => void;
    setGeneration: (gen: number) => void;
    setInteractionMode: (mode: InteractionMode) => void;
    setSelectedPattern: (pattern: string) => void;
    setCustomPattern: (pattern: { width: number, height: number, data: Uint8Array }) => void;
    rotatePattern: () => void; // Rotate 90 deg clockwise
    setSelection: (rect: { x: number, y: number, width: number, height: number } | null) => void;

    setCellShape: (shape: 'square' | 'rounded' | 'circle') => void;
    setFadeAlpha: (alpha: number) => void;
    setBloomStrength: (strength: number) => void;
    setFastForwardFactor: (factor: number) => void;
    toggleWorldWrap: () => void;

    // Command Actions
    triggerStep: () => void;
    triggerClear: () => void;
    triggerRandomize: (density: number) => void;
    triggerScenario: (scenario: 'gosper' | 'oscillators' | 'gliders' | 'r_pentomino' | 'chaos') => void;
    triggerFitToGrid: () => void;
    fitToGridTrigger: number;

    // Statistics (Read-only)
    stats: {
        fps: number;
        tps: number;
        population: number;
    };
    setStats: (stats: { fps: number, tps: number, population: number }) => void;

    initializeFromURL: (params: Partial<GameStore>) => void;

    // Export
    triggerExport: number;
    triggerExportAction: () => void;
    exportedRLE: string | null;
    setExportedRLE: (rle: string | null) => void;

    // Persistence
    saveToSlot: (slot: number) => void;
    loadFromSlot: (slot: number) => void;

    // UI States
    isCinematic: boolean;
    showShortcuts: boolean;
    toggleCinematic: () => void;
    toggleShortcuts: () => void;
    isAdvancedMode: boolean;
    toggleAdvancedMode: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
    isRunning: false,
    speed: 1,
    zoom: 1,
    generation: 0,

    interactionMode: 'pan', // Default to Pan for safety
    selectedPattern: 'pixel',
    customPattern: null,
    patternRotation: 0,
    selection: null,
    cellShape: 'rounded', // Default to rounded for aesthetics
    fadeAlpha: 0.15,
    bloomStrength: 0, // Off by default for MVP performance
    theme: 'Chill Night',
    seed: Date.now(), // Initial seed

    stepTrigger: 0,
    resetTrigger: 0,
    randomizeTrigger: 0,
    clearTrigger: 0,
    scenarioTrigger: 0,
    activeScenario: 'gosper',

    randomDensity: 0.15,
    worldWrap: true,
    targetTPS: 60,
    fastForwardFactor: 1,
    stats: { fps: 0, tps: 0, population: 0 },

    fitToGridTrigger: 0,
    triggerExport: 0,
    exportedRLE: null,

    togglePlay: () => set((state) => ({ isRunning: !state.isRunning })),
    setSpeed: (speed) => set({ speed }), // Legacy, maybe remove later
    setZoom: (zoom) => set({ zoom }),
    setGeneration: (generation) => set({ generation }),
    setInteractionMode: (mode) => set({ interactionMode: mode }),
    setSelectedPattern: (pattern) => set({ selectedPattern: pattern }),
    setCustomPattern: (pattern) => set({ customPattern: pattern, selectedPattern: 'custom', interactionMode: 'draw' }),
    rotatePattern: () => set((state) => ({ patternRotation: (state.patternRotation + 90) % 360 })),
    setSelection: (selection) => set({ selection }),

    setCellShape: (shape) => set({ cellShape: shape }),
    setFadeAlpha: (alpha) => set({ fadeAlpha: alpha }),
    setBloomStrength: (strength) => set({ bloomStrength: strength }),
    setTheme: (theme) => set({ theme }),

    setTargetTPS: (tps) => set({ targetTPS: tps }),
    setRandomDensity: (density) => set({ randomDensity: density }),
    setSeed: (seed) => set({ seed }),
    setFastForwardFactor: (factor) => set({ fastForwardFactor: factor }),
    toggleWorldWrap: () => set((state) => ({ worldWrap: !state.worldWrap })),

    setStats: (stats) => set({ stats }),

    triggerStep: () => set((state) => ({ stepTrigger: state.stepTrigger + 1 })),
    triggerClear: () => set((state) => ({ clearTrigger: state.clearTrigger + 1 })),
    triggerRandomize: (density) => set((state) => ({
        randomizeTrigger: state.randomizeTrigger + 1,
        randomDensity: density,
        seed: Date.now() // New seed on manual randomize
    })),
    triggerScenario: (scenario) => set((state) => ({
        activeScenario: scenario,
        scenarioTrigger: state.scenarioTrigger + 1,
        seed: Date.now()
    })),
    triggerFitToGrid: () => set((state) => ({ fitToGridTrigger: state.fitToGridTrigger + 1 })),
    triggerExportAction: () => set((state) => ({ triggerExport: state.triggerExport + 1 })),
    setExportedRLE: (rle) => set({ exportedRLE: rle, triggerExport: 0 }), // Reset trigger on success

    initializeFromURL: (params: Partial<GameStore>) => set((state) => ({
        ...state,
        ...params,
        // If scenario is present, trigger it immediately
        scenarioTrigger: params.activeScenario ? state.scenarioTrigger + 1 : state.scenarioTrigger,
        // If seed is provided in URL, strictly use it.
        seed: params.seed !== undefined ? params.seed : state.seed,
    })),

    isCinematic: false,
    showShortcuts: false,
    toggleCinematic: () => set((state) => ({ isCinematic: !state.isCinematic })),
    toggleShortcuts: () => set((state) => ({ showShortcuts: !state.showShortcuts })),

    isAdvancedMode: false,
    toggleAdvancedMode: () => set((state) => ({ isAdvancedMode: !state.isAdvancedMode })),

    saveToSlot: (slot) => {
        const state = get();
        // We save: seed, density, rules, patterns, camera.
        // We DO NOT save the full grid (too heavy for localStorage usually, unless RLE compressed).
        // For now: Deterministic reconstruction via Seed + Actions? 
        // Simpler: Just save the "Init Params" (Seed, Scenario, Density).
        // If user painted custom stuff, that's lost unless we export RLE.
        // Let's settle on: "Save Configuration".
        const data = {
            seed: state.seed,
            randomDensity: state.randomDensity,
            activeScenario: state.activeScenario,
            targetTPS: state.targetTPS,
            zoom: state.zoom,
            // We can't easily save custom painted cells yet without RLE.
            // Phase 6 will add RLE export, which we could save here.
            timestamp: Date.now()
        };
        localStorage.setItem(`lifelab_slot_${slot}`, JSON.stringify(data));
        console.log(`Saved to Slot ${slot}`, data);
    },

    loadFromSlot: (slot) => {
        try {
            const str = localStorage.getItem(`lifelab_slot_${slot}`);
            if (!str) return;
            const data = JSON.parse(str);
            set((state) => ({
                ...state,
                seed: data.seed,
                randomDensity: data.randomDensity,
                activeScenario: data.activeScenario,
                targetTPS: data.targetTPS,
                zoom: data.zoom || state.zoom,
                // Trigger reload
                scenarioTrigger: state.scenarioTrigger + 1
            }));
            console.log(`Loaded from Slot ${slot}`, data);
        } catch (e) {
            console.error("Failed to load slot", slot, e);
        }
    },
}));
