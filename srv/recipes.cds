using { nl.qualiture.recipes as db } from '../db/schema';

/**
 * Recipe Service - exposes recipes and scaling functionality
 */
@title               : 'Recipes Service'
@path                : '/recipes'
@Core.LongDescription: 'A simple CAP recipes service.'
service RecipesService {

    @readonly
    entity Recipes     as
        projection on db.Recipe {
            *,
            ingredients : redirected to Ingredients
        }
        actions {
            action scaleRecipe(targetServings: Integer) returns Recipes;
        };

    @readonly
    entity Ingredients as projection on db.Ingredient;

    @readonly
    entity Conversions as projection on db.Conversion;
}
