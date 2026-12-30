package app.vercel.uchtil;

import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.util.Log;
import androidx.browser.customtabs.CustomTabsCallback;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;
import com.google.androidbrowserhelper.trusted.LauncherActivity;
import com.google.androidbrowserhelper.trusted.TwaLauncher;

/**
 * Opens the site in the phone's browser engine. If that ever fails on a phone, the app
 * remembers it and shows the site in its own window (WebView) from then on.
 */
public class MainActivity extends LauncherActivity {
    private static final String FAILED = "failed-" + BuildConfig.VERSION_CODE;

    @Override
    protected void onCreate(Bundle state) {
        Thread.UncaughtExceptionHandler system = Thread.getDefaultUncaughtExceptionHandler();
        if (!(system instanceof Recorder)) Thread.setDefaultUncaughtExceptionHandler(new Recorder(prefs(), system));
        super.onCreate(state);
    }

    @Override
    protected void launchTwa() {
        String failure = prefs().getString(FAILED, null);
        if (failure == null) {
            try {
                super.launchTwa();
                return;
            } catch (RuntimeException e) {
                failure = remember(prefs(), e);
            }
        }
        if (!BuildConfig.SHOW_FAILURE) {
            openInside();
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle("Xato (rasmga oling)")
                .setMessage(failure)
                .setPositiveButton("Davom etish", null)
                .setOnDismissListener((dialog) -> openInside())
                .show();
    }

    private void openInside() {
        TwaLauncher.WEBVIEW_FALLBACK_STRATEGY.launch(
                this, new TrustedWebActivityIntentBuilder(getLaunchingUrl()), null, this::finish);
    }

    /** The library's own callback closes the app on purpose when the browser reports a problem. */
    @Override
    protected CustomTabsCallback getCustomTabsCallback() {
        return new CustomTabsCallback();
    }

    private SharedPreferences prefs() {
        return getSharedPreferences("start", MODE_PRIVATE);
    }

    private static String remember(SharedPreferences prefs, Throwable e) {
        String text = Log.getStackTraceString(e);
        if (text.isEmpty()) text = e.toString();
        text = text.substring(0, Math.min(text.length(), 1500));
        prefs.edit().putString(FAILED, text).commit(); // the process may be about to end
        return text;
    }

    private static final class Recorder implements Thread.UncaughtExceptionHandler {
        private final SharedPreferences prefs;
        private final Thread.UncaughtExceptionHandler system;

        Recorder(SharedPreferences prefs, Thread.UncaughtExceptionHandler system) {
            this.prefs = prefs;
            this.system = system;
        }

        @Override
        public void uncaughtException(Thread thread, Throwable e) {
            remember(prefs, e);
            if (system != null) system.uncaughtException(thread, e);
        }
    }
}
