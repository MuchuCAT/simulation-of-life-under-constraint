import { Application, Container, Graphics, FederatedPointerEvent, BlurFilter, FederatedWheelEvent } from 'pixi.js';
// import { BloomFilter } from 'pixi-filters'; // Disabled due to v8 incompatibility
import { Simulation } from '../core/Simulation';
import { useGameStore } from '../store/gameStore';
import { PATTERNS } from '../core/patterns';
import { THEMES, interpolateColor } from './themes';

import { generateRLE } from '../utils/rleParser';

export class GameRenderer {
    public app: Application;
    public simulation: Simulation;
    public container: HTMLElement;

    private worldContainer: Container; // Holds the grid, scales/pans
    private graphics: Graphics | null = null;
    private fadeOverlay: Graphics | null = null;
    private bloomFilter: BlurFilter;
    private colorLUT: number[] = [];

    // Selection State
    private selectionGraphics: Graphics | null = null;
    private isSelecting: boolean = false;
    private selectionStart: { x: number, y: number } = { x: 0, y: 0 };
    private selectionEnd: { x: number, y: number } = { x: 0, y: 0 };

    // Perf stats
    private lastStatUpdate: number = 0;
    private ticksSinceLastStat: number = 0;

    private initToken: number = 0;


    // Interaction State
    private isDragging: boolean = false;
    private lastX: number = 0;
    private lastY: number = 0;

    // Trigger State Tracking
    private lastStepTrigger: number = 0;
    private lastClearTrigger: number = 0;
    private lastRandomizeTrigger: number = 0;
    private lastScenarioTrigger: number = 0;
    private lastFitToGridTrigger: number = 0;
    private lastExportTrigger: number = 0;
    private lastTheme: string = 'Chill Night';
    private forceClear: boolean = true; // Start with a clear

    private accumulatedTime: number = 0;
    private frameSkipCounter: number = 0;

    constructor(container: HTMLElement, simulation: Simulation) {
        this.container = container;
        this.simulation = simulation;
        this.app = new Application({
            resizeTo: container,
            antialias: true,
            resolution: window.devicePixelRatio || 1,
            autoDensity: true,
            backgroundColor: 0x020617, // Deep Navy/Black (Slate-950)
            clearBeforeRender: true, // Fixes starburst artifacts
            preserveDrawingBuffer: false,
        });
        this.worldContainer = new Container();
        // Initialize simple BlurFilter for Glow
        this.bloomFilter = new BlurFilter({ strength: 0, quality: 3 });
        this.generateColorLUT();
    }



    private generateColorLUT() {
        const store = useGameStore.getState();
        const theme = THEMES[store.theme] || THEMES['Chill Night'];

        this.colorLUT = new Array(256);
        for (let i = 0; i < 256; i++) {
            const t = i / 255;
            let color;

            if (t < 0.5) {
                // Young -> Mid
                const t2 = t * 2;
                color = interpolateColor(theme.cellYoung, theme.cellMid, t2);
            } else {
                // Mid -> Old
                const t2 = (t - 0.5) * 2;
                color = interpolateColor(theme.cellMid, theme.cellOld, t2);
            }
            this.colorLUT[i] = color;
        }
        // Force 0 to be background? No, 0 is empty cell, usually not drawn or transparent.
        // But if we draw it, it should match bg? 
        // Actually render implementation only draws if val > 0.
        this.colorLUT[0] = theme.background;
    }

    public start() {
        if (this.app && this.app.ticker) {
            this.app.ticker.start();
        }
    }

    public stop() {
        if (this.app && this.app.ticker) {
            this.app.ticker.stop();
        }
        window.removeEventListener('resize', this.onResize);
    }

    public fitToGrid() {
        if (!this.app || !this.simulation || !this.app.renderer) return;

        const screenWidth = this.app.screen.width;
        const screenHeight = this.app.screen.height;
        const gridWidth = this.simulation.state.width;
        const gridHeight = this.simulation.state.height;

        // Calculate scale to fit grid with 10% padding
        // 1 World Unit = 1 Cell
        const scaleX = (screenWidth * 0.9) / gridWidth;
        const scaleY = (screenHeight * 0.9) / gridHeight;
        const fitScale = Math.min(scaleX, scaleY);

        this.worldContainer.scale.set(fitScale);

        // Center the grid
        this.worldContainer.x = (screenWidth - gridWidth * fitScale) / 2;
        this.worldContainer.y = (screenHeight - gridHeight * fitScale) / 2;

        useGameStore.getState().setZoom(fitScale);
    }

    private handleExport() {
        const store = useGameStore.getState();
        const selection = store.selection;
        const { width, height, cells } = this.simulation.state;

        let exportData: Uint8Array;
        let exportW: number;
        let exportH: number;

        if (selection) {
            // Export only selection
            // Clamp selection to grid bounds
            const x = Math.max(0, Math.floor(selection.x));
            const y = Math.max(0, Math.floor(selection.y));
            const w = Math.min(width - x, Math.floor(selection.width));
            const h = Math.min(height - y, Math.floor(selection.height));

            if (w <= 0 || h <= 0) return;

            exportW = w;
            exportH = h;
            exportData = new Uint8Array(w * h);

            for (let dy = 0; dy < h; dy++) {
                for (let dx = 0; dx < w; dx++) {
                    const cellIndex = (y + dy) * width + (x + dx);
                    if (cells[cellIndex] & 1) {
                        exportData[dy * w + dx] = 1;
                    }
                }
            }
        } else {
            // Export Full Grid
            exportW = width;
            exportH = height;
            // Create a clean 0/1 array for RLE parser (simulation uses bitmask)
            exportData = new Uint8Array(width * height);
            for (let i = 0; i < cells.length; i++) {
                if (cells[i] & 1) exportData[i] = 1;
            }
        }

        const rle = generateRLE(exportData, exportW, exportH, "LifeLab Pattern");
        console.log("Exported RLE:", rle);
        useGameStore.getState().setExportedRLE(rle);
    }

    private getMinZoom(): number {
        if (!this.app || !this.simulation || !this.app.renderer) return 0.1;

        const screenWidth = this.app.screen.width;
        const screenHeight = this.app.screen.height;
        const gridWidth = this.simulation.state.width;
        const gridHeight = this.simulation.state.height;

        // Minimum zoom is such that the grid occupies at least 30% of the smallest screen dimension
        const minScaleX = (screenWidth * 0.3) / gridWidth;
        const minScaleY = (screenHeight * 0.3) / gridHeight;

        return Math.min(minScaleX, minScaleY);
    }

    private onResize = () => {
        const minZoom = this.getMinZoom();
        if (this.worldContainer.scale.x < minZoom) {
            this.worldContainer.scale.set(minZoom);
            useGameStore.getState().setZoom(minZoom);
        }
    }

    private onWheel = (e: FederatedWheelEvent) => {
        // Standard zoom behavior
        const zoomFactor = 1.1;
        const direction = e.deltaY > 0 ? (1 / zoomFactor) : zoomFactor;

        // Get local mouse position before scaling
        const worldPos = this.worldContainer.toLocal({ x: e.clientX, y: e.clientY });

        let newScale = this.worldContainer.scale.x * direction;

        // Clamp Zoom
        // Max zoom: 50 (arbitrary high limit)
        // Min zoom: Ensure grid doesn't vanish (at least 30% of screen)
        const minZoom = this.getMinZoom();

        newScale = Math.max(minZoom, Math.min(newScale, 50));

        this.worldContainer.scale.set(newScale);
        useGameStore.getState().setZoom(newScale);

        // Adjust position to zoom towards mouse
        const newWorldPos = this.worldContainer.toGlobal(worldPos);
        this.worldContainer.x -= (newWorldPos.x - e.clientX);
        this.worldContainer.y -= (newWorldPos.y - e.clientY);
    };

    private onPointerDown = (e: FederatedPointerEvent) => {
        const store = useGameStore.getState();
        const local = this.worldContainer.toLocal(e.global);
        const x = Math.floor(local.x);
        const y = Math.floor(local.y);

        if (store.interactionMode === 'pan') {
            this.isDragging = true;
            this.lastX = e.global.x;
            this.lastY = e.global.y;
            this.container.style.cursor = 'grabbing';
            return;
        }

        if (store.interactionMode === 'select') {
            this.isSelecting = true;
            this.selectionStart = { x, y };
            this.selectionEnd = { x, y };
            store.setSelection(null);
        }

        if (store.interactionMode === 'draw' || store.interactionMode === 'erase') {
            this.handleInteraction(x, y, store.interactionMode === 'draw');
            this.isDragging = true;
        }
    }

    private onPointerMove = (e: FederatedPointerEvent) => {
        const store = useGameStore.getState();

        if (store.interactionMode === 'pan' && this.isDragging) {
            const dx = e.global.x - this.lastX;
            const dy = e.global.y - this.lastY;
            this.worldContainer.x += dx;
            this.worldContainer.y += dy;
            this.lastX = e.global.x;
            this.lastY = e.global.y;
            return;
        }

        const local = this.worldContainer.toLocal(e.global);
        const x = Math.floor(local.x);
        const y = Math.floor(local.y);

        if (store.interactionMode === 'select' && this.isSelecting) {
            const { width, height } = this.simulation.state;
            // Clamp to grid
            this.selectionEnd = {
                x: Math.max(0, Math.min(width - 1, x)),
                y: Math.max(0, Math.min(height - 1, y))
            };
            this.renderSelectionPreview();
        }

        if (this.isDragging && (store.interactionMode === 'draw' || store.interactionMode === 'erase')) {
            this.handleInteraction(x, y, store.interactionMode === 'draw');
        }
    }

    private renderSelectionPreview() {
        // Optional: Render lightweight selection preview here if needed
        // The main tick loop handles this.renderSelection()
    }

    private onPointerUp = () => {
        const store = useGameStore.getState();
        if (this.isSelecting) {
            this.isSelecting = false;
            // Finalize Selection
            const x1 = Math.min(this.selectionStart.x, this.selectionEnd.x);
            const y1 = Math.min(this.selectionStart.y, this.selectionEnd.y);
            const x2 = Math.max(this.selectionStart.x, this.selectionEnd.x);
            const y2 = Math.max(this.selectionStart.y, this.selectionEnd.y);

            const width = x2 - x1 + 1;
            const height = y2 - y1 + 1;

            store.setSelection({ x: x1, y: y1, width, height });
        }
        this.isDragging = false;
        this.container.style.cursor = 'default';
    }

    private placePattern(pattern: { width: number, height: number, data: number[] }, x: number, y: number) {
        const { width, height } = this.simulation.state;
        for (let py = 0; py < pattern.height; py++) {
            for (let px = 0; px < pattern.width; px++) {
                if (pattern.data[py * pattern.width + px] === 1) {
                    const targetX = (x + px + width) % width;
                    const targetY = (y + py + height) % height;
                    const index = targetY * width + targetX;
                    this.simulation.state.cells[index] = 1;
                }
            }
        }
    }

    private handleInteraction(gridX: number, gridY: number, isDraw: boolean) {
        const store = useGameStore.getState();
        const { width, height } = this.simulation.state;

        // Bounds check
        if (gridX < 0 || gridX >= width || gridY < 0 || gridY >= height) return;

        if (!isDraw) {
            // Erase
            const index = gridY * width + gridX;
            this.simulation.state.cells[index] = 0;
            return;
        }

        // Draw Pattern
        const patternKey = store.selectedPattern || 'pixel';
        let pattern;

        if (patternKey === 'custom' && store.customPattern) {
            pattern = store.customPattern;
        } else {
            // @ts-ignore
            pattern = PATTERNS[patternKey] || PATTERNS['pixel'];
        }

        if (!pattern) return;

        // Stamp pattern
        for (let py = 0; py < pattern.height; py++) {
            for (let px = 0; px < pattern.width; px++) {
                if (pattern.data[py * pattern.width + px] === 1) {
                    // Simple clipping for discrete stamps, wrapping optional
                    const targetX = (gridX + px) % width;
                    const targetY = (gridY + py) % height;
                    const index = targetY * width + targetX;
                    this.simulation.state.cells[index] = 1;
                }
            }
        }
    }

    public async init() {
        this.initToken++;
        const myToken = this.initToken;

        try {
            await this.app.init({
                resizeTo: window,
                backgroundColor: 0x000000,
                preference: 'webgl',
                antialias: true,
                autoDensity: true,
                resolution: window.devicePixelRatio || 1,
                clearBeforeRender: false,
                preserveDrawingBuffer: true,
            });

            if (myToken !== this.initToken) {
                console.warn(`GameRenderer: Init aborted token mismatch`);
                return;
            }

            // Append Pixi View
            // @ts-ignore
            this.container.appendChild(this.app.view);

            // Setup Fade Overlay (at the bottom/back)
            this.fadeOverlay = new Graphics();
            this.app.stage.addChild(this.fadeOverlay);

            // Setup World Container & Graphics (on top)
            this.app.stage.addChild(this.worldContainer);
            this.worldContainer.addChild(this.graphics = new Graphics());
            this.worldContainer.addChild(this.selectionGraphics = new Graphics());

            // Apply Blur Filter (Glow)
            this.worldContainer.filters = [this.bloomFilter];

            // Setup Event Listeners
            this.app.stage.eventMode = 'static';
            this.app.stage.hitArea = this.app.screen;

            this.app.stage.on('pointerdown', this.onPointerDown);
            this.app.stage.on('pointermove', this.onPointerMove);
            this.app.stage.on('pointerup', this.onPointerUp);
            this.app.stage.on('pointerupoutside', this.onPointerUp);
            this.app.stage.on('wheel', this.onWheel);

            // Prevent default wheel scrolling on the container
            this.container.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
            window.addEventListener('resize', this.onResize);

            // Ticker
            // Pass ticker.deltaTime (frame ratio) to update
            this.app.ticker.add((ticker) => {
                this.update(ticker.deltaTime);
            });

            this.fitToGrid(); // Initial fit
        } catch (e) {
            if (myToken === this.initToken) {
                console.error("GameRenderer: Init Error:", e);
                throw e;
            }
        }
    }

    public update(_deltaTime: number) {
        const store = useGameStore.getState();
        const { cells } = this.simulation.state;

        // Note: Bloom Logic moved to end of update for Zoom Awareness

        if (store.isRunning) {
            // Speed control: Decoupled Logic
            // Ticker deltaTime is in TICKS (roughly 1/60th of a second units if using standard Pixi ticker)
            // Actually Pixi ticker.deltaTime is scaled to 1 = 1 frame at 60fps.
            // Let's use milliseconds if possible, but internal ticker is usually frame-based.
            // Let's assume 1 unit = 16.66ms (approx). 
            // Better: use ticker.deltaMS (if available) passed from ticker.

            // Wait, we are passing ticker.deltaTime to update() in init(), but Pixi Ticker passes 'ticker' object which has deltaMS.
            // Let's adjust the update signature or use the passed value assuming it is deltaMS or similar.
            // In init we did: this.update(ticker.deltaTime); -> this is usually frame lag.

            // Let's change how we call update in init to pass MS.

            // For now, let's assume the passed value is "Frame Time" where 1.0 = 16.6ms.
            // So to get seconds: deltaTime / 60.

            const deltaSeconds = _deltaTime / 60;
            this.accumulatedTime += deltaSeconds;

            const targetTPS = store.targetTPS * store.fastForwardFactor;
            const tickInterval = 1 / targetTPS;

            // Panic check: If we are too far behind, don't spiral of death.
            if (this.accumulatedTime > 1.0) {
                this.accumulatedTime = 1.0;
            }

            // Sync World Wrap State
            this.simulation.setWrap(store.worldWrap);

            let ticksProcessed = 0;
            const MAX_TICKS_PER_FRAME = 100; // Cap to prevent main thread freeze

            while (this.accumulatedTime >= tickInterval) {
                this.simulation.tick();
                this.accumulatedTime -= tickInterval;
                ticksProcessed++;

                if (ticksProcessed >= MAX_TICKS_PER_FRAME) {
                    this.accumulatedTime = 0; // Discard rest
                    break;
                }
            }
            this.ticksSinceLastStat += ticksProcessed;

            // Sync generation less frequently to save React renders
            if (ticksProcessed > 0) {
                useGameStore.setState({ generation: this.simulation.generation });
            }
        }

        // Handle Triggers (Step, Clear, Randomize)
        if (store.stepTrigger > this.lastStepTrigger) {
            this.simulation.tick();
            useGameStore.setState({ generation: this.simulation.generation });
            this.lastStepTrigger = store.stepTrigger;
        }

        if (store.clearTrigger > this.lastClearTrigger) {
            this.simulation.clear();
            useGameStore.setState({ generation: 0 }); // Reset gen on clear?
            this.lastClearTrigger = store.clearTrigger;
        }

        if (store.randomizeTrigger > this.lastRandomizeTrigger) {
            this.simulation.setSeed(store.seed);
            this.simulation.randomize(store.randomDensity);
            useGameStore.setState({ generation: 0 });
            this.lastRandomizeTrigger = store.randomizeTrigger;
        }

        if (store.scenarioTrigger > this.lastScenarioTrigger) {
            this.simulation.clear();
            this.simulation.setSeed(store.seed); // Ensure chaos uses the seed
            const { width, height } = this.simulation.state;
            const cx = Math.floor(width / 2);
            const cy = Math.floor(height / 2);

            if (store.activeScenario === 'gosper') {
                const p = PATTERNS['gosper_gun'];
                this.placePattern(p, cx - Math.floor(p.width / 2), cy - Math.floor(p.height / 2));
            } else if (store.activeScenario === 'oscillators') {
                this.placePattern(PATTERNS['pulsar'], cx - 20, cy - 6);
                this.placePattern(PATTERNS['toad'], cx + 10, cy);
                this.placePattern(PATTERNS['beacon'], cx + 10, cy - 10);
            } else if (store.activeScenario === 'gliders') {
                for (let i = 0; i < 5; i++) {
                    this.placePattern(PATTERNS['glider'], cx - 20 + (i * 5), cy - 20 + (i * 5));
                }
            } else if (store.activeScenario === 'r_pentomino') {
                // R-Pentomino: A classic methuselah
                // . OO
                // OO
                //  O
                const rPent = {
                    width: 3, height: 3,
                    data: [
                        0, 1, 1,
                        1, 1, 0,
                        0, 1, 0
                    ]
                };
                this.placePattern(rPent, cx, cy);
            } else if (store.activeScenario === 'chaos') {
                // Just randomize with 50% density for maximum chaos override
                this.simulation.randomize(0.50);
            }

            useGameStore.setState({ generation: 0 });
            this.lastScenarioTrigger = store.scenarioTrigger;
        }

        if (store.fitToGridTrigger > this.lastFitToGridTrigger) {
            this.fitToGrid();
            this.lastFitToGridTrigger = store.fitToGridTrigger;
        }

        if (store.triggerExport > this.lastExportTrigger) {
            this.handleExport();
            this.lastExportTrigger = store.triggerExport;
        }

        if (store.theme !== this.lastTheme) {
            this.lastTheme = store.theme;
            this.generateColorLUT();
            const theme = THEMES[store.theme] || THEMES['Chill Night'];
            this.app.renderer.background.color = theme.background;
            this.forceClear = true;
        }

        // 0. Update Filters (Zoom Aware Bloom)
        const isFastForward = store.fastForwardFactor > 1;

        if (this.bloomFilter) {
            // Clamp glow at high zoom OR if fast forwarding (readability)
            if (isFastForward) {
                this.bloomFilter.strength = 0; // Disable bloom for crispness
            } else {
                const zoomFactor = Math.max(0, 1 - (store.zoom - 1) / 4);
                // "Breathing" Bloom Effect - oscillate strength slightly
                const time = performance.now() / 1000;
                const breath = 1.0 + Math.sin(time * 2.0) * 0.1; // +/- 10%

                this.bloomFilter.strength = store.bloomStrength * zoomFactor * breath;
            }
        }

        // --- Render Skipping Logic ---
        // At high speeds, we don't need to render every frame.
        // 10x -> Render every 2nd frame
        // 50x -> Render every 5th frame
        let shouldRender = true;
        if (store.fastForwardFactor === 10) {
            shouldRender = this.app.ticker.lastTime % 2 === 0; // Simple parity check on internal time/frame count approx
            // Better: just use a local frame counter
            this.frameSkipCounter++;
            if (this.frameSkipCounter % 2 !== 0) shouldRender = false;
        } else if (store.fastForwardFactor === 50) {
            this.frameSkipCounter++;
            if (this.frameSkipCounter % 5 !== 0) shouldRender = false;
        }

        if (shouldRender) {
            this.draw();
        }

        // --- Stats Calculation ---
        const now = performance.now();
        if (now - this.lastStatUpdate > 500) {
            // Calculate TPS
            // ticksProcessed is local to the loop, we need a persistent counter or measure diff
            // Actually, we can just use the store's generation diff? No, that gets reset.
            // Let's track total ticks processed
            // For now, let's estimate TPS based on: time elapsed / tick interval?
            // Better: Counts

            // We need to track actual ticks processed in the last 500ms.
            // Let's add a member variable `ticksSinceLastStat` incremented in the tick loop.
            const tps = Math.round((this.ticksSinceLastStat / (now - this.lastStatUpdate)) * 1000);

            // Approximated FPS (Pixi ticker has FPS)
            const fps = Math.round(this.app.ticker.FPS);

            // Population 
            // This is expensive to count every frame, but okay every 500ms
            let population = 0;
            // Sampling/Estimation or full count? Full count is fine for < 1M cells.
            for (let i = 0; i < cells.length; i++) if ((cells[i] & 1) === 1) population++;

            useGameStore.getState().setStats({ fps, tps, population });
            useGameStore.setState({ generation: this.simulation.generation });

            this.lastStatUpdate = now;
            this.ticksSinceLastStat = 0;
        }
    }

    // --- LOD Rendering System ---

    private getLODLevel(): 'HIGH' | 'MID' | 'LOW' {
        const zoom = this.worldContainer.scale.x;
        if (zoom > 0.5) return 'HIGH';
        if (zoom > 0.1) return 'MID';
        return 'LOW';
    }

    private draw() {
        if (!this.graphics || !this.simulation) return;

        this.graphics.clear();
        const lod = this.getLODLevel();
        const store = useGameStore.getState();

        if (lod === 'HIGH') {
            this.renderHighZoom();
        } else if (lod === 'MID') {
            this.renderMidZoom();
        } else {
            this.renderLowZoom();
        }

        // Draw Fade Overlay (Background Clearing / Trails)
        if (this.fadeOverlay) {
            this.fadeOverlay.clear();
            const theme = THEMES[store.theme] || THEMES['Chill Night'];
            const alpha = this.forceClear ? 1.0 : (store.fadeAlpha || 0.2);

            this.fadeOverlay.beginFill(theme.background, alpha);
            this.fadeOverlay.drawRect(0, 0, this.app.screen.width, this.app.screen.height);
            this.fadeOverlay.endFill();

            if (this.forceClear) this.forceClear = false;
        }

        // Draw Selection Overlay
        this.renderSelection();

        // Grid Lines (Only at High Zoom)
        if (lod === 'HIGH' && store.zoom > 8) {
            const { width, height } = this.simulation.state;
            this.graphics.lineStyle(1 / store.zoom, 0x222222, 0.5); // Thin grey lines

            // Vertical
            for (let x = 0; x <= width; x++) {
                this.graphics.moveTo(x, 0);
                this.graphics.lineTo(x, height);
            }
            // Horizontal
            for (let y = 0; y <= height; y++) {
                this.graphics.moveTo(0, y);
                this.graphics.lineTo(width, y);
            }
        }
    }

    private renderHighZoom() {
        if (!this.graphics) return;
        const { cells, width } = this.simulation.state;
        const store = useGameStore.getState();
        const shape = store.cellShape;

        for (let i = 0; i < cells.length; i++) {
            const val = cells[i];
            if (val > 0) {
                const x = i % width;
                const y = Math.floor(i / width);

                // Use LUT for color based on age
                const color = this.colorLUT[val];
                this.graphics.beginFill(color);

                if (shape === 'square') {
                    this.graphics.drawRect(x, y, 0.9, 0.9);
                } else if (shape === 'circle') {
                    this.graphics.drawCircle(x + 0.5, y + 0.5, 0.4);
                } else {
                    this.graphics.drawRoundedRect(x, y, 0.9, 0.9, 0.2);
                }
                this.graphics.endFill();
            }
        }
    }

    private renderMidZoom() {
        if (!this.graphics) return;
        const { cells, width } = this.simulation.state;

        for (let i = 0; i < cells.length; i++) {
            const val = cells[i];
            if (val > 0) {
                const x = i % width;
                const y = Math.floor(i / width);
                this.graphics.beginFill(this.colorLUT[val]);
                this.graphics.drawRect(x, y, 1, 1);
                this.graphics.endFill();
            }
        }
    }

    private renderLowZoom() {
        if (!this.graphics) return;
        const store = useGameStore.getState();
        const theme = THEMES[store.theme] || THEMES['Chill Night'];

        // Density Heatmap
        // Block size: 4x4
        const BLOCK = 4;
        const { cells, width, height } = this.simulation.state;

        for (let y = 0; y < height; y += BLOCK) {
            for (let x = 0; x < width; x += BLOCK) {
                let activeCount = 0;

                // Count active in block
                // Check boundaries to avoid OOB
                const maxY = Math.min(y + BLOCK, height);
                const maxX = Math.min(x + BLOCK, width);

                for (let by = y; by < maxY; by++) {
                    const rowOffset = by * width;
                    for (let bx = x; bx < maxX; bx++) {
                        if (cells[rowOffset + bx] > 0) activeCount++;
                    }
                }

                if (activeCount > 0) {

                    const density = activeCount / (BLOCK * BLOCK);
                    const alpha = Math.min(1, 0.2 + density * 2); // Base visibility + density

                    // Use Theme Mid color for heatmap
                    this.graphics.beginFill(theme.cellMid, alpha);
                    this.graphics.drawRect(x, y, BLOCK, BLOCK);
                    this.graphics.endFill();
                }
            }
        }
    }

    private renderSelection() {
        if (this.isSelecting && this.selectionGraphics) {
            this.selectionGraphics.clear();
            this.selectionGraphics.lineStyle(2 / this.worldContainer.scale.x, 0x00FFFF, 1);
            this.selectionGraphics.beginFill(0x00FFFF, 0.2);

            const x = Math.min(this.selectionStart.x, this.selectionEnd.x);
            const y = Math.min(this.selectionStart.y, this.selectionEnd.y);
            const w = Math.abs(this.selectionEnd.x - this.selectionStart.x);
            const h = Math.abs(this.selectionEnd.y - this.selectionStart.y);

            this.selectionGraphics.drawRect(x, y, w, h);
            this.selectionGraphics.endFill();
        }
    }

    public destroy() {
        this.initToken++;
        this.stop();
        if (this.app.renderer) {
            this.app.stage.off('wheel', this.onWheel);
            this.app.destroy({ removeView: true });
        }
    }
}
