package dk.erdetfup.app;

import android.content.Intent;
import android.net.Uri;
import android.telecom.*;

/** Viser et råd, mens telefonen ringer. Den blokerer aldrig et opkald. Numre i dine kontakter springes over af Android selv. */
public class OpkaldVagt extends CallScreeningService {
  @Override public void onScreenCall(Call.Details d) {
    respondToCall(d, new CallResponse.Builder().build()); if (d.getCallDirection() != Call.Details.DIRECTION_INCOMING) return;
    Fjern.tjek(getApplicationContext());
    Uri u = d.getHandle(); String nr = u == null || u.getSchemeSpecificPart() == null ? "" : u.getSchemeSpecificPart();
    Motor.hent(getApplicationContext()).vurder("opkald", nr, null, r -> { if (r == null) return; Besked.vis(getApplicationContext(), "opkald", r.optString("titel"), Besked.liste(r), new Intent(getApplicationContext(), MainActivity.class).putExtra("slags", "opkald").putExtra("tekst", nr).putExtra("fra", r.isNull("firma") ? "" : r.optString("firma")), 10 * 60000); });
  }
}
