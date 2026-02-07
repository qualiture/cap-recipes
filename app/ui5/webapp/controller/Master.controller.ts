import Context from 'sap/ui/model/Context';
import { ListBase$SelectionChangeEvent } from 'sap/m/ListBase';

import BaseController from './BaseController';

/**
 * @namespace nl.qualiture.recipes.ui5.controller
 */
export default class Master extends BaseController {
    public onRecipeSelect(event: ListBase$SelectionChangeEvent): void {
        const item = event.getParameter('listItem');
        const ctx = item.getBindingContext() as Context;
        const recipeId = ctx.getProperty('ID') as string;

        this.getOwnerComponent().getRouter().navTo('detail', {
            recipeId: recipeId,
        });
    }
}
