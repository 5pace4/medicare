module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Drizzle migrations import .sql files as raw strings.
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
