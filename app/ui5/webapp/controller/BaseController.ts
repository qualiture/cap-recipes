import Controller from 'sap/ui/core/mvc/Controller';
import UIComponent from 'sap/ui/core/UIComponent';
import AppComponent from '../Component';
import Model from 'sap/ui/model/Model';
import ResourceModel from 'sap/ui/model/resource/ResourceModel';
import ResourceBundle from 'sap/base/i18n/ResourceBundle';
import Router from 'sap/ui/core/routing/Router';
import UI5History from 'sap/ui/core/routing/History';

/**
 * @namespace nl.qualiture.recipes.ui5.controller
 */
export default abstract class BaseController extends Controller {
    public getOwnerComponent(): UIComponent {
        return super.getOwnerComponent() as UIComponent;
    }

    public getRouter(): Router {
        return UIComponent.getRouterFor(this);
    }

    public getModel<T>(name?: string): T {
        return this.getView().getModel(name) as T;
    }

    public setModel<T>(model: T, name?: string): this {
        this.getView().setModel(model as Model, name);
        return this;
    }
}
