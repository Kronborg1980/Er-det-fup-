#!/usr/bin/env bash
# Prøver vagten på en emulator. Fejler, hvis en advarsel mangler, eller hvis noget uskyldigt giver alarm.
U=${1:-fuld}; K=dk.erdetfup.app; P=$K; APK=er-det-fup.apk; [ $U = let ] && P=$K.let && APK=er-det-fup-let.apk; S=skud/$U; mkdir -p $S; FEJL=0; echo "=== $U"
sig() { if [ "$1" = 0 ]; then echo "ok    $2"; else echo "FEJL  $2"; FEJL=1; fi; }
noter() { adb shell dumpsys notification --noredact | tr -d '\r' | grep -A60 "NotificationRecord.*pkg=$P" | grep -E 'android\.(title|text)='; }
vent() { for i in $(seq 40); do noter | grep -q "$1" && return 0; sleep 1; done; return 1; }
ryd() { adb shell service call notification 1 >/dev/null; sleep 1; }
billede() { adb exec-out screencap -p > "$S/$1.png"; }
top() { adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|ResumedActivity'; }

if [ $U = let ]; then # opdatering: gammel udgave først, ret en indstilling, og læg den nye ovenpå
  adb install gammel.apk && adb shell pm grant $P android.permission.POST_NOTIFICATIONS && adb shell am start -W -n $P/$K.MainActivity >/dev/null; sleep 6
  adb shell cmd jobscheduler run -f $P 77; for i in $(seq 15); do adb shell dumpsys notification --noredact | grep -q 'Der er en ny udgave' && break; sleep 1; done
  if curl -sf https://raw.githubusercontent.com/Kronborg1980/Er-det-fup-/hent/version.json >/dev/null; then adb shell dumpsys notification --noredact | grep -q 'Der er en ny udgave'; sig $? 'gammel udgave siger til, at der er en ny'; adb exec-out screencap -p > $S/0nyudgave.png; else echo '      (intet udgivet endnu, så beskeden kan ikke prøves)'; fi
fi
adb install -r $APK; R=$?; sig $R 'kan lægges oven på den gamle'; [ $R = 0 ] || exit 1
adb shell pm grant $P android.permission.POST_NOTIFICATIONS
[ $U = fuld ] && adb shell cmd notification allow_listener $P/$K.NotisVagt
adb shell cmd role add-role-holder android.app.role.CALL_SCREENING $P
adb shell cmd role add-role-holder android.app.role.BROWSER $P
adb shell settings put global heads_up_notifications_enabled 1
adb logcat -c; adb shell am start -W -n $P/$K.MainActivity >/dev/null; sleep 12; billede 1forside
adb shell input keyevent KEYCODE_HOME; sleep 2

if [ $U = fuld ]; then
echo '--- beskeder'
adb emu sms send 4512345678 'Nordea: Din konto er midlertidigt spaerret. Bekraeft dine oplysninger inden 24 timer her: https://nordea-sikkerhed.top/login'
vent 'Stop! Det ligner fup'; sig $? 'falsk sms giver advarsel af sig selv'; for n in 1 2 3 4; do sleep 2; billede 2sms$n; done
adb shell cmd statusbar expand-notifications; sleep 2; billede 3liste; adb shell cmd statusbar collapse
adb shell pm list packages | grep -E 'messaging|mms' ; noter
F=$(noter | wc -l); adb emu sms send 4512345679 'Husk din tid hos tandlaegen i morgen kl. 10.15. Hilsen klinikken'; sleep 12
[ "$(noter | wc -l)" = "$F" ]; sig $? 'almindelig sms giver ingen advarsel'
adb shell "cmd notification post -S bigtext -t 'Netflix' n1 'Din betaling blev afvist. Opdater dine betalingsoplysninger inden 48 timer: https://netflix-konto.click/login'" >/dev/null
vent 'fra Netflix'; sig $? 'falsk besked fra anden app giver advarsel'
fi

echo '--- links'
adb shell am start -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'https://postnord-levering.info/dk' >/dev/null; sleep 8
top | grep -qE "$P/(\.|$K\.)MainActivity"; sig $? 'falsk link bliver stoppet'; billede 4link
adb shell input keyevent KEYCODE_HOME; sleep 1
for n in 1 2 3; do
  adb shell am start -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d "https://example.com/$n" >/dev/null
  for i in $(seq 12); do T=$(top); echo "$T" | grep -q "$P" || break; sleep 1; done
  echo "$T" | grep -q 'chrome'; sig $? "almindeligt link $n åbner i browseren"; [ $n = 1 ] && billede 5godtlink
  adb shell input keyevent KEYCODE_HOME; sleep 1
done
adb logcat -d -s Fup:I | grep 'link' | sed 's/.*Fup *: /      /'
adb logcat -d -s Fup:I | grep -q 'uden svar'; [ $? = 1 ]; sig $? 'alle links blev vurderet i tide'
adb shell input keyevent KEYCODE_HOME; sleep 1

echo '--- opkald'
adb emu gsm call 70333333; vent 'Nordeas nummer'; sig $? 'opkald fra "Nordea" giver råd'; billede 6opkald; adb emu gsm cancel 70333333; sleep 2
adb emu gsm call +447700900123; vent 'Udenlandsk nummer'; sig $? 'udenlandsk opkald giver råd'; adb emu gsm cancel +447700900123; sleep 2

echo '--- fjernstyring'
adb shell settings put secure enabled_accessibility_services com.eksempel.fjern/.Styr; [ $U = let ] && adb emu gsm call 12345678; vent 'kan nu styre telefonen'; sig $? 'program, der kan styre skærmen, giver advarsel'

adb emu gsm cancel 12345678 >/dev/null; sleep 2 # læg på, så næste udgave starter uden et opkald i gang

[ $U = let ] && { adb shell dumpsys package $P | grep -q 'versionCode=1 '; [ $? = 1 ]; sig $? 'versionen er ny efter opdatering'; }
echo '--- genstart af appen'
adb shell am start -W -n $P/$K.MainActivity --es side vagt >/dev/null; sleep 5; billede 7vagt
adb logcat -d | grep -E "FATAL|AndroidRuntime|chromium.*(Error|Uncaught)" | grep -vi 'gms' | head -20
adb logcat -d | grep -A12 'FATAL EXCEPTION' | grep -q "$K"; [ $? = 1 ]; sig $? 'ingen nedbrud'
adb shell settings delete secure enabled_accessibility_services >/dev/null; adb uninstall $P >/dev/null; exit $FEJL
