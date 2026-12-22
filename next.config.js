const path = require('path');
const resolveBiledoEnabled = require('./config/biledoFeature');
const withPlugins = require('next-compose-plugins');
const bundleAnalyzer = require('@zeit/next-bundle-analyzer');

const configPath = process.env.CONFIG_PATH || './config/develop.config.js';
// eslint-disable-next-line import/no-dynamic-require
const config = require(configPath);
const materialUiEntry = require.resolve('@material-ui/core');

const bundleAnalyzerConfig = {
  analyzeServer: ['server', 'both'].includes(process.env.BUNDLE_ANALYZE),
  analyzeBrowser: ['browser', 'both'].includes(process.env.BUNDLE_ANALYZE),
  bundleAnalyzerConfig: {
    server: {
      analyzerMode: 'static',
      reportFilename: '../../bundles/server.html',
    },
    browser: {
      analyzerMode: 'static',
      reportFilename: '../bundles/client.html',
    },
  },
};

const nextConfig = {
  serverRuntimeConfig: config.server,
  publicRuntimeConfig: {
    ...config.public,
    biledoEnabled: resolveBiledoEnabled(process.env.HELPDESK_BILEDO_ENABLED, config.public.biledoEnabled),
  },
  poweredByHeader: false,
  webpack(webpackConfig) {
    // Components and the renderer must share the same React dispatcher, including nested dependencies.
    webpackConfig.resolve.alias['react$'] = require.resolve('react');
    webpackConfig.resolve.alias['react-dom$'] = require.resolve('react-dom');
    // Resolve the package entry and component subpaths to the same Material UI installation.
    webpackConfig.resolve.alias['@material-ui/core$'] = materialUiEntry;
    webpackConfig.resolve.alias['@material-ui/core'] = path.dirname(materialUiEntry);
    return webpackConfig;
  },
};

module.exports = withPlugins([
  [bundleAnalyzer, bundleAnalyzerConfig],
  nextConfig,
]);
