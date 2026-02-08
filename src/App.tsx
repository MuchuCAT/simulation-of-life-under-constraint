import { useEffect } from 'react';
import { GameCanvas } from './ui/GameCanvas';
import { Overlay } from './ui/Overlay';
import { ShortcutsModal } from './ui/ShortcutsModal';
import { useGameStore } from './store/gameStore';
import { decodeState } from './utils/urlUtils';
import { useKeyboardControls } from './hooks/useKeyboardControls';

function App() {
  const initializeFromURL = useGameStore((state) => state.initializeFromURL);
  useKeyboardControls();

  useEffect(() => {
    try {
      const params = window.location.search;
      if (params) {
        console.log("App: Found URL params, decoding...", params);
        const state = decodeState(params);
        console.log("App: Decoded state:", state);
        initializeFromURL(state);
        console.log("App: State initialized.");
      }
    } catch (e) {
      console.error("App: Failed to initialize from URL:", e);
    }
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-neutral-900">
      <GameCanvas />
      <Overlay />
      <ShortcutsModal />
    </div>
  );
}

export default App;
