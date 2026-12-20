/**
 * Single-playback coordinator across all audio waveform cards and video players.
 * Starting any media item immediately pauses every other active player on the page.
 */
const controllers = new Map();

export const mediaManager = {
  register(id, pauseFn) {
    controllers.set(id, pauseFn);
    return () => controllers.delete(id);
  },

  claim(activeId) {
    for (const [id, pauseFn] of controllers.entries()) {
      if (id !== activeId) {
        try {
          pauseFn();
        } catch {
          // Ignore already-disposed media elements
        }
      }
    }
  },

  pauseAll() {
    for (const pauseFn of controllers.values()) {
      try {
        pauseFn();
      } catch {
        // Ignore already-disposed media elements
      }
    }
  },
};
