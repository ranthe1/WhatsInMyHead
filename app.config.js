// Extends app.json. WEB_BASE_URL lets the web build live under a sub-path,
// e.g. "/WhatsInMyHead" on GitHub Pages. Leave it unset to serve from the root.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    baseUrl: process.env.WEB_BASE_URL || '',
  },
});
