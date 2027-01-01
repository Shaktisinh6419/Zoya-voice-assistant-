package com.zoya.assistant

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.WindowManager
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.lang.ref.WeakReference

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var bridge: ZoyaNativeBridge
    private var fileUploadCallback: ValueCallback<Array<Uri>>? = null

    private val prefs by lazy {
        getSharedPreferences("zoya_prefs", Context.MODE_PRIVATE)
    }

    private val runtimePermissions = arrayOf(
        Manifest.permission.RECORD_AUDIO,
        Manifest.permission.CAMERA,
        Manifest.permission.READ_CONTACTS,
        Manifest.permission.CALL_PHONE,
        Manifest.permission.READ_PHONE_STATE,
        Manifest.permission.ANSWER_PHONE_CALLS
    )

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { _ ->
        // Notify web layer if contacts permission was just granted
        webView.post {
            webView.evaluateJavascript(
                "window.__onZoyaNativePermissionsResult && window.__onZoyaNativePermissionsResult();",
                null
            )
        }
    }

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = fileUploadCallback ?: return@registerForActivityResult
        fileUploadCallback = null
        val uris = if (result.resultCode == Activity.RESULT_OK) {
            result.data?.data?.let { arrayOf(it) }
        } else {
            null
        }
        callback.onReceiveValue(uris)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        instanceRef = WeakReference(this)

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#07050D"))
        }
        setContentView(webView)

        bridge = ZoyaNativeBridge(this)

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.allowFileAccess = false
        settings.allowContentAccess = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.databaseEnabled = true

        webView.addJavascriptInterface(bridge, "ZoyaAndroidBridge")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.startsWith("tel:")) {
                    bridge.placeDirectCall(url.removePrefix("tel:"))
                    return true
                }
                if (url.startsWith("upi:") || url.startsWith("intent:")) {
                    return try {
                        val ext = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                        ext.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        startActivity(ext)
                        true
                    } catch (_: Exception) {
                        true
                    }
                }
                val host = request?.url?.host?.lowercase() ?: ""
                val isExternalMediaOrSocial = host.contains("youtube.com") ||
                    host.contains("youtu.be") ||
                    host.contains("spotify.com") ||
                    host.contains("instagram.com") ||
                    host.contains("facebook.com") ||
                    host.contains("twitter.com") ||
                    host.contains("x.com") ||
                    host.contains("wikipedia.org")

                if (isExternalMediaOrSocial) {
                    return try {
                        val ext = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        startActivity(ext)
                        true
                    } catch (_: Exception) {
                        false
                    }
                }

                // Keep all Zoya app screens, authentication, and routing 100% inside native APK!
                return false
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest?) {
                if (request == null) return
                runOnUiThread {
                    val grants = ArrayList<String>()
                    for (res in request.resources) {
                        if (res == PermissionRequest.RESOURCE_AUDIO_CAPTURE &&
                            hasPerm(Manifest.permission.RECORD_AUDIO)
                        ) {
                            grants.add(res)
                        } else if (res == PermissionRequest.RESOURCE_VIDEO_CAPTURE &&
                            hasPerm(Manifest.permission.CAMERA)
                        ) {
                            grants.add(res)
                        }
                    }
                    if (grants.isNotEmpty()) {
                        request.grant(grants.toTypedArray())
                    } else {
                        requestAllRuntimePermissions()
                        request.deny()
                    }
                }
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileUploadCallback?.onReceiveValue(null)
                fileUploadCallback = filePathCallback
                return try {
                    val intent = fileChooserParams?.createIntent()
                        ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                        }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    fileUploadCallback = null
                    false
                }
            }
        }

        requestAllRuntimePermissions()
        webView.loadUrl(getActiveServerUrl())
    }

    private fun hasPerm(permission: String): Boolean {
        return ContextCompat.checkSelfPermission(this, permission) ==
            PackageManager.PERMISSION_GRANTED
    }

    fun requestAllRuntimePermissions() {
        val missing = runtimePermissions.filter { !hasPerm(it) }
        if (missing.isNotEmpty()) {
            permissionLauncher.launch(missing.toTypedArray())
        }
    }

    fun getActiveServerUrl(): String {
        val saved = prefs.getString("server_url", null)?.trim()
        if (!saved.isNullOrEmpty() && saved.startsWith("https://")) {
            return saved
        }
        return BuildConfig.ZOYA_SERVER_URL
    }

    fun saveServerUrl(url: String) {
        prefs.edit().putString("server_url", url).apply()
        runOnUiThread {
            webView.loadUrl(url)
        }
    }

    fun dispatchIncomingCallToWeb(callerName: String, callerPhone: String) {
        runOnUiThread {
            val safeName = JSONObject.quote(callerName)
            val safePhone = JSONObject.quote(callerPhone)
            webView.evaluateJavascript(
                "window.__onZoyaNativeIncomingCall && window.__onZoyaNativeIncomingCall($safeName, $safePhone);",
                null
            )
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }

    override fun onDestroy() {
        if (instanceRef?.get() === this) {
            instanceRef = null
        }
        if (::webView.isInitialized) {
            webView.destroy()
        }
        super.onDestroy()
    }

    companion object {
        private var instanceRef: WeakReference<MainActivity>? = null

        fun notifyWebIncomingCall(callerName: String, callerPhone: String) {
            instanceRef?.get()?.dispatchIncomingCallToWeb(callerName, callerPhone)
        }
    }
}
