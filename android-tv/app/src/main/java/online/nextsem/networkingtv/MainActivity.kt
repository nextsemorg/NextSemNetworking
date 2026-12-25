package online.nextsem.networkingtv

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.view.KeyEvent
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private val prefs by lazy { getSharedPreferences("nextsem_tv", MODE_PRIVATE) }

    private val playerLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK && result.data != null) {
            val uid = result.data?.getStringExtra("uid") ?: return@registerForActivityResult
            val pos = result.data?.getLongExtra("positionMs", 0L) ?: 0L
            val dur = result.data?.getLongExtra("durationMs", 0L) ?: 0L
            val safeUid = JSONObject.quote(uid)
            webView.post {
                webView.evaluateJavascript(
                    "if(window.onPlaybackProgress) window.onPlaybackProgress($safeUid, $pos, $dur);",
                    null
                )
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        setContentView(webView)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            cacheMode = WebSettings.LOAD_DEFAULT
        }
        webView.setBackgroundColor(0xFF17181C.toInt())
        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun onReceivedError(
                view: WebView?,
                errorCode: Int,
                description: String?,
                failingUrl: String?
            ) {
                Toast.makeText(
                    this@MainActivity,
                    "Server unreachable ($description). Press MENU to set PC IP.",
                    Toast.LENGTH_LONG
                ).show()
            }
        }

        webView.addJavascriptInterface(TVBridge(), "AndroidTV")

        val savedUrl = prefs.getString("server_url", null)
        if (savedUrl.isNullOrBlank()) {
            promptServerUrl("http://192.168.29.23:4567")
        } else {
            webView.loadUrl(savedUrl)
        }
    }

    private fun promptServerUrl(defaultUrl: String) {
        val input = EditText(this).apply {
            setText(defaultUrl)
            setSelection(text.length)
            hint = "http://192.168.29.23:4567"
        }
        AlertDialog.Builder(this)
            .setTitle("NextSem PC Streaming Server")
            .setMessage("Enter the Wi-Fi URL shown by START-TV-SERVER.bat on your PC:")
            .setView(input)
            .setCancelable(false)
            .setPositiveButton("Connect") { _, _ ->
                var url = input.text.toString().trim().trimEnd('/')
                if (!url.startsWith("http://") && !url.startsWith("https://")) {
                    url = "http://$url"
                }
                prefs.edit().putString("server_url", url).apply()
                webView.loadUrl(url)
            }
            .setNegativeButton("Cancel") { d, _ -> d.dismiss() }
            .show()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_MENU) {
            val cur = prefs.getString("server_url", "http://192.168.29.23:4567") ?: "http://192.168.29.23:4567"
            promptServerUrl(cur)
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    inner class TVBridge {
        @JavascriptInterface
        fun playVideo(jsonStr: String) {
            runOnUiThread {
                try {
                    val obj = JSONObject(jsonStr)
                    val intent = Intent(this@MainActivity, PlayerActivity::class.java).apply {
                        putExtra("uid", obj.optString("uid"))
                        putExtra("title", obj.optString("title"))
                        putExtra("subtitle", obj.optString("subtitle"))
                        putExtra("url", obj.optString("url"))
                        putExtra("startMs", obj.optLong("startMs", 0L))
                    }
                    playerLauncher.launch(intent)
                } catch (e: Exception) {
                    Toast.makeText(this@MainActivity, "Play error: ${e.message}", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }
}
