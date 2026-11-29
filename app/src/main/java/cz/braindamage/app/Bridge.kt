package cz.braindamage.app

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONObject

// Most mezi hrou (window.Android) a systémem. Metody volá WebView z vlastního vlákna;
// zpětná volání do JS (window.AndroidCb) jdou přes hlavní vlákno.
class Bridge(private val act: Activity, private val web: WebView) {

    private val main = Handler(Looper.getMainLooper())

    private fun js(fn: String, args: String) {
        main.post { web.evaluateJavascript("window.AndroidCb&&AndroidCb.$fn&&AndroidCb.$fn($args)", null) }
    }

    private val updater = Updater(act) { kind, data -> js("onUpdate", "${JSONObject.quote(kind)},${JSONObject.quote(data)}") }

    @JavascriptInterface
    fun version(): String = try {
        act.packageManager.getPackageInfo(act.packageName, 0).versionName ?: ""
    } catch (e: Exception) {
        ""
    }

    // Stáhne APK z vydání na GitHubu a otevře instalátor; průběh jde do AndroidCb.onUpdate(druh, data).
    @JavascriptInterface
    fun updateInstall(url: String) = updater.install(url)

    // Sdílení textu (kód hry dvou hráčů) přes systémovou nabídku – WebView nemá navigator.share.
    @JavascriptInterface
    fun share(text: String) {
        main.post {
            val i = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_TEXT, text)
            }
            try { act.startActivity(Intent.createChooser(i, null)) } catch (e: Exception) { }
        }
    }

    // Přátelé: nastavení kontroly výsledků na pozadí (JSON z ui-friends.js, viz FriendsWorker).
    @JavascriptInterface
    fun friends(json: String) {
        FriendsWorker.configure(act.applicationContext, json)
    }

    // Po zapnutí upozornění: Android 13+ potřebuje svolení k upozorněním.
    @JavascriptInterface
    fun notifyAsk() {
        if (Build.VERSION.SDK_INT >= 33 &&
            act.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) main.post { act.requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1) }
    }
}
