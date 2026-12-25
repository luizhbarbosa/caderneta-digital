module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  passWithNoTests: true,
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: { module: 'commonjs', moduleResolution: 'node10', isolatedModules: true } }],
  },
};
