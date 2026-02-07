import cds from '@sap/cds';
import { simpleFormat } from '../../srv/logger/formatter';

describe('CDS Logger Formatter Tests', () => {
    test('simpleFormat should format log messages correctly', () => {
        const id = 'TEST_ID';
        const level = 2; // WARN
        const message = 'This is a warning message';
        const additionalInfo = { key: 'value' };

        const formattedMessage = simpleFormat(id, level, message, additionalInfo);

        expect(formattedMessage[0]).toBe('\x1b[38;5;208m[TEST_ID]\x1b[0m');
        expect(formattedMessage[1]).toBe('\x1b[33m[WARNING]\x1b[0m');
        expect(formattedMessage[2]).toBe('-');
        expect(formattedMessage[3]).toBe(message);
        expect(formattedMessage[4]).toBe(additionalInfo);
    });

    test('simpleFormat should handle different log levels', () => {
        const levels = [
            { level: 1, label: '\x1b[31m[ERROR]\x1b[0m' },
            { level: 2, label: '\x1b[33m[WARNING]\x1b[0m' },
            { level: 3, label: '\x1b[32m[INFO]\x1b[0m' },
            { level: 4, label: '\x1b[36m[DEBUG]\x1b[0m' },
            { level: 5, label: '[5]' }, // Unknown level
        ];

        levels.forEach(({ level, label }) => {
            const formattedMessage = simpleFormat('LEVEL_TEST', level, 'Test message');
            expect(formattedMessage[1]).toBe(label);
        });
    });
});
