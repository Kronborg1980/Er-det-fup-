package dk.erdetfup.app;

import android.content.*;
import android.net.Uri;
import android.webkit.*;
import java.io.*;
import java.util.*;

/** Viser appens egne filer. Intet hentes fra nettet. */
final class Web {
  static final String VAERT = "appassets.androidplatform.net", ROD = "https://" + VAERT + "/";
  static volatile Uri delt; // et billede, der er delt fra en anden app

  static boolean vores(Uri u) { return u != null && "https".equals(u.getScheme()) && VAERT.equals(u.getHost()); }

  static WebResourceResponse svar(Context c, Uri u) {
    if (!vores(u)) return null;
    String p = u.getPath() == null ? "" : u.getPath().substring(1);
    try {
      if (p.equals("_delt") && delt != null) return ok(c.getContentResolver().getType(delt), c.getContentResolver().openInputStream(delt));
      if (p.isEmpty()) p = "index.html";
      if (p.contains("..")) throw new IOException();
      if (p.endsWith("dan.traineddata.gz")) p = "ocr/dan.bin";
      return ok(type(p), c.getAssets().open("www/" + p));
    } catch (IOException | SecurityException e) {
      return new WebResourceResponse("text/plain", "utf-8", 404, "Findes ikke", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }
  }
  private static WebResourceResponse ok(String t, InputStream s) { Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-store"); return new WebResourceResponse(t, t != null && t.startsWith("text") ? "utf-8" : null, 200, "OK", h, s); }
  private static String type(String p) {
    if (p.endsWith(".html")) return "text/html"; if (p.endsWith(".js")) return "text/javascript"; if (p.endsWith(".json")) return "application/json";
    if (p.endsWith(".svg")) return "image/svg+xml"; if (p.endsWith(".png")) return "image/png"; if (p.endsWith(".woff2")) return "font/woff2"; return "application/octet-stream";
  }
  static void saet(WebView w) { WebSettings s = w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setGeolocationEnabled(false); s.setMediaPlaybackRequiresUserGesture(true); }
}
