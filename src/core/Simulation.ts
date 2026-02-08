import { RNG } from '../utils/rng';

export class Simulation {
    public state: {
        width: number;
        height: number;
        cells: Uint8Array;
        buffer: Uint8Array;
    };
    public generation: number = 0;
    private wrap: boolean = true;
    private rng: RNG;

    constructor(width: number, height: number) {
        this.rng = new RNG(Date.now());
        this.state = {
            width,
            height,
            cells: new Uint8Array(width * height),
            buffer: new Uint8Array(width * height)
        };
    }

    public setWrap(wrap: boolean) {
        this.wrap = wrap;
    }

    public setSeed(seed: number) {
        this.rng.setSeed(seed);
    }

    public tick(): void {
        if (this.wrap) {
            this.tickWrapped();
        } else {
            this.tickFinite();
        }

        // Swap buffers
        const temp = this.state.cells;
        this.state.cells = this.state.buffer;
        this.state.buffer = temp;

        this.generation++;
    }

    public randomize(density: number): void {
        for (let i = 0; i < this.state.cells.length; i++) {
            this.state.cells[i] = this.rng.next() < density ? 1 : 0;
        }
        this.state.buffer.fill(0);
        this.generation = 0;
    }

    public clear(): void {
        this.state.cells.fill(0);
        this.state.buffer.fill(0);
        this.generation = 0;
    }

    private tickWrapped(): void {
        const { width, height, cells, buffer } = this.state;
        for (let y = 0; y < height; y++) {
            const yOffset = y * width;
            const yUp = ((y - 1 + height) % height) * width;
            const yDown = ((y + 1) % height) * width;

            for (let x = 0; x < width; x++) {
                const xLeft = (x - 1 + width) % width;
                const xRight = (x + 1) % width;

                let neighbors = 0;
                if ((cells[yUp + xLeft] & 0xFF) > 0) neighbors++;
                if ((cells[yUp + x] & 0xFF) > 0) neighbors++;
                if ((cells[yUp + xRight] & 0xFF) > 0) neighbors++;
                if ((cells[yOffset + xLeft] & 0xFF) > 0) neighbors++;
                if ((cells[yOffset + xRight] & 0xFF) > 0) neighbors++;
                if ((cells[yDown + xLeft] & 0xFF) > 0) neighbors++;
                if ((cells[yDown + x] & 0xFF) > 0) neighbors++;
                if ((cells[yDown + xRight] & 0xFF) > 0) neighbors++;

                this.applyRules(neighbors, cells[yOffset + x] & 0xFF, yOffset + x, buffer);
            }
        }
    }

    private tickFinite(): void {
        const { width, height, cells, buffer } = this.state;
        for (let y = 0; y < height; y++) {
            const yOffset = y * width;
            const yUp = (y > 0) ? (y - 1) * width : -1;
            const yDown = (y < height - 1) ? (y + 1) * width : -1;

            for (let x = 0; x < width; x++) {
                const xLeft = (x > 0) ? x - 1 : -1;
                const xRight = (x < width - 1) ? x + 1 : -1;

                let neighbors = 0;

                // Top Row
                if (yUp !== -1) {
                    if (xLeft !== -1 && (cells[yUp + xLeft] & 0xFF) > 0) neighbors++;
                    if ((cells[yUp + x] & 0xFF) > 0) neighbors++;
                    if (xRight !== -1 && (cells[yUp + xRight] & 0xFF) > 0) neighbors++;
                }

                // Middle Row
                if (xLeft !== -1 && (cells[yOffset + xLeft] & 0xFF) > 0) neighbors++;
                if (xRight !== -1 && (cells[yOffset + xRight] & 0xFF) > 0) neighbors++;

                // Bottom Row
                if (yDown !== -1) {
                    if (xLeft !== -1 && (cells[yDown + xLeft] & 0xFF) > 0) neighbors++;
                    if ((cells[yDown + x] & 0xFF) > 0) neighbors++;
                    if (xRight !== -1 && (cells[yDown + xRight] & 0xFF) > 0) neighbors++;
                }

                this.applyRules(neighbors, cells[yOffset + x] & 0xFF, yOffset + x, buffer);
            }
        }
    }

    private applyRules(neighbors: number, currentAge: number, index: number, buffer: Uint8Array) {
        if (currentAge > 0) {
            if (neighbors === 2 || neighbors === 3) {
                // Survives
                buffer[index] = Math.min(currentAge + 1, 255);
            } else {
                buffer[index] = 0;
            }
        } else {
            if (neighbors === 3) {
                buffer[index] = 1;
            } else {
                buffer[index] = 0;
            }
        }
    }
}
