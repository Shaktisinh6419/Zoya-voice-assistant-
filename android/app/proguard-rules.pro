# Keep ZoyaNativeBridge JavascriptInterface methods from obfuscation
-keepclassmembers class com.zoya.assistant.ZoyaNativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}
