import cds from '@sap/cds';
import { simpleFormat } from './logger/formatter.js';
import { Conversions, Recipes } from '#cds-models/RecipesService';
import { scaleRecipe } from './utils/scaleRecipe';

const logger = cds.log('cds-recipes').setFormat(simpleFormat);

export class RecipesService extends cds.ApplicationService {
    async init() {
        this.after('READ', Recipes, (recipe) => {
            logger.info(`READ on Recipes`, recipe);
        });

        this.on('scaleRecipe', async (req) => {
            const { targetServings } = req.data;
            const recipeId = req.params[0].ID;

            // Fetch the recipe to be scaled
            const recipe = await this.getRecipeById(recipeId);
            
            // Handle case where recipe is not found
            if (!recipe) {
                req.reject(404, `Recipe with ID ${recipeId} not found`);
            } else {
                // Fetch all conversions
                const conversions = await SELECT.from(Conversions);

                // Scale the recipe
                const scaledRecipe = scaleRecipe(
                    recipe,
                    targetServings,
                    conversions
                );

                return scaledRecipe;
            }
        });

        await super.init();
        logger.info('RecipesService initialized');
    }

    async getRecipeById(recipeId: number) {
        return await SELECT.one
            .from(Recipes)
            .columns((c) => {
                (c.ID,
                    c.name,
                    c.description,
                    c.servings,
                    c.ingredients((i) => {
                        (i.ID,
                            i.name,
                            i.quantity,
                            i.unit,
                            i.category,
                            i.scalingType);
                    }));
            })
            .where({ ID: recipeId });
    }
}
