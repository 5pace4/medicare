const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// Allow `import sql from './x.sql'` for Drizzle migrations.
config.resolver.sourceExts.push('sql');

module.exports = config;
