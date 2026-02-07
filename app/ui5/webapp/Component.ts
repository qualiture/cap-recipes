import UIComponent from 'sap/ui/core/UIComponent';
import { createDeviceModel } from './model/models';
import Device from 'sap/ui/Device';

/**
 * @namespace nl.qualiture.recipes.ui5
 */
export default class Component extends UIComponent {
    public static metadata = {
        manifest: 'json',
        interfaces: ['sap.ui.core.IAsyncContentCreation'],
    };

    public init(): void {
        // call the base component's init function
        super.init();

        // set the device model
        this.setModel(createDeviceModel(), 'device');

        // enable routing
        this.getRouter().initialize();
    }
}
