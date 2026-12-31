package dk.erdetfup.app;

import android.app.Activity;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.Bundle;
import java.util.*;

/** Får alle links, når appen er valgt som "browser". Gode links sendes videre til den rigtige browser med det samme. */
public class LinkVagt extends Activity {
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); final Intent i = getIntent(); final Uri u = i.getData(); if (u == null) { finish(); return; }
    Fjern.tjek(this);
    getWindow().getDecorView().postDelayed(() -> { if (isFinishing()) return; android.widget.TextView t = new android.widget.TextView(this); t.setText("Tjekker linket …"); t.setTextColor(0xffffffff); t.setTextSize(24); t.setPadding(60, 50, 60, 50); android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable(); g.setColor(0xf20a2530); g.setCornerRadius(60); g.setStroke(5, 0xff19f0cd); t.setBackground(g); android.widget.FrameLayout f = new android.widget.FrameLayout(this); f.addView(t, new android.widget.FrameLayout.LayoutParams(-2, -2, android.view.Gravity.CENTER)); setContentView(f); }, 600);
    Motor.hent(this).vurder("link", u.toString(), null, r -> {
      String v = r == null ? "" : r.optString("niveau");
      if (r == null || v.equals("farlig") || v.equals("pas")) // intet svar: lad appen vise resultatet i stedet for bare at åbne
        startActivity(new Intent(this, MainActivity.class).putExtra("slags", "link").putExtra("tekst", u.toString()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP));
      else videre(this, i, u);
      finish(); overridePendingTransition(0, 0);
    });
  }
  static void videre(Context c, Intent org, Uri u) {
    String p = browser(c); Intent n = org == null ? new Intent(Intent.ACTION_VIEW, u) : new Intent(org); n.setComponent(null); n.setSelector(null); n.setAction(Intent.ACTION_VIEW); n.setData(u); n.addCategory(Intent.CATEGORY_BROWSABLE); n.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK); if (p != null) n.setPackage(p);
    try { c.startActivity(n); } catch (ActivityNotFoundException | SecurityException e) { if (p != null) c.startActivity(new Intent(c, MainActivity.class).putExtra("slags", "link").putExtra("tekst", u.toString()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
  }
  static String browser(Context c) {
    Set<String> f = new LinkedHashSet<>(); for (ResolveInfo x : c.getPackageManager().queryIntentActivities(new Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com")).addCategory(Intent.CATEGORY_BROWSABLE), PackageManager.MATCH_ALL)) if (!x.activityInfo.packageName.equals(c.getPackageName())) f.add(x.activityInfo.packageName);
    for (String p : new String[]{"com.android.chrome", "com.sec.android.app.sbrowser", "org.mozilla.firefox", "com.microsoft.emmx", "com.brave.browser", "com.opera.browser"}) if (f.contains(p)) return p; return f.isEmpty() ? null : f.iterator().next();
  }
}
