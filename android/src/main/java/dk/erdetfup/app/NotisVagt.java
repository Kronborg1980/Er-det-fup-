package dk.erdetfup.app;

import android.app.Notification;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.ContentObserver;
import android.os.*;
import android.provider.*;
import android.service.notification.*;
import java.util.*;

/** Ser nye sms'er, mails og chatbeskeder, når de lander, og advarer, hvis de ligner fup. */
public class NotisVagt extends NotificationListenerService {
  private static final Set<String> KENDTE = new HashSet<>(Arrays.asList("com.google.android.gm", "com.google.android.gm.lite", "com.microsoft.office.outlook", "com.samsung.android.email.provider", "com.yahoo.mobile.client.android.mail", "ch.protonmail.android", "com.google.android.apps.messaging", "com.samsung.android.messaging", "com.android.messaging", "com.android.mms", "com.facebook.orca", "com.whatsapp", "com.whatsapp.w4b", "org.telegram.messenger", "com.instagram.android", "com.snapchat.android", "org.thoughtcrime.securesms", "com.viber.voip"));
  private final Handler h = new Handler(Looper.getMainLooper()); private final LinkedHashMap<Integer, Long> set = new LinkedHashMap<>();
  private BroadcastReceiver nyApp; private ContentObserver skaerm; private Set<String> foer = new HashSet<>();

  @Override public void onListenerConnected() {
    if (nyApp != null) return; Besked.kanaler(this);
    nyApp = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) { String p = i.getData() == null ? "" : i.getData().getSchemeSpecificPart(); if (Fjern.APPS.containsKey(p) && !i.getBooleanExtra(Intent.EXTRA_REPLACING, false)) Fjern.advar(c, Fjern.APPS.get(p), false); } };
    IntentFilter f = new IntentFilter(Intent.ACTION_PACKAGE_ADDED); f.addDataScheme("package"); registerReceiver(nyApp, f);
    foer = Fjern.skaerm(this);
    skaerm = new ContentObserver(h) { @Override public void onChange(boolean s) { Set<String> nu = Fjern.skaerm(NotisVagt.this); for (String p : nu) if (!foer.contains(p)) { String n = Fjern.APPS.getOrDefault(p, navn(p)); Besked.vis(NotisVagt.this, "fare", "Stop! Et program kan nu styre telefonen", n + " kan nu se og trykke på din skærm. Har nogen bedt dig slå det til, så læg på, og slå det fra igen under Indstillinger → Tilgængelighed.", new Intent(NotisVagt.this, MainActivity.class).putExtra("side", "hjaelp"), 0); } foer = nu; } };
    getContentResolver().registerContentObserver(Settings.Secure.getUriFor(Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES), false, skaerm);
  }
  @Override public void onListenerDisconnected() { ryd(); }
  @Override public void onDestroy() { ryd(); super.onDestroy(); }
  private void ryd() { if (nyApp != null) try { unregisterReceiver(nyApp); getContentResolver().unregisterContentObserver(skaerm); } catch (IllegalArgumentException ignored) { } nyApp = null; }
  private String navn(String p) { try { return getPackageManager().getApplicationLabel(getPackageManager().getApplicationInfo(p, 0)).toString(); } catch (PackageManager.NameNotFoundException e) { return p; } }

  @Override public void onNotificationPosted(StatusBarNotification s) {
    String p = s.getPackageName(); Notification n = s.getNotification(); if (p.equals(getPackageName()) || n == null) return;
    if (Fjern.APPS.containsKey(p)) { if (nyt(("fjern" + p).hashCode(), 10 * 60000)) Fjern.advar(this, Fjern.APPS.get(p), true); return; }
    if ((n.flags & (Notification.FLAG_GROUP_SUMMARY | Notification.FLAG_FOREGROUND_SERVICE)) != 0) return;
    String k = n.category; boolean med = KENDTE.contains(p) || p.equals(Telephony.Sms.getDefaultSmsPackage(this)) || Notification.CATEGORY_MESSAGE.equals(k) || Notification.CATEGORY_EMAIL.equals(k) || (BuildConfig.DEBUG && p.equals("com.android.shell")); if (!med) return;
    Bundle e = n.extras; String fra = tekst(e.getCharSequence(Notification.EXTRA_TITLE)), t = tekst(e.getCharSequence(Notification.EXTRA_BIG_TEXT)); if (t.isEmpty()) t = tekst(e.getCharSequence(Notification.EXTRA_TEXT)); else if (k != null && k.equals(Notification.CATEGORY_EMAIL)) t = tekst(e.getCharSequence(Notification.EXTRA_TEXT)) + "\n" + t;
    Parcelable[] b = e.getParcelableArray(Notification.EXTRA_MESSAGES); if (b != null && b.length > 0 && b[b.length - 1] instanceof Bundle) { String sidst = tekst(((Bundle) b[b.length - 1]).getCharSequence("text")); if (sidst.length() > t.length()) t = sidst; }
    if (t.length() < 6 || !nyt((fra + t).hashCode(), 6 * 3600000L)) return;
    final String hele = t, afs = fra;
    Motor.hent(this).vurder("besked", hele, afs, r -> { if (r == null) return; String v = r.optString("niveau"); int pt = r.optInt("point"); boolean fare = v.equals("farlig"); if (!fare && !(v.equals("pas") && pt >= 35)) return;
      Besked.vis(this, fare ? "fare" : "pas", (fare ? "Stop! Det ligner fup" : "Pas på beskeden") + (afs.isEmpty() ? "" : " fra " + kort(afs)), (fare ? "Tryk ikke på noget i beskeden.\n" : "") + Besked.liste(r), new Intent(this, MainActivity.class).putExtra("slags", "besked").putExtra("fra", afs).putExtra("tekst", hele), 0); });
  }
  private boolean nyt(int id, long ms) { long nu = System.currentTimeMillis(); Long f = set.get(id); if (f != null && nu - f < ms) return false; set.put(id, nu); if (set.size() > 300) set.remove(set.keySet().iterator().next()); return true; }
  private static String tekst(CharSequence s) { return s == null ? "" : s.toString().trim(); }
  private static String kort(String s) { return s.length() > 28 ? s.substring(0, 27) + "…" : s; }
}
