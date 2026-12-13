package fr.poloos.app;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Build;
import android.util.DisplayMetrics;
import android.webkit.WebView;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Greffon de preuve de concept (docs/design/POC_PLAN.md) :
 * lancer une application installée et décrire l'appareil.
 *
 * Lecture seule vis-à-vis du système : aucune permission supplémentaire, aucune modification
 * de réglage, aucune donnée envoyée ni enregistrée. Compilé, mais jamais exécuté sur l'autoradio.
 */
@CapacitorPlugin(name = "AppLauncher")
public class AppLauncherPlugin extends Plugin {

    /** Description de l'appareil pour identifier l'autoradio (P-08). */
    @PluginMethod
    public void deviceInfo(PluginCall call) {
        JSObject r = new JSObject();
        r.put("manufacturer", Build.MANUFACTURER);
        r.put("brand", Build.BRAND);
        r.put("model", Build.MODEL);
        r.put("device", Build.DEVICE);
        r.put("hardware", Build.HARDWARE);
        r.put("androidRelease", Build.VERSION.RELEASE);
        r.put("sdkInt", Build.VERSION.SDK_INT);

        Activity activity = getActivity();
        if (activity != null) {
            DisplayMetrics dm = new DisplayMetrics();
            readRealMetrics(activity, dm);
            r.put("displayWidthPx", dm.widthPixels);
            r.put("displayHeightPx", dm.heightPixels);
            r.put("densityDpi", dm.densityDpi);
            r.put("inMultiWindowMode", activity.isInMultiWindowMode());
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            PackageInfo webView = WebView.getCurrentWebViewPackage();
            if (webView != null) {
                r.put("webViewPackage", webView.packageName);
                r.put("webViewVersion", webView.versionName);
            }
        }

        PackageManager pm = getContext().getPackageManager();
        JSObject features = new JSObject();
        features.put("gps", pm.hasSystemFeature(PackageManager.FEATURE_LOCATION_GPS));
        features.put("bluetooth", pm.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH));
        features.put("usbHost", pm.hasSystemFeature(PackageManager.FEATURE_USB_HOST));
        features.put("telephony", pm.hasSystemFeature(PackageManager.FEATURE_TELEPHONY));
        features.put("pictureInPicture", pm.hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE));
        features.put("freeformWindows", pm.hasSystemFeature(PackageManager.FEATURE_FREEFORM_WINDOW_MANAGEMENT));
        r.put("features", features);
        call.resolve(r);
    }

    /** Applications lançables (nom et paquet), visibles grâce au bloc <queries> du manifeste. */
    @PluginMethod
    public void listLaunchable(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        Intent main = new Intent(Intent.ACTION_MAIN);
        main.addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> infos = queryActivities(pm, main);
        List<String[]> rows = new ArrayList<>();
        for (ResolveInfo info : infos) {
            if (info.activityInfo == null) continue;
            String pkg = info.activityInfo.packageName;
            CharSequence label = info.loadLabel(pm);
            rows.add(new String[] { label != null ? label.toString() : pkg, pkg });
        }
        Collections.sort(rows, (a, b) -> a[0].compareToIgnoreCase(b[0]));
        JSArray apps = new JSArray();
        String previous = null;
        for (String[] row : rows) {
            if (row[1].equals(previous)) continue; // une entrée par paquet
            previous = row[1];
            JSObject o = new JSObject();
            o.put("label", row[0]);
            o.put("packageName", row[1]);
            apps.put(o);
        }
        JSObject r = new JSObject();
        r.put("apps", apps);
        call.resolve(r);
    }

    @PluginMethod
    public void isInstalled(PluginCall call) {
        String pkg = call.getString("packageName");
        if (pkg == null || pkg.isEmpty()) {
            call.reject("Nom de paquet manquant", "INVALID_ARGUMENT");
            return;
        }
        PackageManager pm = getContext().getPackageManager();
        JSObject r = new JSObject();
        try {
            PackageInfo info = packageInfo(pm, pkg);
            r.put("installed", true);
            r.put("versionName", info.versionName);
            ApplicationInfo app = info.applicationInfo;
            if (app != null) r.put("label", pm.getApplicationLabel(app).toString());
            r.put("launchable", pm.getLaunchIntentForPackage(pkg) != null);
        } catch (PackageManager.NameNotFoundException e) {
            r.put("installed", false);
            r.put("launchable", false);
        }
        call.resolve(r);
    }

    /** Ouvre l'application comme depuis le lanceur. Android gère la transition et le retour. */
    @PluginMethod
    public void launch(PluginCall call) {
        String pkg = call.getString("packageName");
        if (pkg == null || pkg.isEmpty()) {
            call.reject("Nom de paquet manquant", "INVALID_ARGUMENT");
            return;
        }
        Intent intent = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
        if (intent == null) {
            call.reject("Application absente ou non lançable : " + pkg, "NOT_LAUNCHABLE");
            return;
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(intent);
            JSObject r = new JSObject();
            r.put("launched", true);
            call.resolve(r);
        } catch (RuntimeException e) {
            call.reject("Lancement refusé par le système : " + e.getMessage(), "LAUNCH_FAILED");
        }
    }

    @SuppressWarnings("deprecation")
    private static void readRealMetrics(Activity activity, DisplayMetrics dm) {
        activity.getWindowManager().getDefaultDisplay().getRealMetrics(dm);
    }

    @SuppressWarnings("deprecation")
    private static List<ResolveInfo> queryActivities(PackageManager pm, Intent intent) {
        if (Build.VERSION.SDK_INT >= 33) {
            return pm.queryIntentActivities(intent, PackageManager.ResolveInfoFlags.of(0));
        }
        return pm.queryIntentActivities(intent, 0);
    }

    @SuppressWarnings("deprecation")
    private static PackageInfo packageInfo(PackageManager pm, String pkg) throws PackageManager.NameNotFoundException {
        if (Build.VERSION.SDK_INT >= 33) {
            return pm.getPackageInfo(pkg, PackageManager.PackageInfoFlags.of(0));
        }
        return pm.getPackageInfo(pkg, 0);
    }
}
