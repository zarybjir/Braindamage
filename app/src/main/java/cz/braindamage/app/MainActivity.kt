package cz.braindamage.app

import android.app.Activity
import android.content.pm.ApplicationInfo
import android.os.Bundle
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader

// Obal webové aplikace: hra z assets/web ve WebView, most window.Android (verze, aktualizace, sdílení).
class MainActivity : Activity() {

    private lateinit var webView: WebView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Hra se načítá ze stálého https originu, aby localStorage přežilo restart aplikace.
        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        WebView.setWebContentsDebuggingEnabled(applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0)
        webView = WebView(this)
        webView.setBackgroundColor(getColor(R.color.bg))
        setContentView(webView)

        val s = webView.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.allowFileAccess = false
        s.allowContentAccess = false
        s.textZoom = 100
        s.setSupportZoom(false)

        // Dlouhý stisk patří hře, ne výběru textu.
        webView.isLongClickable = false
        webView.isHapticFeedbackEnabled = false
        webView.setOnLongClickListener { true }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                assetLoader.shouldInterceptRequest(request.url)

            // Mimo vlastní origin se nenaviguje.
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
                request.url.host != HOST
        }

        webView.addJavascriptInterface(Bridge(this, webView), "Android")
        webView.loadUrl(START_URL)
    }

    // ---------- tlačítko zpět ----------
    // Hra rozhodne sama: když window.onAndroidBack() vrátí true, zpracovala ho; jinak se aplikace ukončí.
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        webView.evaluateJavascript(
            "(function(){try{return !!(window.onAndroidBack&&window.onAndroidBack())}catch(e){return false}})()"
        ) { if (it != "true") finish() }
    }

    // WebView se při odchodu na pozadí nepozastavuje: rozehraný zápas dvou hráčů musí dál
    // přijímat zprávy soupeře. Stopky počítají z časových značek, takže čas sedí i tak.

    // Kontrola přátel na pozadí neupozorňuje, když je hra otevřená (výsledky ukáže sama).
    override fun onResume() {
        super.onResume()
        visible = true
    }

    override fun onPause() {
        visible = false
        super.onPause()
    }

    override fun onDestroy() {
        webView.removeJavascriptInterface("Android")
        webView.destroy()
        super.onDestroy()
    }

    companion object {
        @Volatile
        var visible = false
        const val HOST = "appassets.androidplatform.net"
        const val START_URL = "https://$HOST/assets/web/index.html"
    }
}
