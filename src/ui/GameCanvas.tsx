import { useEffect, useRef } from 'react';
import { GameRenderer } from '../renderer/GameRenderer';
import { Simulation } from '../core/Simulation';
import { useGameStore } from '../store/gameStore';

export const GameCanvas = () => {
    const containerRef = useRef<HTMLDivElement>(null);
    const rendererRef = useRef<GameRenderer | null>(null);

    // Triggers that need manual handling (not handled in renderer loop)
    const fitToGridTrigger = useGameStore((state) => state.fitToGridTrigger);

    useEffect(() => {
        if (!containerRef.current) return;

        // Initialize Simulation
        const sim = new Simulation(200, 200);

        // Initial Randomization from Store Config
        const config = useGameStore.getState();
        if (config.seed) sim.setSeed(config.seed);
        sim.randomize(config.randomDensity);

        const renderer = new GameRenderer(containerRef.current, sim);
        rendererRef.current = renderer;

        renderer.init().then(() => {
            console.log("Renderer initialized");
            renderer.start(); // Start the loop immediately
            renderer.fitToGrid(); // Fit initial view
        }).catch(e => console.error("Renderer init failed:", e));

        return () => {
            renderer.stop();
            renderer.destroy();
            rendererRef.current = null;
        };
    }, []);

    // React to FitToGrid Trigger
    useEffect(() => {
        const renderer = rendererRef.current;
        if (!renderer) return;
        renderer.fitToGrid();
    }, [fitToGridTrigger]);

    // Note: 
    // - Statistics are updated by GameRenderer pushing to Store.
    // - Simulation State (Step, Clear, Randomize) is handled by GameRenderer.update() monitoring Store triggers.
    // - Rendering Loop is always running (for interaction/rendering), but Simulation Ticks only happen if isRunning is true (handled in Renderer).

    return <div ref={containerRef} className="absolute inset-0 w-full h-full bg-black touch-none" />;
};
