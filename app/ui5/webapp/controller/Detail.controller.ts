import Router from 'sap/ui/core/routing/Router';
import Route, { Route$PatternMatchedEvent } from 'sap/ui/core/routing/Route';
import JSONModel from 'sap/ui/model/json/JSONModel';
import ODataContextBinding, { ODataContextBinding$DataReceivedEvent } from 'sap/ui/model/odata/v4/ODataContextBinding';

import BaseController from './BaseController';
import { Recipe } from '../types/Recipe';
import { StepInput$ChangeEvent } from 'sap/m/StepInput';
import debounce from '../utils/debounce';
import formatter from '../model/formatter';

/**
 * @namespace nl.qualiture.recipes.ui5.controller
 */
export default class Detail extends BaseController {
    private viewModel!: JSONModel;
    private updateServingsDebounced!: (newServings: number) => void;

    public formatter = formatter;

    // MARK: Lifecycle methods

    public onInit(): void {
        const router = this.getOwnerComponent().getRouter() as Router;
        const route = router.getRoute('detail') as Route;

        route.attachPatternMatched(this.onRouteMatched, this);

        // Also bind on master route for initial display
        const masterRoute = router.getRoute('master') as Route;
        masterRoute.attachPatternMatched(this.onMasterMatched, this);

        this.setViewModel();

        this.updateServingsDebounced = debounce(this.updateServings.bind(this), 500);
    }

    // MARK: Event handlers

    public onChangeServings(event: StepInput$ChangeEvent): void {
        const newServings = this.viewModel.getProperty('/servings') as number;

        this.updateServingsDebounced(newServings);
    }

    // MARK: Private route handlers

    private onMasterMatched(): void {
        // Clear detail view when no recipe is selected
        this.getView()?.unbindElement('');
    }

    private onRouteMatched(event: Route$PatternMatchedEvent): void {
        const args = event.getParameter('arguments') as { recipeId: string };
        const recipeId = args.recipeId;
        const path = '/Recipes(' + recipeId + ')';

        this.viewModel = this.getModel<JSONModel>('View');

        this.getView()?.bindElement({
            path,
            parameters: {
                $expand: 'ingredients',
            },
            events: {
                dataReceived: (event: ODataContextBinding$DataReceivedEvent) => {
                    const data = this.getView().getElementBinding().getBoundContext()?.getObject() as Recipe;
                    console.info('Data received for detail view', data, event.getParameters());

                    this.viewModel.setProperty('/servings', data?.servings || 0);
                    this.viewModel.setProperty('/ingredients', data?.ingredients || []);
                },
            },
        });
    }

    // MARK: Private methods

    private updateServings(newServings: number): void {
        const ctx = this.getBoundContext();
        const actionCtx = ctx.getModel().bindContext('RecipesService.scaleRecipe(...)', ctx) as ODataContextBinding;

        actionCtx.setParameter('targetServings', newServings);
        actionCtx
            .invoke()
            .then(() => {
                console.info('Recipe scaled successfully');
                // Get the scaled recipe from the action result
                const scaledRecipe = actionCtx.getBoundContext()?.getObject() as Recipe;

                if (scaledRecipe?.ingredients) {
                    // Update the View model with scaled ingredients
                    this.viewModel.setProperty('/ingredients', scaledRecipe.ingredients);
                }
            })
            .catch((error) => {
                console.error('Error scaling recipe', error);
            });
    }

    private setViewModel() {
        const model = new JSONModel({
            servings: 0,
            ingredients: [],
        });

        this.getView().setModel(model, 'View');

        this.viewModel = model;
    }

    private getBoundContext() {
        return this.getView().getElementBinding()?.getBoundContext();
    }
}
