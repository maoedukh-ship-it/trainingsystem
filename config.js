// Single clear configuration constant for your Google Apps Script /exec URL.
// For Vercel Environment Variable injection, set APPS_SCRIPT_EXEC_URL in Vercel Project Settings
// and use a build command such as:
// node -e "require('fs').writeFileSync('config.js', 'window.ETMS_CONFIG = { APPS_SCRIPT_EXEC_URL: ' + JSON.stringify(process.env.APPS_SCRIPT_EXEC_URL || '') + ' };')"
window.ETMS_CONFIG = window.ETMS_CONFIG || {
  APPS_SCRIPT_EXEC_URL: 'https://script.google.com/macros/s/AKfycbyKEIDEcqcnm-9Ub7monykBUtVlBk0nmVDDDAsYUYuN6FmKvq4B3J2DJazP0tMURC0W/exec'
};
