module.exports = {
  preset: 'jest-puppeteer',
  testMatch: ['**/__tests__/**/*.test.js'],
  testTimeout: 30000,
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  verbose: true,
  projects: [
    {
      displayName: 'responsive',
      testMatch: ['<rootDir>/__tests__/responsive/*.test.js'],
      setupFilesAfterEnv: ['<rootDir>/jest.setup.js']
    },
    {
      displayName: 'component',
      testMatch: ['<rootDir>/__tests__/component/*.test.js'],
      setupFilesAfterEnv: ['<rootDir>/jest.setup.js']
    }
  ]
};
