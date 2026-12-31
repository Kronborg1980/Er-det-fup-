package dk.erdetfup.app;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import org.json.*;

/** Advarslerne på skærmen, og en kort liste over de seneste. Selve beskedens tekst gemmes ikke. */
final class Besked {
  static void kanaler(Context c) {
    NotificationManager m = c.getSystemService(NotificationManager.class);
    NotificationChannel f = new NotificationChannel("fare", "Fare", NotificationManager.IMPORTANCE_HIGH), p = new NotificationChannel("pas", "Pas på", NotificationManager.IMPORTANCE_HIGH), o = new NotificationChannel("opkald", "Når nogen ringer", NotificationManager.IMPORTANCE_HIGH);
    f.enableVibration(true); f.setVibrationPattern(new long[]{0, 500, 200, 500}); f.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC); o.setSound(null, null);
    m.createNotificationChannel(new NotificationChannel("nyt", "Ny udgave af appen", NotificationManager.IMPORTANCE_DEFAULT)); m.createNotificationChannel(f); m.createNotificationChannel(p); m.createNotificationChannel(o);
  }
  static void vis(Context c, String kanal, String titel, String tekst, Intent aabn, long luk) {
    kanaler(c); boolean fare = kanal.equals("fare"); int id = (titel + tekst).hashCode();
    aabn.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    Notification.Builder b = new Notification.Builder(c, kanal).setSmallIcon(R.drawable.ic_vagt).setColor(Color.parseColor(fare ? "#c4122f" : kanal.equals("nyt") ? "#0a6b62" : "#b87900")).setColorized(true).setContentTitle(titel).setContentText(tekst).setStyle(new Notification.BigTextStyle().bigText(tekst))
      .setCategory(kanal.equals("opkald") || kanal.equals("nyt") ? Notification.CATEGORY_STATUS : Notification.CATEGORY_ERROR).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PUBLIC).setContentIntent(PendingIntent.getActivity(c, id, aabn, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    if (luk > 0) b.setTimeoutAfter(luk);
    c.getSystemService(NotificationManager.class).notify(id, b.build()); if (!kanal.equals("opkald") && !kanal.equals("nyt")) husk(c, titel, fare);
  }
  private static SharedPreferences lager(Context c) { return c.getSharedPreferences("vagt", 0); }
  static void husk(Context c, String titel, boolean fare) {
    try { JSONArray g = new JSONArray(lager(c).getString("log", "[]")), n = new JSONArray(); n.put(new JSONObject().put("t", System.currentTimeMillis()).put("titel", titel).put("fare", fare)); for (int i = 0; i < Math.min(19, g.length()); i++) n.put(g.get(i)); lager(c).edit().putString("log", n.toString()).apply(); } catch (JSONException ignored) { }
  }
  static String log(Context c) { return lager(c).getString("log", "[]"); }
  static String liste(JSONObject r) { JSONArray g = r.optJSONArray("grunde"); StringBuilder s = new StringBuilder(); for (int i = 0; g != null && i < g.length(); i++) s.append(i > 0 ? "\n" : "").append(g.optString(i)); return s.toString(); }
}
