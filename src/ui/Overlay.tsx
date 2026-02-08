
import { useGameStore } from '../store/gameStore';
import { ImportModal } from './ImportModal';
import { PATTERNS } from '../core/patterns';
import {
    Play, Pause, RefreshCw, StepForward, Settings2, X,
    FileUp, Share2, MousePointer2, Pencil,
    Eraser, Scan, Maximize, Copy, Check, Activity,
    MonitorPlay, Trash2, Globe, Layers, CircleHelp
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { encodeState, decodeState } from '../utils/urlUtils';
import { THEMES } from '../renderer/themes';

export const Overlay = () => {
    const store = useGameStore();
    const [isOpen, setIsOpen] = useState(false);
    const [density, setDensity] = useState(0.15);
    const [copied, setCopied] = useState(false);
    const [selectionCopied, setSelectionCopied] = useState(false);

    const [showImportModal, setShowImportModal] = useState(false);

    // Export Listener
    useEffect(() => {
        if (store.exportedRLE) {
            // Show toast or auto-copy?
            // Let's show a small dialog or toast at the bottom center
            // For now, let's just log it, but ideally we show UI
        }
    }, [store.exportedRLE]);

    const handleCopyExport = async () => {
        if (store.exportedRLE) {
            try {
                await navigator.clipboard.writeText(store.exportedRLE);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
                setTimeout(() => store.setExportedRLE(null), 3000); // Clear after 3s
            } catch (err) {
                console.error("Failed to copy:", err);
            }
        }
    };

    const handleShare = () => {
        const params = encodeState(store);
        const url = `${window.location.origin}${window.location.pathname}?${params} `;
        navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };


    const handleCopySelection = () => {
        if (!store.selection) return;
        store.triggerExportAction();
        setSelectionCopied(true);
        setTimeout(() => setSelectionCopied(false), 2000);
    };


    const [showHint, setShowHint] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => setShowHint(false), 5000);
        return () => clearTimeout(timer);
    }, []);

    // Cinematic Mode: Hide UI (show only a subtle hint)
    if (store.isCinematic) {
        return (
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white/20 text-xs font-mono pointer-events-none">
                PRESS <span className="text-white/40 font-bold">ESC</span> TO SHOW UI
            </div>
        );
    }

    return (
        <>
            {/* Vignette Overlay */}
            <div
                className="fixed inset-0 pointer-events-none z-10"
                style={{
                    background: store.theme === 'Paper Ink'
                        ? 'radial-gradient(circle at center, transparent 50%, rgba(100,100,100,0.1) 100%)'
                        : 'radial-gradient(circle at center, transparent 40%, rgba(0,0,0,0.5) 100%)'
                }}
            />

            {/* TOP BAR - Primary Controls */}
            <div className="absolute top-0 left-0 w-full h-16 bg-black/80 backdrop-blur-md border-b border-white/10 flex items-center justify-between px-6 z-50">

                {/* Branding & Status */}
                <div className="flex items-center gap-3">
                    <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                        LIFELAB
                    </h1>
                    <div className="h-4 w-[1px] bg-white/20 mx-2" />

                    {/* Toolbar Actions */}
                    <div className="flex items-center gap-1">
                        <button
                            onClick={handleShare}
                            className="p-2 text-white/60 hover:text-cyan-400 hover:bg-white/5 rounded-lg transition-all"
                            title="Share World"
                        >
                            {copied ? <span className="text-green-400 font-bold text-xs">COPIED</span> : <Share2 size={18} />}
                        </button>
                        <button
                            onClick={store.toggleCinematic}
                            className="p-2 text-white/60 hover:text-purple-400 hover:bg-white/5 rounded-lg transition-all"
                            title="Cinematic Mode (Hide UI)"
                        >
                            <MonitorPlay size={18} />
                        </button>
                        <button
                            onClick={() => setShowImportModal(true)}
                            className="p-2 text-white/60 hover:text-orange-400 hover:bg-white/5 rounded-lg transition-all"
                            title="Import RLE Pattern"
                        >
                            <FileUp size={18} />
                        </button>
                        <button
                            onClick={store.toggleShortcuts}
                            className="p-2 text-white/60 hover:text-yellow-400 hover:bg-white/5 rounded-lg transition-all"
                            title="Keyboard Shortcuts"
                        >
                            <CircleHelp size={18} />
                        </button>
                    </div>

                    <div className="h-4 w-[1px] bg-white/20 mx-2" />
                    <div className="flex items-center gap-2 text-xs font-mono text-white/60">
                        <Activity size={12} className={store.isRunning ? "text-green-400 animate-pulse" : "text-white/20"} />
                        <span>GEN: {store.generation}</span>
                    </div>
                </div>

                {/* Central Playback Controls */}
                <div className="flex items-center gap-2 absolute left-1/2 -translate-x-1/2">
                    {/* Clear */}
                    <button
                        onClick={() => store.triggerClear()}
                        className="p-2 rounded-lg hover:bg-white/10 text-white/40 hover:text-red-400 transition-colors"
                        title="Clear Grid"
                    >
                        <Trash2 size={18} />
                    </button>

                    {/* Randomize (Quick) */}
                    <button
                        onClick={() => store.triggerRandomize(density)}
                        className="p-2 rounded-lg hover:bg-white/10 text-white/40 hover:text-cyan-400 transition-colors"
                        title={`Randomize(${Math.round(density * 100)} %)`}
                    >
                        <RefreshCw size={18} />
                    </button>

                    <div className="h-4 w-[1px] bg-white/10 mx-2" />

                    {/* Step (Only when paused) */}
                    <button
                        onClick={store.triggerStep}
                        disabled={store.isRunning}
                        className={`p-2 rounded-lg transition-colors ${store.isRunning ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white/10 text-white/80'}`}
                        title="Step Forward (1 Tick)"
                    >
                        <StepForward size={20} />
                    </button>

                    {/* Play/Pause */}
                    <button
                        onClick={store.togglePlay}
                        className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold transition-all shadow-lg ${store.isRunning
                            ? 'bg-red-500/20 text-red-400 border border-red-500/50 hover:bg-red-500/30'
                            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 hover:bg-emerald-500/30'
                            }`}
                    >
                        {store.isRunning ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                        <span>{store.isRunning ? 'HALT' : 'RUN'}</span>
                    </button>

                    {/* Speed Indicator (Visible in Basic Mode) */}
                    {!store.isAdvancedMode && store.speed > 1 && (
                        <div className="flex items-center gap-1 px-3 py-1 bg-white/5 rounded-full border border-white/10">
                            <Activity size={12} className="text-cyan-400" />
                            <span className="text-xs font-mono text-cyan-400">{store.speed}x</span>
                        </div>
                    )}
                </div>

                {/* Right Tools & Settings */}
                <div className="flex items-center gap-4">

                    {/* Interaction Modes */}
                    <div className="flex bg-white/5 rounded-lg p-1 border border-white/5">
                        <ToolButton
                            active={store.interactionMode === 'pan'}
                            onClick={() => store.setInteractionMode('pan')}
                            icon={<MousePointer2 size={16} />}
                            title="Pan/Zoom"
                        />
                        <ToolButton
                            active={store.interactionMode === 'draw'}
                            onClick={() => store.setInteractionMode('draw')}
                            icon={<Pencil size={16} />}
                            title="Draw (Stamp)"
                        />
                        <ToolButton
                            active={store.interactionMode === 'select'}
                            onClick={() => store.setInteractionMode('select')}
                            icon={<Scan size={16} />}
                            title="Select Area"
                        />
                        <ToolButton
                            active={store.interactionMode === 'erase'}
                            onClick={() => store.setInteractionMode('erase')}
                            icon={<Eraser size={16} />}
                            title="Erase"
                        />
                        <div className="w-[1px] h-6 bg-white/10 mx-1" />
                        <ToolButton
                            active={false}
                            onClick={store.triggerFitToGrid}
                            icon={<Maximize size={16} />}
                            title="Fit to Grid (F)"
                        />
                    </div>

                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className={`p-2 rounded-lg transition-colors ${isOpen ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white'}`}
                    >
                        <Settings2 size={20} />
                    </button>
                </div>

                {/* FAST FORWARD INDICATOR (Center overlay) */}
                {store.fastForwardFactor > 1 && store.isRunning && (
                    <div className="absolute left-1/2 -translate-x-1/2 top-20 flex flex-col items-center pointer-events-none animate-pulse z-40">
                        <div className="bg-cyan-500/20 text-cyan-400 border border-cyan-500/50 px-3 py-1 rounded-full text-[10px] font-bold tracking-widest backdrop-blur-md">
                            FAST FORWARD x{store.fastForwardFactor}
                        </div>
                    </div>
                )}
            </div>

            {/* BOTTOM STATUS STRIP */}
            {!store.isCinematic && (
                <div className="absolute bottom-0 left-0 w-full h-8 bg-black/80 backdrop-blur-md border-t border-white/10 flex items-center justify-between px-4 text-[10px] font-mono text-white/40 z-50 pointer-events-none">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                            <span className="text-white/20">POP:</span>
                            <span className="text-white/80">{store.stats.population.toLocaleString()}</span>
                        </div>
                        {store.isAdvancedMode && (
                            <>
                                <div className="h-3 w-[1px] bg-white/10" />
                                <div className="flex items-center gap-1">
                                    <span className="text-white/20">TPS:</span>
                                    <span className="text-cyan-400">{store.stats.tps}</span>
                                    <span className="text-white/20">/ {store.targetTPS * store.fastForwardFactor}</span>
                                </div>
                                <div className="h-3 w-[1px] bg-white/10" />
                                <div className="flex items-center gap-1">
                                    <span className="text-white/20">FPS:</span>
                                    <span className="text-white/60">{store.stats.fps}</span>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="flex items-center gap-4">
                        {store.isAdvancedMode && (
                            <div className="flex items-center gap-2">
                                <div className={`w-1.5 h-1.5 rounded-full ${store.worldWrap ? 'bg-cyan-500' : 'bg-red-500'}`} />
                                <span>{store.worldWrap ? 'WRAP' : 'WALLS'}</span>
                            </div>
                        )}
                        <div className="h-3 w-[1px] bg-white/10" />
                        <div>v1.0</div>
                    </div>
                </div>
            )}

            {/* IMPORT MODAL */}
            {showImportModal && <ImportModal onClose={() => setShowImportModal(false)} />}

            {/* EXPORT TOAST */}
            {store.exportedRLE && (
                <div className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-neutral-900/90 border border-cyan-500/30 text-white px-6 py-4 rounded-xl shadow-2xl z-[100] flex flex-col items-center gap-2 backdrop-blur-md animate-in fade-in slide-in-from-bottom-4">
                    <div className="flex items-center gap-2">
                        <span className="text-cyan-400 text-lg">✨</span>
                        <span className="font-bold">Pattern Exported!</span>
                    </div>
                    <div className="flex gap-2 w-full">
                        <input
                            readOnly
                            value={store.exportedRLE.substring(0, 30) + "..."}
                            className="bg-black/50 border border-neutral-700 rounded px-2 py-1 text-xs font-mono text-neutral-400 flex-1 outline-none w-48"
                        />
                        <button
                            onClick={handleCopyExport}
                            className={`px-3 py-1 rounded text-xs font-bold transition-all ${copied ? 'bg-green-500 text-black' : 'bg-cyan-500 text-black hover:bg-cyan-400'}`}
                        >
                            {copied ? 'COPIED' : 'COPY'}
                        </button>
                    </div>
                    <button onClick={() => store.setExportedRLE(null)} className="absolute -top-2 -right-2 bg-neutral-800 text-neutral-400 rounded-full w-6 h-6 text-xs hover:text-white border border-neutral-700">✕</button>
                </div>
            )}

            {/* SELECTION CONTEXT BAR */}
            {store.selection && (
                <div className="absolute bottom-12 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur-md border border-white/20 rounded-xl p-2 flex items-center gap-2 z-50 animate-in fade-in slide-in-from-bottom-4">
                    <div className="px-3 text-xs font-mono text-cyan-400 border-r border-white/10">
                        {store.selection.width} x {store.selection.height}
                    </div>

                    <button
                        onClick={handleCopySelection}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors text-xs font-bold"
                    >
                        {selectionCopied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                        {selectionCopied ? "COPIED RLE" : "COPY RLE"}
                    </button>

                    <button
                        onClick={() => store.setSelection(null)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors"
                    >
                        <X size={14} />
                    </button>
                </div>
            )}

            {/* SIDE PANEL (Lab Settings) */}
            <div className={`absolute top-16 right-0 h-[calc(100%-4rem)] w-72 bg-black/90 backdrop-blur-xl border-l border-white/10 transition-transform duration-300 z-40 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                <div className="p-6 space-y-8 overflow-y-auto h-full pb-20">

                    {/* Mode Toggle */}
                    <div className="flex items-center justify-between bg-white/5 p-3 rounded-lg border border-white/10">
                        <span className="text-sm font-bold text-white/80">Interface Mode</span>
                        <button
                            onClick={store.toggleAdvancedMode}
                            className={`px-3 py-1 rounded text-xs font-bold transition-all ${store.isAdvancedMode
                                ? 'bg-purple-500/20 text-purple-400 border border-purple-500/50'
                                : 'bg-green-500/20 text-green-400 border border-green-500/50'
                                }`}
                        >
                            {store.isAdvancedMode ? 'ADVANCED' : 'BASIC'}
                        </button>
                    </div>

                    {/* Section: Scenarios */}
                    <div className="space-y-4">
                        <SectionHeader label="Scenarios" icon={<Activity size={12} />} />
                        <div className="grid grid-cols-2 gap-2">
                            <ScenarioButton label="Gosper Gun" onClick={() => store.triggerScenario('gosper')} />
                            <ScenarioButton label="R-Pentomino" onClick={() => store.triggerScenario('r_pentomino')} />
                            <ScenarioButton label="Oscillators" onClick={() => store.triggerScenario('oscillators')} />
                            <ScenarioButton label="Glider Army" onClick={() => store.triggerScenario('gliders')} />
                            <ScenarioButton label="Chaos (50%)" onClick={() => store.triggerScenario('chaos')} isDanger />
                        </div>
                    </div>

                    {/* Section: Memory (Save/Load) - ADVANCED ONLY */}
                    {store.isAdvancedMode && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
                            <SectionHeader label="Memory Slots" icon={<Settings2 size={12} />} />
                            <div className="grid grid-cols-3 gap-2">
                                {[1, 2, 3].map(slot => (
                                    <div key={slot} className="flex flex-col gap-1">
                                        <div className="text-[10px] text-center text-white/30 font-mono">SLOT {slot}</div>
                                        <div className="flex gap-1">
                                            <button
                                                onClick={() => {
                                                    const data = encodeState(store);
                                                    localStorage.setItem(`lifelab_slot_${slot} `, data);
                                                }}
                                                className="flex-1 bg-white/5 hover:bg-cyan-500/20 hover:text-cyan-400 border border-white/5 rounded text-[10px] py-1 transition-colors"
                                                title="Save State"
                                            >
                                                SV
                                            </button>
                                            <button
                                                onClick={() => {
                                                    const data = localStorage.getItem(`lifelab_slot_${slot} `);
                                                    if (data) {
                                                        const state = decodeState(data);
                                                        store.initializeFromURL(state);
                                                    }
                                                }}
                                                className="flex-1 bg-white/5 hover:bg-purple-500/20 hover:text-purple-400 border border-white/5 rounded text-[10px] py-1 transition-colors"
                                                title="Load State"
                                            >
                                                LD
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Section: Patterns */}
                    <div className="space-y-4">
                        <SectionHeader label="Patterns" icon={<Pencil size={12} />} />
                        <div className="grid grid-cols-2 gap-2">
                            {Object.entries(PATTERNS).map(([key, pattern]) => (
                                <button
                                    key={key}
                                    onClick={() => {
                                        store.setSelectedPattern(key);
                                        store.setInteractionMode('draw');
                                    }}
                                    className={`text-left px-3 py-2 rounded border transition-all text-xs ${store.selectedPattern === key
                                        ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400'
                                        : 'bg-white/5 border-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                                        }`}
                                >
                                    <div className="font-bold">{pattern.name}</div>
                                    <div className="text-[10px] opacity-50">{pattern.width}x{pattern.height}</div>
                                </button>
                            ))}
                        </div>
                        {/* Rotation Control */}
                        <div className="flex items-center justify-between bg-white/5 p-2 rounded border border-white/5 mt-2">
                            <span className="text-xs text-white/40">ROTATION</span>
                            <div className="flex items-center gap-2">
                                <span className="text-cyan-400 font-mono font-bold">{store.patternRotation}°</span>
                                <button
                                    onClick={store.rotatePattern}
                                    className="p-1 hover:bg-white/10 rounded text-white/60 hover:text-white"
                                    title="Rotate Pattern (R)"
                                >
                                    <RefreshCw size={14} />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Section: Environment */}
                    <div className="space-y-4">
                        <SectionHeader label="Environment" icon={<Activity size={12} />} />

                        {/* Rules Display - ADVANCED ONLY */}
                        {store.isAdvancedMode && (
                            <div className="bg-white/5 p-3 rounded border border-white/5 animate-in fade-in">
                                <div className="text-xs text-white/40 mb-1">RULESET</div>
                                <div className="font-mono text-cyan-400 font-bold">CONWAY B3/S23</div>
                            </div>
                        )}

                        {/* Density Slider */}
                        <ControlSlider
                            label="Random Density"
                            value={density}
                            displayValue={`${Math.round(density * 100)}% `}
                            min={0.01} max={0.5} step={0.01}
                            onChange={(v) => { setDensity(v); }}
                        />
                        <button
                            onClick={() => store.triggerRandomize(density)}
                            className="w-full py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs font-mono text-white/60 transition-colors"
                        >
                            RANDOMIZE GRID
                        </button>

                        {/* World Wrap Toggle - ADVANCED ONLY */}
                        {store.isAdvancedMode && (
                            <div className="flex items-center justify-between bg-white/5 p-2 rounded border border-white/5 animate-in fade-in">
                                <div className="flex items-center gap-2 text-xs text-white/60">
                                    <Globe size={14} />
                                    <span>WORLD MODE</span>
                                </div>
                                <button
                                    onClick={store.toggleWorldWrap}
                                    className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${store.worldWrap
                                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50'
                                        : 'bg-orange-500/20 text-orange-400 border border-orange-500/50'
                                        }`}
                                >
                                    {store.worldWrap ? 'WRAP (TOROIDAL)' : 'WALLS (FINITE)'}
                                </button>
                            </div>
                        )}

                        {/* Simulation Speed (TPS) */}
                        <ControlSlider
                            label="Target Speed (TPS)"
                            value={store.targetTPS}
                            displayValue={`${store.targetTPS} `}
                            min={10} max={200} step={10}
                            onChange={store.setTargetTPS}
                        />
                    </div>

                    {/* Section: Visuals - ALL VISUALS ADVANCED? maybe keep Zoom */}
                    <div className="space-y-4">
                        <SectionHeader label="Visuals" icon={<Layers size={12} />} />

                        {/* Shape Selector */}
                        <div className="grid grid-cols-3 gap-1 bg-white/5 p-1 rounded">
                            {(['square', 'rounded', 'circle'] as const).map(shape => (
                                <button
                                    key={shape}
                                    onClick={() => store.setCellShape(shape)}
                                    className={`text-[10px] uppercase font-mono py-1 rounded transition-all ${store.cellShape === shape
                                        ? 'bg-cyan-500 text-black font-bold'
                                        : 'text-white/40 hover:text-white'
                                        }`}
                                >
                                    {shape}
                                </button>
                            ))}
                        </div>

                        {/* Theme Selector */}
                        <div className="space-y-2">
                            <div className="text-xs text-white/40">COLOR THEME</div>
                            <div className="grid grid-cols-1 gap-1 bg-white/5 p-1 rounded">
                                {Object.keys(THEMES).map(themeName => (
                                    <button
                                        key={themeName}
                                        onClick={() => store.setTheme(themeName)}
                                        className={`px-3 py-1.5 rounded transition-all text-xs font-bold text-left flex items-center gap-2 ${store.theme === themeName
                                            ? 'bg-purple-500/20 text-purple-400 border border-purple-500/50'
                                            : 'text-white/40 hover:text-white hover:bg-white/5'
                                            }`}
                                    >
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#' + THEMES[themeName].cellMid.toString(16).padStart(6, '0') }} />
                                        {themeName}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Zoom Slider */}
                        <ControlSlider
                            label="Zoom"
                            value={store.zoom}
                            displayValue={`${store.zoom.toFixed(1)} x`}
                            min={0.1} max={10} step={0.1}
                            onChange={store.setZoom}
                        />
                    </div>

                </div>
            </div>

            {/* Contextual Help Bar - Bottom Center */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 pointer-events-none z-40">
                <div className="bg-black/50 backdrop-blur text-white/60 text-xs px-4 py-2 rounded-full border border-white/10 flex items-center gap-2">
                    {store.interactionMode === 'draw' && (
                        <>
                            <span className="text-cyan-400 font-bold">STAMP MODE:</span>
                            <span>Select pattern • Press 'R' to Rotate • Click to place</span>
                        </>
                    )}
                    {store.interactionMode === 'pan' && (
                        <>
                            <span className="text-white font-bold">PAN MODE:</span>
                            <span>Drag to move • Wheel to Zoom</span>
                        </>
                    )}
                    {store.interactionMode === 'erase' && (
                        <>
                            <span className="text-red-400 font-bold">ERASE MODE:</span>
                            <span>Click to remove cells</span>
                        </>
                    )}
                </div>
            </div>

            {/* Micro-Onboarding Hint */}
            {showHint && !store.isCinematic && (
                <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 px-4 py-2 rounded-full text-xs font-bold animate-pulse pointer-events-none z-30">
                    ✨ Click & Drag to bring data to life
                </div>
            )}

            {/* Global Keyboard Listener */}
            <KeyboardListener />
        </>
    );
};

// --- Subcomponents ---

const ToolButton = ({ active, onClick, icon, title }: { active?: boolean, onClick: () => void, icon: React.ReactNode, title: string }) => (
    <button
        onClick={onClick}
        title={title}
        className={`p-2 rounded-lg transition-all ${active
            ? 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/20'
            : 'text-white/40 hover:text-white hover:bg-white/10'
            }`}
    >
        {icon}
    </button>
);

const ScenarioButton = ({ label, onClick, isDanger }: { label: string, onClick: () => void, isDanger?: boolean }) => (
    <button
        onClick={onClick}
        className={`p-3 rounded border text-xs font-bold transition-all text-left
            ${isDanger
                ? 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20 hover:text-red-300'
                : 'bg-white/5 border-white/5 text-white/60 hover:bg-white/10 hover:text-white'
            }`}
    >
        {label}
    </button>
);

const SectionHeader = ({ label, icon }: { label: string, icon: React.ReactNode }) => (
    <div className="flex items-center gap-2 text-xs font-mono text-white/40 uppercase tracking-widest border-b border-white/10 pb-2">
        {icon}
        <span>{label}</span>
    </div>
);

// Hacky keyboard listener component
const KeyboardListener = () => {
    const store = useGameStore();
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'r' || e.key === 'R') {
                store.rotatePattern();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);
    return null;
};

const ControlSlider = ({ label, value, displayValue, min, max, step, onChange }:
    { label: string, value: number, displayValue: string, min: number, max: number, step: number, onChange: (v: number) => void }) => (
    <div className="space-y-2">
        <div className="flex justify-between text-xs">
            <span className="text-white/60">{label}</span>
            <span className="text-cyan-400 font-mono">{displayValue}</span>
        </div>
        <input
            type="range"
            min={min} max={max} step={step}
            value={value}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-500"
        />
    </div>
);
