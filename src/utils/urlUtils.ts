import type { GameStore } from '../store/gameStore';

export const encodeState = (store: GameStore): string => {
    const params = new URLSearchParams();

    // 1. Scenario / Content
    if (store.activeScenario) {
        params.set('scenario', store.activeScenario);
    }
    // We might want to share a specific pattern if it's not a scenario? 
    // For now, scenarios are the main shareable "world type".
    // If we have a random seed/density
    params.set('density', store.randomDensity.toString());
    params.set('seed', store.seed.toString());

    // 2. Camera
    // We assume the renderer (which controls x/y) might need to sync back to store, 
    // but store does not strictly track x/y. 
    // Wait, store DOES NOT track x/y (pan) currently!
    // The renderer has `worldContainer.x/y`.
    // To share camera, we need to either:
    // A) Move camera state to store (refactor).
    // B) Just share Zoom and maybe assume center?
    // Let's stick to Zoom for now as P0. Refactoring camera to store is risky for P0.
    params.set('zoom', store.zoom.toFixed(2));

    // 3. Speed
    params.set('tps', store.targetTPS.toString());
    params.set('ff', store.fastForwardFactor.toString());

    // 4. Visuals (optional but nice)
    params.set('bloom', store.bloomStrength.toString());
    params.set('fade', store.fadeAlpha.toString());

    return params.toString();
};

export const decodeState = (queryString: string): Partial<GameStore> => {
    try {
        const params = new URLSearchParams(queryString);
        const state: any = {};

        if (params.has('scenario')) {
            const s = params.get('scenario');
            if (s && ['gosper', 'oscillators', 'gliders', 'r_pentomino', 'chaos'].includes(s)) {
                state.activeScenario = s;
                state.scenarioTrigger = 1; // Trigger immediate load
            }
        }

        if (params.has('density')) {
            const val = parseFloat(params.get('density') || '');
            if (!isNaN(val)) state.randomDensity = val;
        }

        if (params.has('zoom')) {
            const val = parseFloat(params.get('zoom') || '');
            if (!isNaN(val)) state.zoom = val;
        }

        if (params.has('seed')) {
            const val = parseFloat(params.get('seed') || '');
            if (!isNaN(val)) state.seed = val;
        }

        if (params.has('tps')) {
            const val = parseInt(params.get('tps') || '', 10);
            if (!isNaN(val)) state.targetTPS = val;
        }

        if (params.has('ff')) {
            const val = parseInt(params.get('ff') || '', 10);
            if (!isNaN(val)) state.fastForwardFactor = val;
        }

        if (params.has('bloom')) {
            const val = parseFloat(params.get('bloom') || '');
            if (!isNaN(val)) state.bloomStrength = val;
        }

        if (params.has('fade')) {
            const val = parseFloat(params.get('fade') || '');
            if (!isNaN(val)) state.fadeAlpha = val;
        }

        return state;
    } catch (e) {
        console.error("decodeState: Error parsing URL params:", e);
        return {};
    }
};
