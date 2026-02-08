import { useEffect, useRef, useState } from 'react';
import { parseRLE } from '../utils/rleParser';
import { useGameStore } from '../store/gameStore';

export const ImportModal = ({ onClose }: { onClose: () => void }) => {
    const [rleInput, setRleInput] = useState('');
    const [error, setError] = useState<string | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const setCustomPattern = useGameStore((state) => state.setCustomPattern);
    const setInteractionMode = useGameStore((state) => state.setInteractionMode);

    useEffect(() => {
        if (!rleInput.trim()) {
            // Clear canvas if empty
            const ctx = canvasRef.current?.getContext('2d');
            if (ctx && canvasRef.current) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            return;
        }

        try {
            const pattern = parseRLE(rleInput);
            setError(null);
            drawPreview(pattern);
        } catch (e) {
            setError((e as Error).message);
        }
    }, [rleInput]);

    const drawPreview = (pattern: { width: number; height: number; data: Uint8Array }) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Auto-scale to fit canvas
        const maxSize = Math.max(pattern.width, pattern.height);
        const scale = Math.min(300 / maxSize, 20); // Max 20px per cell, min fits in 300px

        canvas.width = pattern.width * scale;
        canvas.height = pattern.height * scale;

        ctx.fillStyle = '#171717'; // Neutral-900
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#22d3ee'; // Cyan-400
        for (let y = 0; y < pattern.height; y++) {
            for (let x = 0; x < pattern.width; x++) {
                if (pattern.data[y * pattern.width + x] === 1) {
                    ctx.fillRect(x * scale, y * scale, scale - 1, scale - 1);
                }
            }
        }
    };

    const handleImport = () => {
        try {
            const pattern = parseRLE(rleInput);
            setCustomPattern({
                width: pattern.width,
                height: pattern.height,
                data: pattern.data
            });
            setInteractionMode('draw'); // Switch to draw mode to stamp it
            onClose();
        } catch (e) {
            setError("Invalid RLE");
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-neutral-900 border border-neutral-700/50 rounded-xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh]">
                <div className="p-4 border-b border-neutral-800 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-white tracking-widest uppercase">Import Pattern</h2>
                    <button onClick={onClose} className="text-neutral-400 hover:text-white transition-colors">
                        ✕
                    </button>
                </div>

                <div className="p-6 flex-1 overflow-y-auto space-y-6">
                    <div>
                        <label className="block text-xs font-mono text-neutral-400 mb-2">RLE DATA</label>
                        <textarea
                            className="w-full h-32 bg-neutral-950 border border-neutral-800 rounded-lg p-3 text-xs font-mono text-neutral-300 focus:outline-none focus:border-cyan-500/50 transition-colors resize-none"
                            placeholder="x = 3, y = 3, rule = B3/S23..."
                            value={rleInput}
                            onChange={(e) => setRleInput(e.target.value)}
                        />
                        {error && <p className="text-red-400 text-xs mt-2 font-mono">⚠️ {error}</p>}
                    </div>

                    <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-4 flex items-center justify-center min-h-[150px]">
                        {!rleInput ? (
                            <span className="text-neutral-600 text-xs font-mono">PREVIEW AREA</span>
                        ) : (
                            <canvas ref={canvasRef} className="max-w-full max-h-[300px] object-contain image-pixelated" />
                        )}
                    </div>
                </div>

                <div className="p-4 border-t border-neutral-800 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg text-sm font-medium text-neutral-400 hover:bg-neutral-800 hover:text-white transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleImport}
                        disabled={!!error || !rleInput}
                        className="px-6 py-2 rounded-lg text-sm font-bold text-black bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_15px_-3px_rgba(34,211,238,0.4)] transition-all"
                    >
                        Import & Stamp
                    </button>
                </div>
            </div>
        </div>
    );
};
