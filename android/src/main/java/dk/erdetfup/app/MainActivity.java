package dk.erdetfup.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.role.RoleManager;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.*;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import java.util.*;
import org.json.*;

public class MainActivity extends Activity {
  private WebView w; private boolean klar; private String venter; private ValueCallback<Uri[]> valg; private Uri foto; private TextToSpeech tale;

  @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); Besked.kanaler(this); Udgave.start(this); FrameLayout f = new FrameLayout(this); f.setBackgroundColor(Color.parseColor("#030d14")); w = new WebView(this); w.setBackgroundColor(Color.parseColor("#030d14")); f.addView(w); setContentView(f);
    f.setOnApplyWindowInsetsListener((v, i) -> { if (Build.VERSION.SDK_INT >= 30) { android.graphics.Insets x = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime()); v.setPadding(x.left, x.top, x.right, x.bottom); return WindowInsets.CONSUMED; } v.setPadding(0, i.getSystemWindowInsetTop(), 0, i.getSystemWindowInsetBottom()); return i.consumeSystemWindowInsets(); });
    Web.saet(w); w.addJavascriptInterface(new Bro(), "FupAndroid");
    w.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return Web.svar(MainActivity.this, r.getUrl()); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { Uri u = r.getUrl(); if (Web.vores(u)) return false; ud(u); return true; }
      @Override public void onPageFinished(WebView v, String u) { klar = true; send(); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    w.setWebChromeClient(new WebChromeClient() { @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> c, FileChooserParams p) { return vaelg(c, p); } });
    w.loadUrl(Web.ROD + "index.html"); modtag(getIntent());
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); modtag(i); }
  @Override protected void onResume() { super.onResume(); w.onResume(); Fjern.tjek(this); if (klar) w.evaluateJavascript("window.fupStatus&&fupStatus()", null); }
  @Override protected void onPause() { super.onPause(); w.onPause(); } // stop animationer, så vagten har fuld kraft
  @Override protected void onDestroy() { if (tale != null) tale.shutdown(); w.destroy(); super.onDestroy(); }
  @Override public void onBackPressed() { if (w.canGoBack()) w.goBack(); else super.onBackPressed(); }

  /** Noget kommer udefra: en advarsel, der er trykket på, et link fra vagten eller noget, der er delt. */
  private void modtag(Intent i) {
    if (i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return; JSONObject o = new JSONObject();
    try {
      if (Intent.ACTION_SEND.equals(i.getAction())) { Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM); String t = i.getStringExtra(Intent.EXTRA_TEXT); if (u != null && "content".equals(u.getScheme()) && (i.getType() + "").startsWith("image/")) { Web.delt = u; o.put("slags", "billede"); } else if (t != null) o.put("slags", "besked").put("tekst", t); }
      else if (Intent.ACTION_PROCESS_TEXT.equals(i.getAction())) o.put("slags", "besked").put("tekst", String.valueOf(i.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)));
      else { for (String k : new String[]{"slags", "tekst", "fra", "side"}) if (i.getStringExtra(k) != null) o.put(k, i.getStringExtra(k)); }
    } catch (JSONException | RuntimeException e) { return; }
    if (o.length() > 0) { venter = o.toString(); send(); }
  }
  private void send() { if (klar && venter != null) { String v = venter.replace("\u2028", " ").replace("\u2029", " "); venter = null; w.evaluateJavascript("fupModtag(" + v + ")", null); } }

  private void ud(Uri u) {
    String s = u.getScheme() + ""; try { if (s.startsWith("http")) LinkVagt.videre(this, null, u); else if (s.equals("tel")) startActivity(new Intent(Intent.ACTION_DIAL, u)); else if (s.equals("sms")) startActivity(new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + u.getSchemeSpecificPart().split("\\?")[0])).putExtra("sms_body", Uri.parse("x://x?" + u.getEncodedSchemeSpecificPart().replaceFirst("^[^?]*\\??", "")).getQueryParameter("body"))); } catch (ActivityNotFoundException ignored) { }
  }
  private boolean vaelg(ValueCallback<Uri[]> c, WebChromeClient.FileChooserParams p) {
    if (valg != null) valg.onReceiveValue(null); valg = c; foto = null; Intent i;
    if (p.isCaptureEnabled()) { ContentValues v = new ContentValues(); v.put(MediaStore.Images.Media.DISPLAY_NAME, "er-det-fup.jpg"); v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg"); foto = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v); i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, foto).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION); }
    else { i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(p.getAcceptTypes().length > 0 && p.getAcceptTypes()[0].startsWith("image") ? "image/*" : "*/*"); }
    try { startActivityForResult(i, 7); return true; } catch (ActivityNotFoundException e) { valg = null; c.onReceiveValue(null); return true; }
  }
  @Override protected void onActivityResult(int k, int r, Intent d) {
    if (k == 9) { List<String> l = r == RESULT_OK && d != null ? d.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) : null; w.evaluateJavascript("fupHoert(" + JSONObject.quote(l == null || l.isEmpty() ? "" : l.get(0)) + ")", null); return; }
    if (k != 7) { if (klar) w.evaluateJavascript("window.fupStatus&&fupStatus()", null); return; } if (valg == null) return;
    Uri u = r == RESULT_OK ? (foto != null ? foto : d == null ? null : d.getData()) : null; valg.onReceiveValue(u == null ? null : new Uri[]{u}); valg = null; final Uri f = foto; foto = null;
    if (f != null) new Handler(Looper.getMainLooper()).postDelayed(() -> { try { getContentResolver().delete(f, null, null); } catch (RuntimeException ignored) { } }, u == null ? 0 : 60000); // billedet slettes igen
  }
  @Override public void onRequestPermissionsResult(int k, String[] p, int[] g) { if (klar) w.evaluateJavascript("window.fupStatus&&fupStatus()", null); }

  /** Fingeraftryk af den nøgle, appen er underskrevet med. Er den nye udgave underskrevet anderledes, kan Android ikke opdatere. */
  private String signatur() {
    try { byte[] b = java.security.MessageDigest.getInstance("SHA-256").digest(getPackageManager().getPackageInfo(getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES).signingInfo.getApkContentsSigners()[0].toByteArray()); StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x)); return s.toString(); } catch (Exception e) { return ""; }
  }
  boolean rolle(String r) { RoleManager m = getSystemService(RoleManager.class); return m.isRoleAvailable(r) && m.isRoleHeld(r); }
  private final class Bro {
    @JavascriptInterface public String status() {
      try { String l = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners"); return new JSONObject().put("udgave", BuildConfig.FLAVOR).put("kode", BuildConfig.VERSION_CODE).put("signatur", signatur()).put("notis", Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED).put("besked", l != null && l.contains(getPackageName() + "/")).put("link", rolle(RoleManager.ROLE_BROWSER)).put("opkald", rolle(RoleManager.ROLE_CALL_SCREENING)).put("fjern", new JSONArray(Fjern.installeret(MainActivity.this))).put("log", new JSONArray(Besked.log(MainActivity.this))).toString(); } catch (JSONException e) { return "{}"; }
    }
    @JavascriptInterface public void aabn(String k) { runOnUiThread(() -> { try {
      RoleManager m = getSystemService(RoleManager.class);
      switch (k) {
        case "notis": if (Build.VERSION.SDK_INT >= 33 && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS) && getPreferences(0).getBoolean("spurgt", false)) startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); else if (Build.VERSION.SDK_INT >= 33) { getPreferences(0).edit().putBoolean("spurgt", true).apply(); requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1); } break;
        case "besked": Intent i = Build.VERSION.SDK_INT >= 30 ? new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, new ComponentName(getPackageName(), "dk.erdetfup.app.NotisVagt").flattenToString()) : new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS); try { startActivity(i); } catch (ActivityNotFoundException e) { startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)); } break;
        case "link": if (rolle(RoleManager.ROLE_BROWSER)) startActivity(new Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS)); else startActivityForResult(m.createRequestRoleIntent(RoleManager.ROLE_BROWSER), 2); break;
        case "opkald": if (rolle(RoleManager.ROLE_CALL_SCREENING)) startActivity(new Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS)); else startActivityForResult(m.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING), 3); break;
        case "app": startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); break;
      } } catch (RuntimeException ignored) { } }); }
    @JavascriptInterface public void laes(String t) { runOnUiThread(() -> { if (tale != null) { tale.speak(t, TextToSpeech.QUEUE_FLUSH, null, "x"); return; } tale = new TextToSpeech(MainActivity.this, s -> { if (s == TextToSpeech.SUCCESS) { tale.setLanguage(new Locale("da", "DK")); tale.setSpeechRate(.9f); tale.speak(t, TextToSpeech.QUEUE_FLUSH, null, "x"); } }); }); }
    @JavascriptInterface public void lyt() { runOnUiThread(() -> { if (tale != null) tale.stop(); try { startActivityForResult(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, "da-DK").putExtra(RecognizerIntent.EXTRA_PROMPT, "Fortæl mig, hvad der er sket"), 9); } catch (ActivityNotFoundException e) { w.evaluateJavascript("fupHoert('')", null); } }); }
    @JavascriptInterface public void link(String u) { runOnUiThread(() -> { Uri x = Uri.parse(u); if ((x.getScheme() + "").startsWith("http")) LinkVagt.videre(MainActivity.this, null, x); }); }
  }
}
