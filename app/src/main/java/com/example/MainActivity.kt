package com.example

import android.annotation.SuppressLint
import android.os.Bundle
import android.view.ViewGroup
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import com.example.ui.theme.MyApplicationTheme

class MainActivity : ComponentActivity() {
    private var webView: WebView? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        // Handle the hardware back button to navigate screens within our single-page web app
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView?.let { view ->
                    view.evaluateJavascript(
                        "(function() { " +
                        "  if (window.app && (document.getElementById('screen-lesson').classList.contains('active') || " +
                        "      document.getElementById('screen-games').classList.contains('active') || " +
                        "      document.getElementById('screen-profile').classList.contains('active'))) { " +
                        "    window.app.showScreen('screen-home'); " +
                        "    return true; " +
                        "  } " +
                        "  return false; " +
                        "})()"
                    ) { result ->
                        // If the JS evaluated that it didn't consume the back press, we call the standard activity finish
                        if (result == "false" || result == "null") {
                            finish()
                        }
                    }
                } ?: finish()
            }
        })

        setContent {
            MyApplicationTheme {
                PyQuestApp { view ->
                    webView = view
                }
            }
        }
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun PyQuestApp(onWebViewCreated: (WebView) -> Unit) {
    AndroidView(
        modifier = Modifier
            .fillMaxSize()
            .statusBarsPadding()
            .navigationBarsPadding(),
        factory = { context ->
            WebView(context).apply {
                layoutParams = ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
                )
                
                // Keep links loading inside the WebView instead of external browser
                webViewClient = WebViewClient()
                
                settings.apply {
                    javaScriptEnabled = true
                    domStorageEnabled = true
                    databaseEnabled = true
                    allowFileAccess = true
                    allowContentAccess = true
                    useWideViewPort = true
                    loadWithOverviewMode = true
                    textZoom = 100 // Prevent system scale settings from breaking text flows
                    cacheMode = WebSettings.LOAD_DEFAULT
                }
                
                loadUrl("file:///android_asset/index.html")
                onWebViewCreated(this)
            }
        },
        update = { /* Updates are handled inside evaluation callbacks */ }
    )
}
