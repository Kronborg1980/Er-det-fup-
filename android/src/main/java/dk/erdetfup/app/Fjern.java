package dk.erdetfup.app;

import android.content.*;
import android.content.pm.*;
import android.media.AudioManager;
import android.provider.Settings;
import java.util.*;

/** Programmer, der lader andre se eller styre telefonen. */
final class Fjern {
  static final Map<String, String> APPS = new LinkedHashMap<>();
  static {
    APPS.put("com.anydesk.anydeskandroid", "AnyDesk"); APPS.put("com.teamviewer.quicksupport.market", "TeamViewer QuickSupport"); APPS.put("com.teamviewer.host.market", "TeamViewer Host"); APPS.put("com.teamviewer.teamviewer.market.mobile", "TeamViewer");
    APPS.put("com.carriez.flutter_hbb", "RustDesk"); APPS.put("com.sand.airdroid", "AirDroid"); APPS.put("com.sand.airmirror", "AirMirror"); APPS.put("com.logmein.rescuemobile", "LogMeIn Rescue"); APPS.put("com.zoho.assist.agent", "Zoho Assist");
  }
  static List<String> installeret(Context c) { List<String> l = new ArrayList<>(); for (Map.Entry<String, String> e : APPS.entrySet()) try { c.getPackageManager().getPackageInfo(e.getKey(), 0); l.add(e.getValue()); } catch (PackageManager.NameNotFoundException ignored) { } return l; }
  static boolean iTelefon(Context c) { int m = c.getSystemService(AudioManager.class).getMode(); return m == AudioManager.MODE_IN_CALL || m == AudioManager.MODE_IN_COMMUNICATION; }

  /** Programmer, der har fået lov at se og styre skærmen ("Tilgængelighed"), og som ikke er fra telefonens egen producent eller kendte kodeords-apps. */
  static Set<String> skaerm(Context c) {
    Set<String> ud = new TreeSet<>(); String s = Settings.Secure.getString(c.getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES); if (s == null) return ud;
    for (String x : s.split(":")) { String p = x.split("/")[0]; if (p.isEmpty() || p.matches("(com\\.google|com\\.android|com\\.samsung|com\\.sec|com\\.miui|com\\.xiaomi|com\\.huawei|com\\.oneplus|com\\.oplus|com\\.motorola|com\\.sony.*|com\\.x8bit\\.bitwarden|com\\.onepassword|com\\.agilebits|com\\.lastpass|com\\.dashlane)(\\..*)?")) continue; ud.add(p); }
    return ud;
  }
  /** Er der kommet et nyt program til fjernstyring siden sidst? Kaldes ved links, opkald, og når appen åbnes. Første gang huskes kun, hvad der er. */
  static void tjek(Context c) {
    SharedPreferences p = c.getSharedPreferences("fjern", 0); Set<String> nu = new TreeSet<>(installeret(c)), styr = skaerm(c), foer = p.getStringSet("apps", null), foerStyr = p.getStringSet("styr", null);
    p.edit().putStringSet("apps", nu).putStringSet("styr", styr).apply(); if (foer == null || foerStyr == null) return;
    for (String n : nu) if (!foer.contains(n)) advar(c, n, false);
    for (String x : styr) if (!foerStyr.contains(x)) kanStyre(c, x);
  }
  /** Der er allerede advaret, så husk bare den nye tilstand. */
  static void tjekket(Context c) { c.getSharedPreferences("fjern", 0).edit().putStringSet("apps", new TreeSet<>(installeret(c))).putStringSet("styr", skaerm(c)).apply(); }
  static void kanStyre(Context c, String pakke) {
    String n = APPS.get(pakke); if (n == null) try { n = c.getPackageManager().getApplicationLabel(c.getPackageManager().getApplicationInfo(pakke, 0)).toString(); } catch (PackageManager.NameNotFoundException e) { n = pakke; }
    Besked.vis(c, "fare", "Stop! Et program kan nu styre telefonen", n + " kan nu se og trykke på din skærm. Har nogen bedt dig slå det til, så læg på, og slå det fra igen under Indstillinger → Tilgængelighed.", new Intent(c, MainActivity.class).putExtra("side", "hjaelp"), 0);
  }
  static void advar(Context c, String navn, boolean startet) {
    boolean tlf = iTelefon(c); String t = startet ? "Stop! " + navn + " er i gang" : "Stop! " + navn + " er lagt på telefonen";
    Besked.vis(c, "fare", t, (tlf ? "Du taler i telefon lige nu. Læg på! " : "") + "Programmet lader andre se og styre din telefon. Har nogen bedt dig om det, så slet det, og brug ikke din netbank.", new Intent(c, MainActivity.class).putExtra("side", "hjaelp"), 0);
  }
}
