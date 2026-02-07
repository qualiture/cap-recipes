import type { SuiteConfiguration } from 'sap/ui/test/starter/config';
export default {
    name: 'QUnit test suite for the UI5 Application: nl.qualiture.recipes.ui5',
    defaults: {
        page: 'ui5://test-resources/nl/qualiture/recipes/ui5/Test.qunit.html?testsuite={suite}&test={name}',
        qunit: {
            version: 2,
        },
        sinon: {
            version: 4,
        },
        ui5: {
            language: 'EN',
            theme: 'sap_horizon',
        },
        coverage: {
            only: ['nl/qualiture/recipes/ui5/'],
            never: ['test-resources/nl/qualiture/recipes/ui5/'],
        },
        loader: {
            paths: {
                'nl/qualiture/recipes/ui5': '../',
            },
        },
    },
    tests: {
        'unit/unitTests': {
            title: 'Unit tests for nl.qualiture.recipes.ui5',
        },
        'integration/opaTests': {
            title: 'Integration tests for nl.qualiture.recipes.ui5',
        },
    },
} satisfies SuiteConfiguration;
