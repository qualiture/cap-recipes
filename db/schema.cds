using { managed } from '@sap/cds/common';

namespace nl.qualiture.recipes;

/**
 * Recipe entity - the main entity representing a dish
 */
entity Recipe {
    key ID          : Integer;
        name        : String(100);
        description : String(500);
        servings    : Integer;
        ingredients : Composition of many Ingredient
                          on ingredients.recipe = $self;
}

/**
 * Ingredient entity - items needed for a recipe
 * scalingType determines how the ingredient scales:
 *   - linear:     scales proportionally (flour, sugar)
 *   - whole:      rounds to whole numbers (eggs, bananas)
 *   - nonlinear:  scales at reduced rate (herbs, yeast)
 *   - fixed:      stays constant (bay leaf, vanilla extract)
 */
entity Ingredient {
    key ID          : Integer;
        recipe      : Association to Recipe;
        name        : String(100) @mandatory;
        quantity    : Decimal(10, 3) @mandatory;
        unit        : String(20) @mandatory;
        category    : String(50);
        scalingType : String(20) enum {
            linear;     
            whole;      
            nonlinear;  
            fixed;      
        } default 'linear';
}

/**
 * Conversion entity - unit conversion reference table
 * threshold: when to convert to a different unit
 *   - for "down" conversions (cup->tbsp): convert when below threshold
 *   - for "up" conversions (ml->l): convert when above threshold
 */
entity Conversion {
    key ID        : Integer;
        fromUnit  : String(20) @mandatory;
        toUnit    : String(20) @mandatory;
        factor    : Decimal(10, 6) @mandatory;
        threshold : Decimal(10, 3); 
        direction : String(10) enum {
            up;
            down;
        } default 'down';
}

entity SomeEntity : managed {
    key ID    : UUID;
        name  : String( 100 );
        value : Integer;
}
