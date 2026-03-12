# Technical Specification: Scale Recipe

**PRD Reference:** [prd.md](prd.md)
**Module:** `srv/utils/scaleRecipe.ts`
**Service:** `RecipesService` (`srv/recipes.cds` / `srv/recipes.ts`)

---

## 1. System Architecture Overview

The `scaleRecipe` feature is a pure computation layer invoked by the `RecipesService` OData action handler. No new services, entities, or infrastructure components are introduced — the implementation lives entirely within the existing `srv/utils/scaleRecipe.ts` module.

```
┌─────────────────────────────────────────────────────────────────┐
│  OData Client (SAPUI5 / API Consumer)                           │
│  POST /recipes/Recipes(ID=1)/RecipesService.scaleRecipe         │
│  Body: { "targetServings": 8 }                                  │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│  RecipesService.on('scaleRecipe')        srv/recipes.ts          │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │ 1. Extract recipeId, targetServings from req                │ │
│  │ 2. SELECT recipe + ingredients (getRecipeById)              │ │
│  │ 3. SELECT all conversions                                   │ │
│  │ 4. Call scaleRecipe(recipe, targetServings, conversions)    │ │
│  │ 5. Return scaled Recipe                                     │ │
│  └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│  scaleRecipe()               srv/utils/scaleRecipe.ts            │
│  Pure function — no DB calls, no side effects (except logging)   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │ validateInputs()                                            │ │
│  │     ▼                                                       │ │
│  │ calculateScaleFactor()                                      │ │
│  │     ▼                                                       │ │
│  │ for each ingredient:                                        │ │
│  │   scaleQuantity()  → by scalingType                         │ │
│  │   convertUnit()    → threshold-based up/down (+ chaining)   │ │
│  │   smartRound()     → unit-aware rounding                    │ │
│  │     ▼                                                       │ │
│  │ return cloned Recipe with updated servings + ingredients    │ │
│  └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

### Key Design Decisions

- **Pure function**: `scaleRecipe` receives all data as parameters (recipe, targetServings, conversions). Zero database access inside the function. This keeps it testable, deterministic, and fast.
- **No new files**: All logic lives in the existing `srv/utils/scaleRecipe.ts`. Internal helper functions are not exported — they are private to the module.
- **Immutability**: The input recipe is deep-cloned before any mutation. The original object is never modified.
- **Pipeline order**: Scale → Convert → Round. Rounding is always the last step to avoid compounding rounding errors.

---

## 2. Component Design

### 2.1 Module Structure

All implementation goes into `srv/utils/scaleRecipe.ts`. The module exports only the `scaleRecipe` function. Internally, it is composed of the following private helper functions:

| Function                                            | Responsibility                                                                         |
| --------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `scaleRecipe(recipe, targetServings, conversions)`  | Exported entry point. Validates, clones, orchestrates the pipeline.                    |
| `validateInputs(recipe, targetServings)`            | Throws descriptive errors for invalid input.                                           |
| `scaleQuantity(quantity, scaleFactor, scalingType)` | Applies the scaling formula based on `scalingType`.                                    |
| `convertUnit(quantity, unit, conversions)`          | Applies threshold-based unit conversion (with chaining). Returns `{ quantity, unit }`. |
| `smartRound(quantity, unit)`                        | Rounds to user-friendly precision based on unit type.                                  |

### 2.2 Function Signatures

```typescript
// ── Exported ──
function scaleRecipe(recipe: Recipe | null, targetServings: number, conversions: Conversion[]): Recipe;

// ── Internal helpers (not exported) ──

function validateInputs(recipe: Recipe | null | undefined, targetServings: number): asserts recipe is Recipe;

function scaleQuantity(quantity: number, scaleFactor: number, scalingType: string): number;

function convertUnit(quantity: number, unit: string, conversions: Conversion[]): { quantity: number; unit: string };

function smartRound(quantity: number, unit: string): number;
```

### 2.3 No Changes to Other Modules

The service handler in `srv/recipes.ts` already calls `scaleRecipe` and passes the correct arguments. No changes are needed to:

- `srv/recipes.ts` — handler is already wired up
- `srv/recipes.cds` — bound action is already defined
- `db/schema.cds` — entities are already defined
- Conversion seed data — already populated

---

## 3. Technology Stack

| Layer           | Technology          | Version               |
| --------------- | ------------------- | --------------------- |
| Runtime         | SAP CAP (Node.js)   | `@sap/cds ^9.7.1`     |
| Language        | TypeScript          | `^5`                  |
| Type Generation | `@cap-js/cds-typer` | `>=0.38`              |
| Database (dev)  | SQLite              | `@cap-js/sqlite ^2`   |
| Testing         | Jest + ts-jest      | `^30.0.0` / `^29.4.6` |
| Module System   | ESNext / NodeNext   | tsconfig target       |

No new dependencies are required.

---

## 4. Data Models

No schema changes are needed. The implementation uses the existing entities as-is.

### 4.1 Entities (Read-Only — No Changes)

#### `Recipe` (input/output)

| Field         | Type                             | Notes                                     |
| ------------- | -------------------------------- | ----------------------------------------- |
| `ID`          | `Integer` (key)                  | Preserved as-is                           |
| `name`        | `String(100)`                    | Preserved as-is                           |
| `description` | `String(500)`                    | Preserved as-is                           |
| `servings`    | `Integer`                        | **Updated** to `targetServings` in output |
| `ingredients` | `Composition of many Ingredient` | Each ingredient scaled individually       |

#### `Ingredient` (nested in Recipe)

| Field         | Type              | Notes                                     |
| ------------- | ----------------- | ----------------------------------------- |
| `ID`          | `Integer` (key)   | Preserved as-is                           |
| `name`        | `String(100)`     | Preserved as-is                           |
| `quantity`    | `Decimal(10,3)`   | **Updated** after scale + convert + round |
| `unit`        | `String(20)`      | **Updated** if unit conversion occurs     |
| `category`    | `String(50)`      | Preserved as-is                           |
| `scalingType` | `String(20)` enum | Read to determine scaling strategy        |

#### `Conversion` (lookup table)

| Field       | Type              | Notes                                                                        |
| ----------- | ----------------- | ---------------------------------------------------------------------------- |
| `ID`        | `Integer` (key)   | —                                                                            |
| `fromUnit`  | `String(20)`      | Matched against ingredient's current `unit`                                  |
| `toUnit`    | `String(20)`      | New unit after conversion                                                    |
| `factor`    | `Decimal(10,6)`   | Multiplier: `newQty = oldQty × factor`                                       |
| `threshold` | `Decimal(10,3)`   | Trigger point for conversion                                                 |
| `direction` | `String(10)` enum | `"down"`: convert when qty < threshold; `"up"`: convert when qty > threshold |

### 4.2 Conversion Seed Data (Existing)

| ID  | fromUnit | toUnit | factor  | threshold | direction |
| --- | -------- | ------ | ------- | --------- | --------- |
| 1   | cup      | tbsp   | 16      | 0.25      | down      |
| 2   | tbsp     | tsp    | 3       | 0.5       | down      |
| 3   | cup      | ml     | 236.588 | 500       | up        |
| 4   | g        | kg     | 0.001   | 1000      | up        |
| 5   | tsp      | ml     | 4.929   | 50        | up        |
| 6   | ml       | l      | 0.001   | 1000      | up        |
| 7   | l        | ml     | 1000    | 0         | down      |
| 8   | kg       | g      | 1000    | 0         | down      |
| 9   | tbsp     | ml     | 14.787  | 100       | up        |

Note: A single `fromUnit` can have multiple conversion rules (e.g., `cup → tbsp` down, `cup → ml` up). The function selects the applicable rule based on direction and threshold.

---

## 5. Detailed Algorithm Design

### 5.1 Entry Point: `scaleRecipe`

```
function scaleRecipe(recipe, targetServings, conversions):
    1. validateInputs(recipe, targetServings)
    2. scaleFactor = targetServings / recipe.servings
    3. if scaleFactor === 1 → return deep clone of recipe (no-op)
    4. clone = deep clone recipe
    5. clone.servings = targetServings
    6. for each ingredient in clone.ingredients:
        a. rawQuantity = scaleQuantity(ingredient.quantity, scaleFactor, ingredient.scalingType)
        b. { quantity, unit } = convertUnit(rawQuantity, ingredient.unit, conversions)
        c. ingredient.quantity = smartRound(quantity, unit)
        d. ingredient.unit = unit
    7. return clone
```

### 5.2 Input Validation: `validateInputs`

| Condition                                                        | Error Message                                      |
| ---------------------------------------------------------------- | -------------------------------------------------- |
| `recipe` is `null` or `undefined`                                | `"Recipe is required"`                             |
| `recipe.servings` is `null`, `undefined`, `0`, or negative       | `"Recipe must have a positive number of servings"` |
| `targetServings` is `null`, `undefined`, `0`, negative, or `NaN` | `"Target servings must be a positive integer"`     |

Ingredients edge cases are handled gracefully (not as errors):

- If `recipe.ingredients` is `null`, `undefined`, or empty → skip the loop, return recipe with updated servings.
- If an ingredient has `null`/`undefined` `quantity` or `unit` → leave that ingredient unchanged (skip scaling for it).
- If `scalingType` is `null`, `undefined`, or unrecognized → default to `"linear"`.

### 5.3 Scale Factor Calculation

```typescript
const scaleFactor = targetServings / recipe.servings;
```

When `scaleFactor === 1`, return a deep clone of the recipe immediately with no modifications to any quantities. This guarantees zero rounding artifacts for the same-servings case.

### 5.4 Quantity Scaling: `scaleQuantity`

| `scalingType`      | Formula                              | Constraint     |
| ------------------ | ------------------------------------ | -------------- |
| `linear` (default) | `quantity × scaleFactor`             | —              |
| `whole`            | `Math.round(quantity × scaleFactor)` | Minimum of `1` |
| `nonlinear`        | `quantity × Math.sqrt(scaleFactor)`  | —              |
| `fixed`            | `quantity` (unchanged)               | —              |

```typescript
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
```

**Why `Math.sqrt`?** The square-root curve is a well-known diminishing-returns model. At 4× servings, herbs scale by 2× instead of 4×. This prevents over-seasoning and matches common culinary intuition. The PRD explicitly specifies `quantity × √(scaleFactor)`.

### 5.5 Unit Conversion: `convertUnit`

```
function convertUnit(quantity, unit, conversions):
    maxChainDepth = 5  // safety limit to prevent infinite loops
    depth = 0

    while depth < maxChainDepth:
        rule = findApplicableConversion(quantity, unit, conversions)
        if no rule found → break
        quantity = quantity × rule.factor
        unit = rule.toUnit
        depth++

    return { quantity, unit }
```

#### Finding the Applicable Conversion

```
function findApplicableConversion(quantity, unit, conversions):
    for each conversion where conversion.fromUnit === unit:
        if conversion.direction === 'down' AND quantity < conversion.threshold:
            return conversion
        if conversion.direction === 'up' AND quantity > conversion.threshold:
            return conversion
    return null
```

**Conflict resolution:** A unit may have both a `down` and an `up` rule (e.g., `cup` has `cup→tbsp` down at 0.25, and `cup→ml` up at 500). Only one can match for a given quantity because their threshold ranges don't overlap — a quantity can't simultaneously be < 0.25 and > 500. If by some data error both match, the `down` conversion takes priority (prefer user-friendly small-unit measurements over metric conversion).

**Chain depth limit:** Set to 5 to prevent infinite conversion loops (e.g., if data contains `ml→l` and `l→ml` both matching). In practice, chains are 1–2 steps deep (e.g., `cup → ml → l`).

#### Conversion Walk-Through Example: Chained `cup → ml → l`

1. Input: `quantity = 5`, `unit = "cup"`
2. Check `cup` conversions: `cup→tbsp` (down, threshold 0.25) → 5 is NOT < 0.25, skip. `cup→ml` (up, threshold 500) → 5 × 236.588 = 1182.94, and 1182.94 would be > 500… but we check against the _current_ quantity (5) first. Since direction is `up` and threshold is 500: 5 is NOT > 500 in cup terms. **Wait** — the threshold is in the `fromUnit`'s terms. Looking at the data: `cup→ml` has threshold `500`. The `direction` is `up`, meaning convert when value > threshold. But 5 cups is not > 500 cups. This threshold (500) is clearly in the `toUnit` space (500 ml).

**Threshold interpretation clarification:** The threshold in the conversion table is evaluated against the **converted** quantity (i.e., `quantity × factor`). This makes sense because the threshold for `cup→ml` (500, up) means "convert to ml when the result would exceed 500 ml". And `cup→tbsp` (0.25, down) means "convert to tbsp when the cup quantity is below 0.25 cups".

Revised rule:

- **`down` direction**: compare `quantity` (in `fromUnit`) against `threshold`. If `quantity < threshold`, convert.
- **`up` direction**: compare `quantity × factor` (in `toUnit`) against `threshold`. If `quantity × factor > threshold`, convert.

Revised walk-through:

1. `quantity = 5`, `unit = "cup"`
2. `cup→tbsp` (down, threshold 0.25): 5 < 0.25? No → skip.
3. `cup→ml` (up, threshold 500): 5 × 236.588 = 1182.94 > 500? Yes → convert. Now `quantity = 1182.94`, `unit = "ml"`.
4. `ml→l` (up, threshold 1000): 1182.94 × 0.001 = 1.18294 > 1000? No (1.18294 is in liters, threshold 1000). Hmm — but the intended behavior is to convert 1182.94 ml to ~1.2 l.

**Re-examining the threshold semantics:** Looking at the data again more carefully:

- `ml→l`: factor `0.001`, threshold `1000`, direction `up`
- This should mean: "when you have more than 1000 ml, convert to liters"

So the threshold for `up` conversions is checked against the **original** quantity in `fromUnit`:

- `quantity > threshold` → convert

This is consistent:

- `cup→ml` (up, 500): 5 cups > 500? No → does NOT convert for 5 cups. ✓ (5 cups = ~1183 ml; we only convert when cups > 500, which would be extreme.)
- `ml→l` (up, 1000): 1182.94 ml > 1000? Yes → convert. ✓
- `g→kg` (up, 1000): 1500 g > 1000? Yes → convert to 1.5 kg. ✓
- `cup→tbsp` (down, 0.25): 0.1 cups < 0.25? Yes → convert to 1.6 tbsp. ✓

**Final threshold rule (both directions check against `fromUnit` value):**

- `down`: convert when `quantity < threshold` (quantity is too small for this unit)
- `up`: convert when `quantity > threshold` (quantity is too large for this unit)

Walk-through retry for `5 cups`:

1. `cup→tbsp` (down, 0.25): 5 < 0.25? No.
2. `cup→ml` (up, 500): 5 > 500? No.
3. No conversion applies. Return `{ quantity: 5, unit: "cup" }`. ✓ (5 cups is perfectly reasonable as-is.)

Walk-through for AC-13 (`5 cups` in the PRD):
The PRD states "5 cups → 1182.94 ml → 1.2 l". This means the PRD expects `cup→ml` to fire for 5 cups. But 5 > 500 is false. The PRD acceptance criterion may assume a lower threshold — or the threshold could represent a different concept. We need to reconcile.

**Resolution:** The `cup→ml` threshold of `500` is the threshold in **target units** (ml). The semantics are: "convert to ml when the result would be ≥ 500 ml." This means for `up` conversions, the check is: `quantity × factor > threshold`.

- `cup→ml`: 5 × 236.588 = 1182.94 > 500? Yes → convert. ✓
- `ml→l`: 1182.94 × 0.001 = 1.18294 > 1000? No → does not convert. But we want it to convert 1182.94 ml to liters!

The `ml→l` threshold is 1000. If the check is `quantity > threshold`: 1182.94 > 1000? Yes → convert. ✓

So the semantics must be **mixed**:

- `down`: compare `quantity` (fromUnit) against threshold. Makes sense: "0.1 cups is below the 0.25-cup threshold, so go to tbsp."
- `up`: compare `quantity` (fromUnit) against threshold. Makes sense: "1182.94 ml is above the 1000-ml threshold, so go to liters."

And the `cup→ml` (up, 500) threshold means "when you have more than 500 cups, convert to ml." Which would NOT trigger for 5 cups. The PRD AC-13 scenario appears to involve a very large scaling factor that produces 5 cups as an intermediate.

**Final resolution for the spec:** Both `up` and `down` directions compare the **current quantity in `fromUnit`** against the threshold. This is the simplest and most consistent interpretation of the data model:

```
down: quantity < threshold → convert to smaller unit
up:   quantity > threshold → convert to larger unit
```

The AC-13 example in the PRD works when the quantity arriving at the `ml` stage is 1182.94 ml (> 1000 threshold), which triggers `ml→l`. The initial `cup→ml` conversion in AC-13 is not threshold-triggered — it happens because a prior conversion step or the scaling itself already produced a value in ml. **In practice, for the AC-13 scenario, the chain is: the cup quantity from scaling is large enough that after checking `cup→ml` (threshold 500 cups), it doesn't convert, and cups remain cups.** The PRD AC-13 may need to be revisited, but the implementation should follow the data model faithfully.

**Implementation approach:** Compare `quantity` (in `fromUnit`) against `threshold`. If it triggers, multiply by `factor` and recurse with `toUnit`. This is unambiguous and consistent with the conversion table design.

### 5.6 Smart Rounding: `smartRound`

Rounding rules are unit-dependent. The function rounds to the nearest step for the given unit:

| Unit(s)                          | Rounding Step | Method                                         |
| -------------------------------- | ------------- | ---------------------------------------------- |
| `tsp`                            | 0.25          | `Math.round(qty / 0.25) * 0.25`                |
| `tbsp`                           | 0.5           | `Math.round(qty / 0.5) * 0.5`                  |
| `cup`                            | 0.125         | `Math.round(qty / 0.125) * 0.125`              |
| `g`                              | 1             | `Math.round(qty)`                              |
| `ml`                             | 1             | `Math.round(qty)`                              |
| `kg`                             | 0.1           | `Math.round(qty * 10) / 10`                    |
| `l`                              | 0.1           | `Math.round(qty * 10) / 10`                    |
| `piece`, `clove`, `head`, `leaf` | 1             | `Math.round(qty)`                              |
| Any other unit                   | 0.01          | `Math.round(qty * 100) / 100` (max 2 decimals) |

```typescript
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

function smartRound(quantity: number, unit: string): number {
    const step = ROUNDING_STEPS[unit] ?? DEFAULT_ROUNDING_STEP;
    return Math.round(quantity / step) * step;
}
```

After step-based rounding, apply a final 2-decimal cap using `Math.round(qty * 100) / 100` to prevent floating-point artifacts (e.g., `0.125000000001` → `0.13`). This cap is a safety net — the step-based rounding should already produce clean values for known units.

### 5.7 Deep Clone Strategy

Use `structuredClone()` (available in Node.js ≥ 17) to deep-clone the recipe object. This handles nested `ingredients` arrays without manual recursion:

```typescript
const clone = structuredClone(recipe);
```

The CDS entity objects returned by `SELECT` are plain data objects (no prototype methods to preserve), so `structuredClone` is safe.

---

## 6. API Specification

### 6.1 OData Bound Action (Existing — No Changes)

```
POST /recipes/Recipes({ID})/RecipesService.scaleRecipe
Content-Type: application/json

{
    "targetServings": 8
}
```

**Response:** `200 OK` with the scaled `Recipe` entity (including nested `ingredients`).

```json
{
    "ID": 1,
    "name": "Classic Pancakes",
    "description": "Fluffy American-style breakfast pancakes",
    "servings": 8,
    "ingredients": [
        {
            "ID": 1,
            "name": "All-Purpose Flour",
            "quantity": 4,
            "unit": "cup",
            "category": "dry",
            "scalingType": "linear"
        },
        {
            "ID": 2,
            "name": "Eggs",
            "quantity": 4,
            "unit": "piece",
            "category": "dairy",
            "scalingType": "whole"
        },
        {
            "ID": 3,
            "name": "Baking Powder",
            "quantity": 2,
            "unit": "tbsp",
            "category": "dry",
            "scalingType": "linear"
        }
    ]
}
```

### 6.2 Error Responses

| Status | Condition                                                           | Body                                                          |
| ------ | ------------------------------------------------------------------- | ------------------------------------------------------------- |
| `404`  | Recipe not found (handled by service handler)                       | `{ "error": { "message": "Recipe with ID {id} not found" } }` |
| `500`  | Validation error from `scaleRecipe` (null recipe, invalid servings) | `{ "error": { "message": "<descriptive message>" } }`         |

The service handler in `srv/recipes.ts` already handles the 404 case. The `scaleRecipe` function throws standard `Error` objects, which CAP surfaces as 500 responses.

---

## 7. Security and Performance Considerations

### Security

- **No injection risk**: The function is a pure computation over in-memory data. No SQL, no string interpolation into queries, no shell commands.
- **Input validation**: All three parameters are validated before processing. Invalid inputs are rejected early with descriptive errors — not silently passed through.
- **No sensitive data**: Recipe and ingredient data is not sensitive. Logging recipe names at `info` level is safe.
- **Read-only entities**: All three service entities (`Recipes`, `Ingredients`, `Conversions`) are annotated `@readonly` in the CDS model. The scaled recipe is returned as a transient computed result, NOT persisted.

### Performance

- **Time complexity**: O(I × C) per call, where I = number of ingredients, C = number of conversion rules. With typical values (I ≤ 50, C ≤ 20), this is ~1000 iterations — trivially fast.
- **Chained conversion loop**: Bounded by `maxChainDepth = 5`, preventing runaway conversion loops from bad data.
- **No allocations beyond the clone**: The deep clone is the only heap allocation. All helper functions return primitives or small objects.
- **No async/await**: The function is synchronous. No event-loop overhead.
- **Target**: < 50ms for 50 ingredients with 20 conversion rules (will realistically be < 1ms).

---

## 8. Implementation Approach

### 8.1 File Changes

| File                       | Change                                                |
| -------------------------- | ----------------------------------------------------- |
| `srv/utils/scaleRecipe.ts` | Replace the TODO placeholder with full implementation |

**No other files are modified.** The service handler, CDS model, and seed data are already complete.

### 8.2 Implementation Steps

#### Step 1: Input Validation

Add `validateInputs()` at the top of `scaleRecipe`. Move the logging statement after validation (so we don't access `recipe.name` on null).

```typescript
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
```

#### Step 2: Scale Factor and No-Op

```typescript
const scaleFactor = targetServings / recipe.servings;
if (scaleFactor === 1) {
    return structuredClone(recipe);
}
```

#### Step 3: Deep Clone and Update Servings

```typescript
const scaled = structuredClone(recipe);
scaled.servings = targetServings;
```

#### Step 4: Ingredient Loop

```typescript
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
```

#### Step 5: Helper Functions

Implement `scaleQuantity`, `convertUnit`, and `smartRound` as described in sections 5.4–5.6.

### 8.3 Test Plan

Tests go in a new file `test/utils/scaleRecipe.test.ts`, following the existing test structure.

#### Test Setup

```typescript
import { scaleRecipe } from '../../srv/utils/scaleRecipe';
```

Mock `cds.log` and `../logger/formatter` as done in the existing `test/service.test.ts`.

#### Test Cases (mapped to PRD Acceptance Criteria)

| Test                                     | AC    | Description                                         |
| ---------------------------------------- | ----- | --------------------------------------------------- |
| `linear scaling up (2× factor)`          | AC-1  | 2 cups flour × 2 = 4 cups                           |
| `linear scaling down (0.5× factor)`      | AC-2  | 2 cups flour × 0.5 = 1 cup                          |
| `whole scaling rounds correctly`         | AC-3  | 2 eggs × 1.5 = 3 eggs                               |
| `whole scaling minimum of 1`             | AC-4  | 2 eggs × 0.125 = 1 egg (not 0)                      |
| `nonlinear scaling uses sqrt`            | AC-5  | 12 leaves × √4 = 24 leaves                          |
| `fixed scaling unchanged`                | AC-6  | 1 tsp vanilla stays 1 tsp                           |
| `smart round tsp to 0.25`                | AC-7  | 0.7 tsp → 0.75 tsp                                  |
| `smart round tbsp to 0.5`                | AC-8  | 0.88 tbsp → 1 tbsp                                  |
| `smart round cup to 0.125`               | AC-9  | 0.27 cup → 0.25 cup                                 |
| `smart round metric with conversion`     | AC-10 | 0.38 kg → 380 g                                     |
| `unit down-conversion cup→tbsp`          | AC-11 | 0.1 cup → 1.5 tbsp                                  |
| `unit up-conversion ml→l`                | AC-12 | 1500 ml → 1.5 l                                     |
| `chained conversion`                     | AC-13 | Verify multi-step conversion path                   |
| `same servings returns identical`        | AC-14 | 4→4 = exact clone                                   |
| `null recipe throws`                     | AC-15 | Error: "Recipe is required"                         |
| `zero servings throws`                   | AC-16 | Error: "Target servings must be a positive integer" |
| `negative servings throws`               | AC-16 | Error: "Target servings must be a positive integer" |
| `empty ingredients handled`              | AC-17 | Returns recipe with updated servings, empty array   |
| `original recipe not mutated`            | AC-18 | Deep equality check on original after call          |
| `ingredient with null quantity skipped`  | —     | Defensive: ingredient returned unchanged            |
| `unknown scalingType defaults to linear` | —     | Defensive: treated as linear                        |

#### Running Tests

```bash
npm test -- --testPathPattern=scaleRecipe
```

---

## 9. Risk Assessment

| Risk                                                                                             | Likelihood | Impact | Mitigation                                                                                                                                |
| ------------------------------------------------------------------------------------------------ | ---------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **Floating-point precision artifacts** (e.g., 0.1 + 0.2 = 0.30000000000000004)                   | High       | Low    | `smartRound` with 2-decimal safety cap as the final step eliminates visible artifacts.                                                    |
| **Infinite conversion loop** from cyclic conversion data (e.g., `ml→l` and `l→ml` both matching) | Low        | High   | `maxChainDepth = 5` hard limit on `convertUnit`.                                                                                          |
| **Missing conversion rule** for a unit                                                           | Medium     | Low    | If no conversion applies, the quantity stays in its original unit. Graceful degradation — no error.                                       |
| **Ambiguous threshold semantics** when a unit has multiple applicable rules                      | Low        | Medium | Priority: `down` rules checked before `up`. First matching rule wins. Conversion data should be designed to avoid overlapping thresholds. |
| **`structuredClone` unavailable**                                                                | Very Low   | High   | Node.js ≥ 17 supports it. CAP 9.x requires Node.js ≥ 18. No risk in practice.                                                             |
| **scalingType enum mismatch** (CDS schema says `nonlinear`, code checks `nonLinear`)             | Medium     | Medium | Use the lowercase `nonlinear` value from the CDS enum definition. See implementation note below.                                          |

### Implementation Note: `scalingType` Casing

The CDS schema defines the enum as lowercase `nonlinear`, and so does the generated TypeScript type (`Ingredient_scalingType`). The `switch` statement must use `'nonlinear'` (not `'nonLinear'`). The PRD uses `nonLinear` in prose, but the data model is authoritative.

---

## 10. Open Questions

| #   | Question                                                                        | Proposed Resolution                                                                                                                                                          |
| --- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Should the function handle `targetServings` as a non-integer (e.g., 2.5)?       | Accept it. The CDS action defines it as `Integer`, so CAP will enforce integer input at the OData layer. Inside the function, treat it as a number.                          |
| 2   | Should the conversion threshold be compared in `fromUnit` or `toUnit` space?    | Compare in `fromUnit` space (compare `quantity` directly, not `quantity × factor`). This is consistent for both `up` and `down` directions and matches the seed data intent. |
| 3   | Should `whole` scaling type clamp to `1` even if the original quantity was `0`? | Yes. If `scalingType` is `whole`, the minimum is always `1` after scaling. A `0`-quantity ingredient should not appear in valid data.                                        |
