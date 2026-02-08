import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

export const useKeyboardControls = () => {
    const store = useGameStore();

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore if input focused (though we don't have inputs yet really, except sliders which are inputs)
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
                return;
            }

            switch (e.key.toLowerCase()) {
                case ' ':
                case 'k': // YouTube style
                    e.preventDefault();
                    store.togglePlay();
                    break;
                case 's':
                    if (!store.isRunning) store.triggerStep();
                    break;
                case 'r':
                    if (e.shiftKey) { // Safety for Randomize
                        store.triggerRandomize(store.randomDensity);
                    }
                    break;
                case 'c':
                    if (e.shiftKey) { // Safety for Clear
                        store.triggerClear();
                    }
                    break;
                case 'h':
                    store.toggleCinematic();
                    break;
                case '?':
                case '/':
                    e.preventDefault(); // Prevent Firefox quick find
                    store.toggleShortcuts();
                    break;
                case 'escape':
                    if (store.showShortcuts) store.toggleShortcuts();
                    if (store.isCinematic) store.toggleCinematic();
                    break;
                case 'arrowright':
                    // Maybe pan? Or step if paused?
                    // Let's keep it simple for now.
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [store]);
};
