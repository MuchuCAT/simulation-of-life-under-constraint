
/**
 * RLE Parser for Game of Life
 * Supports standard RLE format with run-length encoding.
 * 
 * Header format: x = <width>, y = <height>, rule = <rule>
 * Body format: <run_count><tag>
 * Tags: b (dead), o (alive), $ (end of line), ! (end of pattern)
 */

export interface PatternData {
    width: number;
    height: number;
    data: Uint8Array; // 0 = dead, 1 = alive
    rule?: string;
    name?: string;
    author?: string;
    comments?: string[];
}

export const parseRLE = (rle: string): PatternData => {
    const lines = rle.trim().split('\n');
    let width = 0;
    let height = 0;
    let rule = '';
    const comments: string[] = [];
    let name = '';
    let author = '';
    let body = '';

    // 1. Parse Headers and Comments
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        if (trimmed.startsWith('#')) {
            // Metadata
            if (trimmed.startsWith('#N')) name = trimmed.substring(2).trim();
            else if (trimmed.startsWith('#O')) author = trimmed.substring(2).trim();
            else comments.push(trimmed);
        } else if (trimmed.startsWith('x')) {
            // Header line: x = m, y = n, rule = ...
            const parts = trimmed.split(',');
            parts.forEach(p => {
                const [key, val] = p.split('=').map(s => s.trim().toLowerCase());
                if (key === 'x') width = parseInt(val);
                if (key === 'y') height = parseInt(val);
                if (key === 'rule') rule = val; // Keep case for rule? Usually B3/S23
            });
        } else {
            // Body line
            body += trimmed;
        }
    }

    if (width === 0 || height === 0) {
        throw new Error("Invalid RLE: Missing width/height in header.");
    }

    // 2. Parse Body
    const data = new Uint8Array(width * height).fill(0);
    let x = 0;
    let y = 0;
    let countStr = '';

    for (let i = 0; i < body.length; i++) {
        const char = body[i];

        if (char === '!') {
            break; // End of pattern
        } else if (char === '$') {
            // End of line
            const count = countStr ? parseInt(countStr) : 1;
            y += count;
            x = 0;
            countStr = '';
        } else if (char >= '0' && char <= '9') {
            countStr += char;
        } else if (char === 'b' || char === 'o') {
            const count = countStr ? parseInt(countStr) : 1;
            const isAlive = char === 'o';

            for (let k = 0; k < count; k++) {
                if (x < width && y < height) {
                    if (isAlive) {
                        data[y * width + x] = 1;
                    }
                    // 'b' is dead, simplified 0 is already there
                }
                x++;
            }
            countStr = '';
        } else {
            // Ignore whitespaces or unknown chars in body (though RLE usually doesn't have spaces in body)
        }
    }

    return { width, height, data, rule, name, author, comments };
};

export const generateRLE = (data: Uint8Array, width: number, height: number, name?: string): string => {
    let rle = '';

    // Header
    if (name) rle += `#N ${name}\n`;
    rle += `x = ${width}, y = ${height}, rule = B3/S23\n`;

    // Body
    let currentRunCount = 0;
    let currentTag = '';
    let lineLength = 0;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const cell = data[y * width + x];
            const tag = cell ? 'o' : 'b';

            if (tag === currentTag) {
                currentRunCount++;
            } else {
                if (currentTag) {
                    rle += (currentRunCount > 1 ? currentRunCount : '') + currentTag;
                    lineLength += (currentRunCount > 1 ? currentRunCount.toString().length : 0) + 1;
                }
                currentTag = tag;
                currentRunCount = 1;
            }

            // Break long lines (standard practice is 70 chars)
            if (lineLength > 68) {
                rle += '\n';
                lineLength = 0;
            }
        }

        // Flush last run of the line
        if (currentTag) {
            rle += (currentRunCount > 1 ? currentRunCount : '') + currentTag;
            currentTag = '';
            currentRunCount = 0;
        }

        // End of line in RLE is '$', but we can optimize trailing dead cells?
        // Standard RLE: end each row with $
        // Optimization: Trailing 'b's before '$' can be omitted.
        // For simplicity v1: just append '$' 
        // Better optimization: if the line ended with 'b', remove them, then add '$'

        // Let's implement trailing 'b' removal for cleaner RLE
        // Logic above blindly added the 'b's.
        // Let's redo the line logic slightly? 
        // Actually, basic RLE is fine for now, let's just add '$' if not last line.

        if (y < height - 1) {
            rle += '$';
            lineLength++;
        }
    }

    rle += '!';
    return rle;
};
