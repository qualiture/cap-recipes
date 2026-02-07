import cds from '@sap/cds';
import { Service } from '../srv/service';
import sayHello from '../srv/utils/sayhello.js';

jest.mock('../srv/utils/sayhello.js');
jest.mock('../srv/logger/formatter.js', () => ({
    simpleFormat: jest.fn((id: string, level: number, ...args: any[]) => [id, level, ...args])
}));

describe('Service', () => {
    let service: Service;
    let mockLogger: any;

    beforeEach(() => {
        mockLogger = {
            info: jest.fn(),
            setFormat: jest.fn().mockReturnThis()
        };
        jest.spyOn(cds, 'log').mockReturnValue(mockLogger);
        
        service = new Service('Service');
        service.on = jest.fn();
        jest.spyOn(cds.ApplicationService.prototype, 'init').mockResolvedValue();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    test('should initialize service and register sayHello handler', async () => {
        await service.init();

        expect(service.on).toHaveBeenCalledWith('sayHello', sayHello);
        expect(cds.ApplicationService.prototype.init).toHaveBeenCalled();
    });

    // test('should log service initialization', async () => {
    //     await service.init();

    //     expect(mockLogger.info).toHaveBeenCalledWith('Service initialized', { 
    //         service: service.name 
    //     });
    // });
});