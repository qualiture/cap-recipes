import cds from '@sap/cds';
import sayHello from '../../srv/utils/sayhello';

describe('Say Hello Tests', () => {
    describe('sayHello - Input Validation', () => {
        test('should return Guest in the response when name is null', () => {
            const req = { data: { name: null } } as unknown as cds.Request;
            const response = sayHello(req);
            expect(response).toContain('Guest');
        });

        test('should return Robin in the response when name is Robin', () => {
            const req = { data: { name: 'Robin' } } as unknown as cds.Request;
            const response = sayHello(req);
            expect(response).toContain('Robin');
        });

        // Placeholder for future tests
    });

    describe('sayHello - Some more tests', () => {
        // Placeholder for future tests
    });

});
