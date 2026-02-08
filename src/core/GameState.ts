export class GameState {
    public width: number;
    public height: number;
    public cells: Uint32Array; // Changed to Uint32Array (RGBA)
    public buffer: Uint32Array;

    constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
        this.cells = new Uint32Array(width * height);
        this.buffer = new Uint32Array(width * height);
    }

    public getIndex(x: number, y: number): number {
        // Toroidal wrapping
        const wx = (x + this.width) % this.width;
        const wy = (y + this.height) % this.height;
        return wy * this.width + wx;
    }

    // Helper to extract Age from the 32-bit integer (assuming Little Endian: AABBGGRR)
    // We store Age in Red channel (lowest byte)
    public getAge(x: number, y: number): number {
        return this.cells[this.getIndex(x, y)] & 0xFF;
    }

    public setCell(x: number, y: number, age: number): void {
        // Set Red channel to age, Alpha to 255 (0xFF000000 | age)
        this.cells[this.getIndex(x, y)] = 0xFF000000 | (age & 0xFF);
    }

    public randomize(density: number = 0.2): void {
        for (let i = 0; i < this.cells.length; i++) {
            // 1 = Alive (Age 1), 0 = Dead
            // Format: 0xAABBGGRR. We want Red=Age.
            // Dead: 0x00000000 (Transparent Black) or just 0
            // Alive: 0xFF000001 (Alpha=255, Red=1)
            this.cells[i] = Math.random() < density ? 1 : 0;
        }
    }

    public clear(): void {
        this.cells.fill(0);
    }

    public swapBuffers(): void {
        const temp = this.cells;
        this.cells = this.buffer;
        this.buffer = temp;
    }
}
