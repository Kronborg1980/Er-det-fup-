package dk.erdetfup.app;

import android.annotation.SuppressLint;
import android.content.Context;
import android.net.Uri;
import android.os.*;
import android.util.Log;
import android.webkit.*;
import java.util.*;
import org.json.*;

/** Kører den samme motor som appen, usynligt i baggrunden. Skal kaldes fra hovedtråden. */
final class Motor {
  interface Svar { void faa(JSONObject r); }
  private static Motor en;
  static Motor hent(Context c) { if (en == null) en = new Motor(c.getApplicationContext()); return en; }

  private final Context c; private final Handler h = new Handler(Looper.getMainLooper());
  private final Map<Integer, Svar> venter = new HashMap<>(); private final ArrayDeque<String> koe = new ArrayDeque<>();
  private WebView w; private boolean klar; private int nr; private final Runnable luk = this::luk;
  private Motor(Context c) { this.c = c; }

  void vurder(String slags, String tekst, String fra, Svar s) {
    final long t0 = SystemClock.elapsedRealtime(); int id = ++nr; venter.put(id, r -> { Log.i("Fup", slags + (r == null ? " uden svar efter " : " vurderet på ") + (SystemClock.elapsedRealtime() - t0) + " ms"); s.faa(r); }); h.removeCallbacks(luk);
    try { koe.add("vurder(" + id + "," + new JSONObject().put("slags", slags).put("tekst", tekst.length() > 20000 ? tekst.substring(0, 20000) : tekst).put("fra", fra == null ? "" : fra) + ")"); } catch (JSONException e) { svar(id, null); return; }
    if (w == null) aabn(); else if (klar) toem();
    h.postDelayed(() -> svar(id, null), slags.equals("link") ? 4000 : 10000); // går noget galt, må telefonen ikke låse
    h.postDelayed(luk, 120000); // frigiv hukommelsen, når der er ro
  }
  private void svar(int id, String j) { Svar s = venter.remove(id); if (s == null) return; JSONObject r = null; try { if (j != null && !j.isEmpty()) r = new JSONObject(j); } catch (JSONException ignored) { } s.faa(r); }
  private void toem() { while (!koe.isEmpty()) w.evaluateJavascript(koe.poll(), null); }
  private void luk() { if (w != null && venter.isEmpty()) { w.destroy(); w = null; klar = false; } }

  @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
  private void aabn() {
    klar = false; w = new WebView(c); Web.saet(w);
    w.addJavascriptInterface(new Object() { @JavascriptInterface public void svar(int id, String j) { h.post(() -> Motor.this.svar(id, j)); } }, "Bro");
    w.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return Web.svar(c, r.getUrl()); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
      @Override public void onPageFinished(WebView v, String u) { klar = true; toem(); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { Log.w("Fup", "motoren genstarter"); v.destroy(); w = null; klar = false; return true; }
    });
    w.loadUrl(Web.ROD + "vagt.html");
  }
}
