const getLevelLabel = (level: number): string => {
    switch (level) {
        case 1: // ERROR
            return '\x1b[31m[ERROR]\x1b[0m'; // Red
        case 2: // WARN
            return '\x1b[33m[WARNING]\x1b[0m'; // Yellow
        case 3: // INFO
            return '\x1b[32m[INFO]\x1b[0m'; // Green
        case 4: // DEBUG
            return '\x1b[36m[DEBUG]\x1b[0m'; // Cyan
        default:
            return `[${level}]`;
    }
};

export const simpleFormat = (id: string, level: number, ...args: any[]) => [
    `\x1b[38;5;208m[${id}]\x1b[0m`, 
    getLevelLabel(level), 
    '-', ...args];
