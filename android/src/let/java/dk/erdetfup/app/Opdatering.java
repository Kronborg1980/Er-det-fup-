package dk.erdetfup.app;

import android.app.job.*;
import android.content.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** Kigger én gang i døgnet, om der er en ny udgave, og siger til. Den henter og installerer aldrig selv noget. */
public class Opdatering extends JobService {
  static final String VERSION = "https://raw.githubusercontent.com/Kronborg1980/Er-det-fup-/hent/version.json";
  static void start(Context c) {
    JobScheduler s = c.getSystemService(JobScheduler.class); if (s.getPendingJob(77) != null) return;
    s.schedule(new JobInfo.Builder(77, new ComponentName(c, Opdatering.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(24 * 3600000L).setPersisted(true).build());
  }
  @Override public boolean onStartJob(JobParameters p) {
    new Thread(() -> {
      try {
        HttpURLConnection u = (HttpURLConnection) new URL(VERSION).openConnection(); u.setConnectTimeout(10000); u.setReadTimeout(10000); u.setInstanceFollowRedirects(false);
        if (u.getResponseCode() == 200) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[4096]; try (InputStream i = u.getInputStream()) { for (int n; (n = i.read(b)) > 0 && o.size() < 20000; ) o.write(b, 0, n); }
          int kode = new JSONObject(new String(o.toByteArray(), StandardCharsets.UTF_8)).getInt("kode"); SharedPreferences l = getSharedPreferences("vagt", 0);
          if (kode > BuildConfig.VERSION_CODE && l.getInt("sagt", 0) < kode) { l.edit().putInt("sagt", kode).apply(); Besked.vis(this, "nyt", "Der er en ny udgave", "Tryk her for at hente den nyeste udgave af Er det fup?", new Intent(this, MainActivity.class).putExtra("side", "hjem"), 0); } }
        u.disconnect();
      } catch (Exception e) { android.util.Log.i("Fup", "kunne ikke se efter ny udgave: " + e.getClass().getSimpleName()); }
      jobFinished(p, false);
    }).start(); return true;
  }
  @Override public boolean onStopJob(JobParameters p) { return false; }
}
