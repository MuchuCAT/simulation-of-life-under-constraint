/**
 * Simple Linear Congruential Generator (LCG) for deterministic randomness.
 * Not cryptographically secure, but perfect for simulations.
 */
export class RNG {
    private seed: number;

    constructor(seed: number) {
        this.seed = seed;
    }

    /**
     * Returns a pseudo-random number between 0 (inclusive) and 1 (exclusive).
     */
    public next(): number {
        // LCG constants (Microsoft Visual Basic)
        this.seed = (this.seed * 214013 + 2531011) % 4294967296;
        return this.seed / 4294967296;
    }

    /**
     * Resets the generator with a new seed.
     */
    public setSeed(seed: number) {
        this.seed = seed;
    }
}
