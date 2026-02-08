/**
 * Common fractions recognized by the formatter, ordered by denominator size.
 */
const COMMON_FRACTIONS: Array<{ decimal: number; numerator: number; denominator: number }> = [
    { decimal: 1 / 8, numerator: 1, denominator: 8 },
    { decimal: 1 / 4, numerator: 1, denominator: 4 },
    { decimal: 1 / 3, numerator: 1, denominator: 3 },
    { decimal: 3 / 8, numerator: 3, denominator: 8 },
    { decimal: 1 / 2, numerator: 1, denominator: 2 },
    { decimal: 5 / 8, numerator: 5, denominator: 8 },
    { decimal: 2 / 3, numerator: 2, denominator: 3 },
    { decimal: 3 / 4, numerator: 3, denominator: 4 },
    { decimal: 7 / 8, numerator: 7, denominator: 8 },
];

/** Maximum tolerance when matching a decimal to a known fraction. */
const FRACTION_TOLERANCE = 0.05;

export default {
    /**
     * Converts a numeric quantity to a friendly fraction string.
     * Only applies to values less than 10; values >= 10 are returned as-is.
     *
     * Examples:
     *   0.25  → "1/4"
     *   0.5   → "1/2"
     *   3.5   → "3 1/2"
     *   2.875 → "2 7/8"
     *   7     → "7"
     *   12.5  → "12.5"
     */
    formatFriendlyFraction: (value: number | string | null | undefined): string => {
        if (value == null) return '';

        const num = typeof value === 'string' ? parseFloat(value) : value;
        if (isNaN(num)) return '';

        // Only format values less than 10
        if (num >= 10) return String(num);

        // Whole numbers need no fraction formatting
        if (Number.isInteger(num)) return String(num);

        const wholePart = Math.floor(num);
        const decimalPart = num - wholePart;

        // Find the closest matching common fraction
        let bestMatch: (typeof COMMON_FRACTIONS)[number] | null = null;
        let bestDiff = FRACTION_TOLERANCE;

        for (const frac of COMMON_FRACTIONS) {
            const diff = Math.abs(decimalPart - frac.decimal);
            if (diff < bestDiff) {
                bestDiff = diff;
                bestMatch = frac;
            }
        }

        // No close fraction found — return the number as-is
        if (!bestMatch) return String(num);

        const fractionStr = `${bestMatch.numerator}/${bestMatch.denominator}`;

        return wholePart > 0 ? `${wholePart} ${fractionStr}` : fractionStr;
    },
};
