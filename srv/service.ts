import cds from '@sap/cds';
import { simpleFormat } from './logger/formatter.js';
import sayHello from './utils/sayhello.js';

const logger = cds.log('cds-service').setFormat(simpleFormat);

export class Service extends cds.ApplicationService {
    async init() {
        this.on('sayHello', sayHello);

        await super.init();

        logger.info('Service initialized', { service: this.name });
    }
}
