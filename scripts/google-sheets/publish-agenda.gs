/**
 * Adds a "Website" menu to the Cambridge agenda sheet with "Publish agenda to pq.ethereum.org".
 * It triggers a Netlify rebuild, which reads the sheet and updates https://pq.ethereum.org/cambridge/
 * in about a minute.
 *
 * Setup (once):
 * 1. In the sheet: Extensions > Apps Script. Replace the editor contents with this file and save.
 * 2. Project Settings (cog icon) > Script properties > Add script property:
 *      NETLIFY_BUILD_HOOK = the build hook URL (Netlify > Site configuration > Build & deploy > Build hooks)
 * 3. Reload the sheet. The first time someone uses the menu, Google asks them to authorise the script.
 */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Website')
    .addItem('Publish agenda to pq.ethereum.org', 'publishAgenda')
    .addToUi();
}

function publishAgenda() {
  var ui = SpreadsheetApp.getUi();
  var hook = PropertiesService.getScriptProperties().getProperty('NETLIFY_BUILD_HOOK');
  if (!hook) {
    ui.alert('Publishing is not set up yet: add the NETLIFY_BUILD_HOOK script property (Extensions > Apps Script > Project Settings).');
    return;
  }
  var response = UrlFetchApp.fetch(hook + '?trigger_title=' + encodeURIComponent('Cambridge agenda published from Google Sheets'), {
    method: 'post',
    contentType: 'application/json',
    payload: '{}',
    muteHttpExceptions: true,
  });
  var code = response.getResponseCode();
  if (code >= 200 && code < 300) {
    SpreadsheetApp.getActive().toast('The website is rebuilding. Changes appear on pq.ethereum.org/cambridge in about a minute.', 'Agenda published', 10);
  } else {
    ui.alert('Publishing failed (HTTP ' + code + '). Please try again, or tell the web team.');
  }
}
