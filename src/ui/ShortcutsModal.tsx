import { X, Keyboard } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

export const ShortcutsModal = () => {
    const store = useGameStore();

    if (!store.showShortcuts) return null;

    const shortcuts = [
        { key: 'Space', desc: 'Toggle Play / Pause' },
        { key: 'S', desc: 'Step Forward (when paused)' },
        { key: 'Shift + R', desc: 'Randomize Grid' },
        { key: 'Shift + C', desc: 'Clear Grid' },
        { key: 'H', desc: 'Toggle Cinematic Mode (Hide UI)' },
        { key: '?', desc: 'Toggle this Help Menu' },
        { key: 'Esc', desc: 'Close Menu / Exit Cinematic' },
    ];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-neutral-900/90 border border-white/10 rounded-xl p-6 max-w-sm w-full shadow-2xl relative">

                {/* Close Button */}
                <button
                    onClick={store.toggleShortcuts}
                    className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
                >
                    <X size={20} />
                </button>

                <div className="flex items-center gap-3 mb-6">
                    <Keyboard className="text-cyan-400" size={24} />
                    <h2 className="text-lg font-bold text-white tracking-wide">Key Bindings</h2>
                </div>

                <div className="grid gap-3">
                    {shortcuts.map((s, i) => (
                        <div key={i} className="flex items-center justify-between text-sm group">
                            <span className="text-white/60 group-hover:text-white/80 transition-colors">{s.desc}</span>
                            <kbd className="px-2 py-1 bg-white/10 rounded text-cyan-400 font-mono text-xs border border-white/5 min-w-[30px] text-center">
                                {s.key}
                            </kbd>
                        </div>
                    ))}
                </div>

                <div className="mt-6 pt-4 border-t border-white/10 text-center text-xs text-white/30">
                    Press <span className="text-cyan-400">?</span> anytime to show this
                </div>
            </div>
        </div>
    );
};
