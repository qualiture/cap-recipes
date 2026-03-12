import cds from '@sap/cds';
import { Conversion, Recipe } from '#cds-models/RecipesService';
import { simpleFormat } from '../logger/formatter';

const logger = cds.log('cds-scaleRecipe').setFormat(simpleFormat);

const MAX_CHAIN_DEPTH = 5;

const ROUNDING_STEPS: Record<string, number> = {
    tsp: 0.25,
    tbsp: 0.5,
    cup: 0.125,
    g: 1,
    ml: 1,
    kg: 0.1,
    l: 0.1,
    piece: 1,
    clove: 1,
    head: 1,
    leaf: 1,
};

const DEFAULT_ROUNDING_STEP = 0.01;

function validateInputs(recipe: Recipe | null | undefined, targetServings: number): asserts recipe is Recipe {
    if (!recipe) {
        throw new Error('Recipe is required');
    }
    if (!recipe.servings || recipe.servings <= 0) {
        throw new Error('Recipe must have a positive number of servings');
    }
    if (!targetServings || targetServings <= 0 || !Number.isFinite(targetServings)) {
        throw new Error('Target servings must be a positive integer');
    }
}

function scaleQuantity(quantity: number, scaleFactor: number, scalingType: string): number {
    switch (scalingType) {
        case 'whole':
            return Math.max(1, Math.round(quantity * scaleFactor));
        case 'nonlinear':
            return quantity * Math.sqrt(scaleFactor);
        case 'fixed':
            return quantity;
        case 'linear':
        default:
            return quantity * scaleFactor;
    }
}

function findApplicableConversion(quantity: number, unit: string, conversions: Conversion[]): Conversion | null {
    for (const conversion of conversions) {
        if (conversion.fromUnit !== unit) continue;
        if (conversion.direction === 'down' && quantity < conversion.threshold!) {
            return conversion;
        }
        if (conversion.direction === 'up' && quantity > conversion.threshold!) {
            return conversion;
        }
    }
    return null;
}

function convertUnit(quantity: number, unit: string, conversions: Conversion[]): { quantity: number; unit: string } {
    let depth = 0;
    while (depth < MAX_CHAIN_DEPTH) {
        const rule = findApplicableConversion(quantity, unit, conversions);
        if (!rule) break;
        quantity = quantity * rule.factor!;
        unit = rule.toUnit!;
        depth++;
    }
    return { quantity, unit };
}

function smartRound(quantity: number, unit: string): number {
    const step = ROUNDING_STEPS[unit] ?? DEFAULT_ROUNDING_STEP;
    const rounded = Math.round(quantity / step) * step;
    // Safety cap: max 2 decimal places to prevent floating-point artifacts
    return Math.round(rounded * 100) / 100;
}

function scaleRecipe(recipe: Recipe | null, targetServings: number, conversions: Conversion[]): Recipe {
    validateInputs(recipe, targetServings);

    logger.info(`Scaling recipe '${recipe.name}' from ${recipe.servings} to ${targetServings} servings`);

    const scaleFactor = targetServings / recipe.servings!;

    if (scaleFactor === 1) {
        return structuredClone(recipe);
    }

    const scaled = structuredClone(recipe);
    scaled.servings = targetServings;

    if (scaled.ingredients) {
        for (const ingredient of scaled.ingredients) {
            if (ingredient.quantity == null || ingredient.unit == null) continue;

            const scalingType = ingredient.scalingType ?? 'linear';
            const rawQuantity = scaleQuantity(ingredient.quantity, scaleFactor, scalingType);
            const converted = convertUnit(rawQuantity, ingredient.unit, conversions);
            ingredient.quantity = smartRound(converted.quantity, converted.unit);
            ingredient.unit = converted.unit;
        }
    }

    return scaled;
}

export { scaleRecipe };
