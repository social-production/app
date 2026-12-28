# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile
# Push (ADR 0150): the web app calls PushBridge through window.SpPush, and libsodium is reached
# through JNA, which looks classes up by name.
-keepclassmembers class org.socialproduction.app.push.PushBridge {
    @android.webkit.JavascriptInterface <methods>;
}
# A call on the phone's own hotspot (ADR 0200): the page asks through window.SpNearby.
-keepclassmembers class org.socialproduction.app.NearbyBridge {
    @android.webkit.JavascriptInterface <methods>;
}
# Helping while charging (ADR 0183): the page calls HelpBridge through window.SpHelp, and the native
# library knows HelpEngine by name.
-keepclassmembers class org.socialproduction.app.help.HelpBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class org.socialproduction.app.help.HelpEngine {
    native <methods>;
}
# The update notice (ADR 0177) calls UpdateBridge through window.SpUpdate.
-keepclassmembers class org.socialproduction.app.UpdateBridge {
    @android.webkit.JavascriptInterface <methods>;
}
# The page tells ScreenEdges its theme through window.SpTheme (ADR 0179).
-keepclassmembers class org.socialproduction.app.ScreenEdges {
    @android.webkit.JavascriptInterface <methods>;
}
# A call's Speaker button: the page calls CallSound through window.SpSound.
-keepclassmembers class org.socialproduction.app.CallSound {
    @android.webkit.JavascriptInterface <methods>;
}
# The page takes Android's Back button through window.SpBack.
-keepclassmembers class org.socialproduction.app.BackButton {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.sun.jna.** { *; }
-keep class com.goterl.lazysodium.** { *; }
-dontwarn java.awt.**
