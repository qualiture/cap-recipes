import type { Config } from 'jest';

const config: Config = {
    preset: 'ts-jest',
    globalSetup: './test/setup.ts',
    testEnvironment: 'node',
    testMatch: ['**/test/**/*.test.ts'],
    collectCoverageFrom: ['srv/**/*.ts'],
    moduleNameMapper: {
        '^(\\.{1,2}/.*)\\.js$': '$1',
        '^#cds-models/(.*)$': '<rootDir>/@cds-models/$1',
    },
};

export default config;
