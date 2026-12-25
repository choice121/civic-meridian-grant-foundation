/**
 * Civic Meridian Grant Foundation — Google Apps Script Email Dispatcher
 * Deploy as a Web App (Execute as: Me, Who has access: Anyone)
 * Set Script Property: DISPATCH_SECRET to match GOOGLE_APPS_SCRIPT_SECRET in server env.
 */

function doPost(e) {
  try {
    var props = PropertiesService.getScriptProperties();
    var expectedSecret = props.getProperty('DISPATCH_SECRET') || '';
    var body = JSON.parse(e.postData.contents || '{}');

    if (expectedSecret && body.secret !== expectedSecret) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Unauthorized dispatch request' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    if (!body.to || !body.subject || !body.htmlBody) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Missing required email fields (to, subject, htmlBody)' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    MailApp.sendEmail({
      to: body.to,
      subject: body.subject,
      htmlBody: body.htmlBody,
      name: body.fromName || 'Civic Meridian Grant Foundation',
      replyTo: body.replyTo || 'grants@civicmeridian.org',
    });

    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        sentAt: new Date().toISOString(),
        templateKey: body.templateKey || 'generic',
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
