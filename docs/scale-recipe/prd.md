# PRD: Scale Recipe

## 1. Feature Name

**Scale Recipe** — Intelligent ingredient scaling with smart rounding and unit conversion for the Recipes Service.

## 2. Goal

### Problem

When users want to cook a recipe for a different number of servings than originally specified, they must manually recalculate every ingredient quantity. This is tedious, error-prone, and produces awkward numbers (e.g., "0.237 tsp of baking powder" or "0.5 eggs"). Different ingredient types also scale differently — herbs don't increase linearly, eggs can't be fractional, and a pinch of vanilla extract stays constant regardless of batch size. Additionally, scaled quantities often result in inconvenient units (e.g., "0.1 cups" is more practical expressed as tablespoons).

### Solution

Implement the `scaleRecipe` function that takes a recipe, a target number of servings, and a conversion reference table, and returns a new recipe with all ingredient quantities intelligently adjusted. The function handles four scaling behaviors (`linear`, `whole`, `nonLinear`, `fixed`), applies smart rounding to produce user-friendly quantities, and performs automatic unit conversions when a quantity crosses a practical threshold (e.g., converting 0.1 cups to tablespoons, or 2000 ml to 2 liters).

### Impact

- **User experience:** Eliminates manual math and produces kitchen-friendly measurements that cooks can actually use.
- **Accuracy:** Reduces cooking errors caused by awkward or imprecise ingredient amounts.
- **Engagement:** Makes the recipe service significantly more useful, encouraging users to explore recipes for different group sizes.

## 3. User Personas

| Persona          | Description                                                                                                                                                                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Home Cook**    | A casual user who browses recipes and wants to adjust servings for their household (e.g., scaling a 4-serving recipe down to 2, or up to 8). Expects simple, practical measurements they can follow without a calculator.    |
| **Meal Planner** | A user who plans meals for larger groups (parties, meal prep) and needs to scale recipes significantly (e.g., from 4 to 20 servings). Needs reliable scaling that accounts for non-linear ingredients like herbs and spices. |
| **API Consumer** | A developer integrating with the Recipes Service who calls the `scaleRecipe` bound action via OData and expects well-structured, predictable JSON responses with scaled quantities.                                          |

## 4. User Stories

### US-1: Basic Linear Scaling

As a **Home Cook**, I want to scale a recipe to a different number of servings so that all linearly-scaling ingredients (flour, sugar, liquids) are adjusted proportionally.

### US-2: Whole-Number Ingredient Scaling

As a **Home Cook**, I want whole-number ingredients (e.g., eggs, bananas) to be rounded to the nearest whole number (minimum 1) so that I get practical, usable quantities.

### US-3: Non-Linear Ingredient Scaling

As a **Meal Planner**, I want herbs and spices marked as `nonLinear` to scale at a reduced rate (e.g., using a square-root curve) so that flavors remain balanced when scaling to large batches.

### US-4: Fixed Ingredient Handling

As a **Home Cook**, I want ingredients marked as `fixed` (e.g., vanilla extract, bay leaf) to remain unchanged regardless of the target servings, because their quantity doesn't depend on portion size.

### US-5: Smart Rounding

As a **Home Cook**, I want scaled quantities to be rounded to sensible, kitchen-friendly precision so that I don't see awkward numbers like "0.237 tsp" or "0.666 cups".

### US-6: Automatic Unit Down-Conversion

As a **Home Cook**, I want very small quantities to be automatically converted to smaller units (e.g., 0.1 cups → 1.6 tbsp) so that I can measure them more easily.

### US-7: Automatic Unit Up-Conversion

As a **Meal Planner**, I want large quantities to be automatically converted to larger units (e.g., 2000 ml → 2 l) so that measurements stay practical for big batches.

### US-8: Same-Serving No-Op

As an **API Consumer**, I want scaling to the same number of servings to return the recipe unchanged, avoiding unnecessary rounding artifacts.

### US-9: Input Validation

As an **API Consumer**, I want clear, descriptive errors when I provide invalid input (null recipe, zero/negative servings, missing ingredient data) so that I can diagnose issues quickly.

### US-10: Chained Unit Conversions

As a **Meal Planner**, I want the system to chain unit conversions when needed (e.g., cups → ml → liters) so that extremely large or small quantities end up in the most appropriate unit.

## 5. Requirements

### Functional Requirements

#### Input Validation

- The function **must** reject a `null` or `undefined` recipe with a meaningful error.
- The function **must** reject `targetServings` that is zero, negative, or non-numeric with a meaningful error.
- The function **must** handle recipes with an empty or missing `ingredients` array gracefully (return the recipe with updated servings and empty ingredients).
- The function **must** handle ingredients with missing or invalid `quantity`, `unit`, or `scalingType` gracefully (e.g., skip scaling for that ingredient, or apply a sensible default).

#### Scale Factor Calculation

- The scale factor **must** be calculated as `targetServings / recipe.servings`.
- When `targetServings` equals `recipe.servings`, the function **must** return the recipe unchanged (no rounding artifacts introduced).

#### Quantity Scaling by Scaling Type

- **`linear`**: Scale the ingredient quantity by `quantity × scaleFactor`. This is the default behavior.
- **`whole`**: Scale the ingredient quantity by `round(quantity × scaleFactor)` with a minimum value of `1`.
- **`nonLinear`**: Scale the ingredient quantity using a diminishing curve, such as `quantity × √(scaleFactor)` (square root), to prevent over-seasoning at large scale.
- **`fixed`**: The ingredient quantity **must** remain unchanged regardless of the scale factor.

#### Smart Rounding

- Scaled quantities **must** be rounded to user-friendly precision based on unit type:
    - **Teaspoons (`tsp`)**: round to nearest `0.25`.
    - **Tablespoons (`tbsp`)**: round to nearest `0.5`.
    - **Cups (`cup`)**: round to nearest `0.125` (⅛ cup).
    - **Metric weights (`g`, `kg`)**: round to nearest whole number for grams; round to 1 decimal place for kilograms.
    - **Metric volumes (`ml`, `l`)**: round to nearest whole number for milliliters; round to 1 decimal place for liters.
    - **Pieces/whole items (`piece`, `clove`, `head`, `leaf`)**: round to nearest whole number.
- Scaled quantities **must not** exceed 2 decimal places in any case (when not converted to a user-friendly fraction).
- Quantities resulting in awkward near-zero decimals (e.g., `0.88 tbsp`) **should** be rounded up or down to the nearest sensible step for that unit (e.g., `1 tbsp`).

#### Unit Conversion

- When a scaled quantity falls **below** a conversion's `threshold` and the conversion direction is `down`, the quantity **must** be converted to the smaller unit (e.g., `0.1 cup` → `1.6 tbsp`).
- When a scaled quantity exceeds a conversion's `threshold` and the conversion direction is `up`, the quantity **must** be converted to the larger unit (e.g., `2000 ml` → `2 l`).
- Chained conversions **must** be supported (e.g., `cup → ml → l`) if the first conversion result also crosses a threshold.
- After unit conversion, the resulting quantity **must** go through the same smart rounding logic.
- The conversion lookup **must** use the `Conversion` entity data provided as a parameter to the function (no hardcoded conversion factors).

#### Output

- The function **must** return a `Recipe` object with:
    - The `servings` field updated to `targetServings`.
    - Each ingredient's `quantity` and `unit` updated according to the rules above.
- The original recipe object **must not** be mutated; the function should return a new/cloned object.

### Non-Functional Requirements

- **Performance**: The function must execute in under 50ms for a recipe with up to 50 ingredients and 20 conversion rules. No database calls should be made inside the function — all data is passed in as parameters.
- **Determinism**: Given the same inputs, the function must always produce the same output.
- **Testability**: The function must be a pure function (aside from logging). All dependencies (recipe data, conversions) are injected as parameters.
- **Type Safety**: The function must use TypeScript types from the CDS model (`Recipe`, `Conversion` from `#cds-models/RecipesService`).
- **Logging**: The function should log the scaling operation (recipe name, original servings, target servings) at `info` level using the existing `cds.log` logger.
- **Precision**: Internal calculations should use full floating-point precision; rounding should only be applied at the final output stage.

## 6. Acceptance Criteria

### AC-1: Basic Linear Scaling

- **Given** a recipe "Classic Pancakes" with 4 servings and ingredient "All-Purpose Flour" at 2 cups (linear)
- **When** scaling to 8 servings
- **Then** the flour quantity is 4 cups

### AC-2: Scaling Down Linearly

- **Given** a recipe "Classic Pancakes" with 4 servings and ingredient "All-Purpose Flour" at 2 cups (linear)
- **When** scaling to 2 servings
- **Then** the flour quantity is 1 cup

### AC-3: Whole-Number Rounding

- **Given** a recipe "Classic Pancakes" with 4 servings and ingredient "Eggs" at 2 pieces (whole)
- **When** scaling to 6 servings
- **Then** the egg quantity is 3 pieces (not 3.0 or 2.999)

### AC-4: Whole-Number Minimum of 1

- **Given** a recipe with 8 servings and ingredient "Eggs" at 2 pieces (whole)
- **When** scaling to 1 serving
- **Then** the egg quantity is 1 piece (not 0.25 rounded to 0)

### AC-5: Non-Linear Scaling

- **Given** a recipe "Tomato Basil Soup" with 6 servings and ingredient "Fresh Basil" at 12 leaves (nonLinear)
- **When** scaling to 24 servings (4× scale factor)
- **Then** the basil quantity is approximately 24 leaves (12 × √4 = 24), not 48

### AC-6: Fixed Ingredients Unchanged

- **Given** a recipe "Banana Bread" with 8 servings and ingredient "Vanilla Extract" at 1 tsp (fixed)
- **When** scaling to 16 servings
- **Then** the vanilla extract quantity remains 1 tsp

### AC-7: Smart Rounding — Teaspoons

- **Given** a scaled ingredient resulting in 0.7 tsp
- **Then** the output is 0.75 tsp (rounded to nearest 0.25)

### AC-8: Smart Rounding — Tablespoons

- **Given** a scaled ingredient resulting in 0.88 tbsp
- **Then** the output is 1 tbsp (rounded to nearest 0.5)

### AC-9: Smart Rounding — Cups

- **Given** a scaled ingredient resulting in 0.27 cups
- **Then** the output is 0.25 cups (rounded to nearest 0.125)

### AC-10: Smart Rounding — Metric

- **Given** a scaled ingredient resulting in 0.38 kg
- **When** down-conversion is available (kg → g, threshold 0, direction down — note: thresholds may vary)
- **Then** the output is 380 g

### AC-11: Unit Down-Conversion

- **Given** a scaled ingredient at 0.1 cups and a conversion rule `cup → tbsp` with factor 16 and threshold 0.25 (direction: down)
- **When** 0.1 < 0.25 threshold
- **Then** the quantity converts to 1.5 tbsp (0.1 × 16 = 1.6, rounded to 1.5 per tbsp rounding rules)

### AC-12: Unit Up-Conversion

- **Given** a scaled ingredient at 1500 ml and a conversion rule `ml → l` with factor 0.001 and threshold 1000 (direction: up)
- **When** 1500 > 1000 threshold
- **Then** the quantity converts to 1.5 l

### AC-13: Chained Conversion

- **Given** a scaled ingredient at 5 cups and conversion rules `cup → ml` (factor 236.588, threshold 500, up) and `ml → l` (factor 0.001, threshold 1000, up)
- **When** 5 × 236.588 = 1182.94 ml, and 1182.94 > 1000 ml threshold
- **Then** the quantity converts to 1.2 l (1182.94 × 0.001 = 1.18294, rounded to 1.2)

### AC-14: Same-Servings No-Op

- **Given** a recipe with 4 servings
- **When** scaling to 4 servings
- **Then** all quantities and units are returned exactly as original (no rounding artifacts)

### AC-15: Null Recipe Rejection

- **Given** a null recipe parameter
- **When** the function is called
- **Then** an error is thrown with a descriptive message

### AC-16: Invalid Servings Rejection

- **Given** a valid recipe and targetServings of 0 (or -1)
- **When** the function is called
- **Then** an error is thrown with a descriptive message

### AC-17: Empty Ingredients

- **Given** a recipe with no ingredients
- **When** scaling to any valid servings
- **Then** the function returns the recipe with updated servings and an empty ingredients array (no error)

### AC-18: Immutability

- **Given** a recipe object passed to the function
- **When** the function returns
- **Then** the original recipe object is not mutated

## 7. Out of Scope

- **UI rendering**: This PRD covers only the backend `scaleRecipe` function and OData action. How the scaled recipe is displayed in the SAPUI5 frontend is out of scope.
- **Fraction display formatting**: Converting decimal quantities to display strings like "¼ cup" or "½ tsp" is a presentation concern handled by the UI layer, not this function.
- **User-configurable rounding preferences**: The smart rounding rules are fixed in the implementation. Allowing users to customize rounding precision per unit is out of scope.
- **Persistent storage of scaled recipes**: Scaled recipes are computed on-the-fly and returned to the caller. Saving a scaled variant as a new recipe is not included.
- **Ingredient substitution**: Suggesting alternative ingredients (e.g., "use 2 medium eggs instead of 3 small") is not part of this feature.
- **Multi-recipe batch scaling**: The function scales one recipe at a time. Scaling an entire meal plan in a single call is out of scope.
- **Custom conversion rules per user**: The conversion table is a shared, read-only reference. Per-user or per-region unit systems are not supported.
- **Nutritional recalculation**: Recalculating calories, macros, or other nutritional data after scaling is not included.
