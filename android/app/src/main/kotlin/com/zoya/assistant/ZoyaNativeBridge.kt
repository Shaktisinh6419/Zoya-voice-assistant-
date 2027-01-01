package com.zoya.assistant

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.net.Uri
import android.net.wifi.WifiManager
import android.os.Build
import android.provider.ContactsContract
import android.provider.Settings
import android.telecom.TelecomManager
import android.webkit.JavascriptInterface
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject

class ZoyaNativeBridge(private val activity: MainActivity) {

    private var isTorchOn: Boolean = false
    private val cameraManager: CameraManager? =
        activity.getSystemService(Context.CAMERA_SERVICE) as? CameraManager

    init {
        try {
            cameraManager?.registerTorchCallback(
                object : CameraManager.TorchCallback() {
                    override fun onTorchModeChanged(cameraId: String, enabled: Boolean) {
                        super.onTorchModeChanged(cameraId, enabled)
                        isTorchOn = enabled
                    }
                },
                null
            )
        } catch (_: Exception) {
        }
    }

    private fun jsonResult(
        success: Boolean,
        message: String,
        extra: Map<String, Any?> = emptyMap()
    ): String {
        val obj = JSONObject()
        obj.put("success", success)
        obj.put("message", message)
        for ((k, v) in extra) {
            if (v != null) obj.put(k, v)
        }
        return obj.toString()
    }

    @JavascriptInterface
    fun isNativeApk(): Boolean = true

    @JavascriptInterface
    fun getServerUrl(): String = activity.getActiveServerUrl()

    @JavascriptInterface
    fun setServerUrl(rawUrl: String): Boolean {
        val trimmed = rawUrl.trim()
        if (!trimmed.startsWith("https://")) return false
        return try {
            val uri = Uri.parse(trimmed)
            if (uri.host.isNullOrBlank()) return false
            activity.saveServerUrl(trimmed)
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun getDeviceInfoJson(): String {
        val obj = JSONObject()
        obj.put("model", Build.MODEL ?: "Android")
        obj.put("manufacturer", Build.MANUFACTURER ?: "Android")
        obj.put("sdkInt", Build.VERSION.SDK_INT)
        obj.put("hasContactsPerm", hasPermission(Manifest.permission.READ_CONTACTS))
        obj.put("hasCallPerm", hasPermission(Manifest.permission.CALL_PHONE))
        obj.put("hasMicPerm", hasPermission(Manifest.permission.RECORD_AUDIO))
        obj.put("hasCameraPerm", hasPermission(Manifest.permission.CAMERA))
        return obj.toString()
    }

    @JavascriptInterface
    fun requestAllPermissions(): Boolean {
        activity.runOnUiThread {
            activity.requestAllRuntimePermissions()
        }
        return true
    }

    private fun hasPermission(permission: String): Boolean {
        return ContextCompat.checkSelfPermission(activity, permission) ==
            PackageManager.PERMISSION_GRANTED
    }

    @JavascriptInterface
    fun setFlashlight(modeRaw: String): String {
        val cm = cameraManager ?: return jsonResult(false, "આ ફોનમાં CameraManager ઉપલબ્ધ નથી.")
        return try {
            val cameraId = cm.cameraIdList.firstOrNull { id ->
                val chars = cm.getCameraCharacteristics(id)
                chars.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
            } ?: return jsonResult(false, "આ ફોનમાં ફ્લેશલાઇટ હાર્ડવેર મળ્યું નથી.")

            val targetOn = when (modeRaw.trim().lowercase()) {
                "on" -> true
                "off" -> false
                else -> !isTorchOn
            }
            cm.setTorchMode(cameraId, targetOn)
            isTorchOn = targetOn
            jsonResult(
                true,
                if (targetOn) "ફ્લેશલાઇટ ચાલુ થઈ ગઈ!" else "ફ્લેશલાઇટ બંધ થઈ ગઈ!",
                mapOf("state" to if (targetOn) "on" else "off")
            )
        } catch (e: SecurityException) {
            activity.runOnUiThread { activity.requestAllRuntimePermissions() }
            jsonResult(
                false,
                "ફ્લેશલાઇટ માટે Camera પરવાનગી જરૂરી છે.",
                mapOf("permissionMissing" to true)
            )
        } catch (e: Exception) {
            jsonResult(false, "ફ્લેશલાઇટ કંટ્રોલ થઈ શકી નહીં: ${e.message ?: "Error"}")
        }
    }

    @JavascriptInterface
    fun controlWifi(modeRaw: String): String {
        val mode = modeRaw.trim().lowercase()
        val wifiManager =
            activity.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q && wifiManager != null && mode != "settings") {
            return try {
                val enable = if (mode == "on") true else if (mode == "off") false else !isWifiCurrentlyEnabled(wifiManager)
                @Suppress("DEPRECATION")
                val ok = wifiManager.setWifiEnabled(enable)
                if (ok) {
                    jsonResult(
                        true,
                        if (enable) "Wi-Fi ચાલુ કરવામાં આવ્યું!" else "Wi-Fi બંધ કરવામાં આવ્યું!",
                        mapOf("state" to if (enable) "on" else "off")
                    )
                } else {
                    openWifiPanel()
                }
            } catch (_: Exception) {
                openWifiPanel()
            }
        }
        return openWifiPanel()
    }

    @Suppress("DEPRECATION")
    private fun isWifiCurrentlyEnabled(wm: WifiManager): Boolean {
        return try {
            wm.isWifiEnabled
        } catch (_: Exception) {
            false
        }
    }

    private fun openWifiPanel(): String {
        return try {
            activity.runOnUiThread {
                val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    Intent(Settings.Panel.ACTION_WIFI)
                } else {
                    Intent(Settings.ACTION_WIFI_SETTINGS)
                }
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                activity.startActivity(intent)
            }
            jsonResult(
                true,
                "Wi-Fi કંટ્રોલ પેનલ ખોલ્યું (Android 10+ માં OS સુરક્ષા માટે એક ટચથી On/Off કન્ફર્મ કરો).",
                mapOf("openedPanel" to true)
            )
        } catch (e: Exception) {
            jsonResult(false, "Wi-Fi સેટિંગ્સ ખૂલી શક્યા નથી.")
        }
    }

    @JavascriptInterface
    fun controlMobileData(modeRaw: String): String {
        return try {
            activity.runOnUiThread {
                val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY)
                } else {
                    Intent(Settings.ACTION_DATA_ROAMING_SETTINGS)
                }
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                activity.startActivity(intent)
            }
            jsonResult(
                true,
                "Mobile Internet પેનલ ખોલ્યું (Android OS તૃતીય-પક્ષ એપ્સને સીધો SIM Data ટૉગલ કરવા દેતું નથી).",
                mapOf("openedPanel" to true)
            )
        } catch (e: Exception) {
            try {
                activity.runOnUiThread {
                    val fallback = Intent(Settings.ACTION_WIRELESS_SETTINGS)
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    activity.startActivity(fallback)
                }
                jsonResult(true, "Network સેટિંગ્સ ખોલ્યા.", mapOf("openedPanel" to true))
            } catch (_: Exception) {
                jsonResult(false, "ઇન્ટરનેટ સેટિંગ્સ ખૂલી શક્યા નથી.")
            }
        }
    }

    private fun queryLauncherApps(): List<Pair<String, String>> {
        val pm = activity.packageManager
        val mainIntent = Intent(Intent.ACTION_MAIN, null).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }
        val apps = pm.queryIntentActivities(mainIntent, 0)
        val seen = HashSet<String>()
        val result = ArrayList<Pair<String, String>>()
        for (ri in apps) {
            val pkg = ri.activityInfo?.packageName ?: continue
            if (pkg == activity.packageName) continue
            if (!seen.add(pkg)) continue
            val label = ri.loadLabel(pm)?.toString()?.trim() ?: pkg
            result.add(Pair(label, pkg))
        }
        return result
    }

    @JavascriptInterface
    fun getInstalledAppsJson(): String {
        return try {
            val arr = JSONArray()
            for ((label, pkg) in queryLauncherApps().take(150)) {
                val obj = JSONObject()
                obj.put("label", label)
                obj.put("packageName", pkg)
                arr.put(obj)
            }
            arr.toString()
        } catch (_: Exception) {
            "[]"
        }
    }

    @JavascriptInterface
    fun openAppByName(rawAppName: String): String {
        val query = rawAppName.trim().lowercase()
        if (query.isEmpty()) {
            return jsonResult(false, "કઈ એપ ખોલવી છે તેનું નામ બોલો.")
        }

        val aliasKeywords = mapOf(
            "whatsapp" to listOf("whatsapp", "wa business"),
            "wa" to listOf("whatsapp"),
            "youtube" to listOf("youtube"),
            "yt" to listOf("youtube"),
            "instagram" to listOf("instagram"),
            "insta" to listOf("instagram"),
            "camera" to listOf("camera"),
            "settings" to listOf("settings"),
            "setting" to listOf("settings"),
            "chrome" to listOf("chrome", "browser"),
            "browser" to listOf("chrome", "browser"),
            "maps" to listOf("maps"),
            "map" to listOf("maps"),
            "spotify" to listOf("spotify"),
            "phone" to listOf("phone", "dialer", "contacts"),
            "dialer" to listOf("phone", "dialer"),
            "calculator" to listOf("calculator"),
            "calc" to listOf("calculator"),
            "clock" to listOf("clock", "alarm"),
            "alarm" to listOf("clock"),
            "gallery" to listOf("gallery", "photos"),
            "photos" to listOf("photos", "gallery"),
            "messages" to listOf("messages", "messaging"),
            "sms" to listOf("messages"),
            "gmail" to listOf("gmail", "mail"),
            "telegram" to listOf("telegram"),
            "gpay" to listOf("google pay", "gpay", "tez"),
            "google pay" to listOf("google pay", "tez"),
            "phonepe" to listOf("phonepe"),
            "paytm" to listOf("paytm"),
            "play store" to listOf("google play store", "play store"),
            "playstore" to listOf("google play store", "play store")
        )

        val candidates = aliasKeywords[query] ?: listOf(query)
        val installed = queryLauncherApps()

        var bestMatch: Pair<String, String>? = null
        var bestScore = 0

        for ((label, pkg) in installed) {
            val lLower = label.lowercase()
            val pLower = pkg.lowercase()
            for (cand in candidates) {
                val score = when {
                    lLower == cand -> 100
                    lLower.startsWith(cand) -> 80
                    lLower.contains(cand) -> 60
                    cand.contains(lLower) && lLower.length >= 3 -> 50
                    pLower.contains(cand.replace(" ", "")) -> 40
                    else -> 0
                }
                if (score > bestScore) {
                    bestScore = score
                    bestMatch = Pair(label, pkg)
                }
            }
        }

        val target = bestMatch
            ?: return jsonResult(false, "\"$rawAppName\" એપ આ ફોનમાં ઇન્સ્ટોલ થયેલી મળી નથી.")

        return try {
            val launchIntent = activity.packageManager.getLaunchIntentForPackage(target.second)
                ?: return jsonResult(false, "${target.first} લોન્ચ થઈ શકી નહીં.")
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            activity.runOnUiThread {
                activity.startActivity(launchIntent)
            }
            jsonResult(
                true,
                "${target.first} ખોલી રહી છું!",
                mapOf("appLabel" to target.first, "packageName" to target.second)
            )
        } catch (e: Exception) {
            jsonResult(false, "${target.first} ખોલવામાં ભૂલ આવી.")
        }
    }

    private fun sanitizePhone(raw: String): String {
        val trimmed = raw.trim()
        val hasPlus = trimmed.startsWith("+")
        val digits = trimmed.replace(Regex("[^\\d*#]"), "")
        val clean = (if (hasPlus) "+" else "") + digits
        return if (Regex("^[+]?[\\d*#]{3,18}$").matches(clean)) clean else ""
    }

    private fun queryAllContactsInternal(): List<Triple<String, String, String>> {
        if (!hasPermission(Manifest.permission.READ_CONTACTS)) {
            return emptyList()
        }
        val list = ArrayList<Triple<String, String, String>>()
        val seenPhones = HashSet<String>()
        val projection = arrayOf(
            ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
            ContactsContract.CommonDataKinds.Phone.NUMBER
        )
        try {
            activity.contentResolver.query(
                ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                projection,
                null,
                null,
                "${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} ASC"
            )?.use { cursor ->
                val nameIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME)
                val numIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER)
                while (cursor.moveToNext() && list.size < 500) {
                    val name = if (nameIdx >= 0) cursor.getString(nameIdx)?.trim() ?: "" else ""
                    val rawNum = if (numIdx >= 0) cursor.getString(numIdx) ?: "" else ""
                    val clean = sanitizePhone(rawNum)
                    if (name.isNotEmpty() && clean.isNotEmpty() && seenPhones.add(clean)) {
                        list.add(Triple(name, clean, "Phonebook"))
                    }
                }
            }
        } catch (_: Exception) {
        }
        return list
    }

    @JavascriptInterface
    fun getContactsJson(): String {
        val contacts = queryAllContactsInternal()
        val arr = JSONArray()
        for ((name, phone, label) in contacts) {
            val obj = JSONObject()
            obj.put("name", name)
            obj.put("phone", phone)
            obj.put("label", label)
            arr.put(obj)
        }
        return arr.toString()
    }

    @JavascriptInterface
    fun findContactByName(rawQuery: String): String {
        val q = rawQuery.trim().lowercase()
        if (q.isEmpty()) return JSONObject().put("found", false).toString()
        val contacts = queryAllContactsInternal()
        val exact = contacts.firstOrNull { it.first.lowercase() == q }
        val partial = exact ?: contacts.firstOrNull {
            val n = it.first.lowercase()
            n.contains(q) || q.contains(n)
        }
        val tokens = q.split(Regex("[\\s,._-]+")).filter { it.length >= 3 }
        val match = partial ?: if (tokens.isNotEmpty()) {
            contacts.firstOrNull { c ->
                val n = c.first.lowercase()
                tokens.any { t -> n.contains(t) }
            }
        } else null

        val obj = JSONObject()
        if (match != null) {
            obj.put("found", true)
            obj.put("name", match.first)
            obj.put("phone", match.second)
            obj.put("label", match.third)
        } else {
            obj.put("found", false)
        }
        return obj.toString()
    }

    @JavascriptInterface
    fun placeDirectCall(rawPhone: String): String {
        val clean = sanitizePhone(rawPhone)
        if (clean.isEmpty()) {
            return jsonResult(false, "માન્ય ફોન નંબર મળ્યો નથી.")
        }
        return try {
            val canCallDirectly = hasPermission(Manifest.permission.CALL_PHONE)
            val action = if (canCallDirectly) Intent.ACTION_CALL else Intent.ACTION_DIAL
            val callIntent = Intent(action, Uri.parse("tel:$clean")).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            activity.runOnUiThread {
                activity.startActivity(callIntent)
            }
            if (!canCallDirectly) {
                activity.runOnUiThread { activity.requestAllRuntimePermissions() }
            }
            jsonResult(
                true,
                if (canCallDirectly) "$clean પર સીધો કોલ લગાવી રહી છું!" else "ડાયલર ખોલ્યું ($clean)"
            )
        } catch (e: Exception) {
            jsonResult(false, "ફોન કોલ લગાવી શકાયો નથી: ${e.message ?: "Error"}")
        }
    }

    @JavascriptInterface
    fun answerIncomingCall(): String {
        if (!hasPermission(Manifest.permission.ANSWER_PHONE_CALLS)) {
            activity.runOnUiThread { activity.requestAllRuntimePermissions() }
            return jsonResult(
                false,
                "Incoming call answer કરવા માટે ANSWER_PHONE_CALLS પરવાનગી આપો.",
                mapOf("permissionMissing" to true)
            )
        }
        return try {
            val tm = activity.getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
                ?: return jsonResult(false, "TelecomManager ઉપલબ્ધ નથી.")
            @Suppress("DEPRECATION")
            tm.acceptRingingCall()
            jsonResult(true, "કોલ Answer કરી દીધો!")
        } catch (e: Exception) {
            jsonResult(false, "કોલ Answer થઈ શક્યો નથી: ${e.message ?: "Error"}")
        }
    }

    @JavascriptInterface
    fun rejectIncomingCall(): String {
        if (!hasPermission(Manifest.permission.ANSWER_PHONE_CALLS)) {
            activity.runOnUiThread { activity.requestAllRuntimePermissions() }
            return jsonResult(
                false,
                "Incoming call cut કરવા માટે ANSWER_PHONE_CALLS પરવાનગી આપો.",
                mapOf("permissionMissing" to true)
            )
        }
        return try {
            val tm = activity.getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
                ?: return jsonResult(false, "TelecomManager ઉપલબ્ધ નથી.")
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                @Suppress("DEPRECATION")
                val ended = tm.endCall()
                if (ended) {
                    jsonResult(true, "કોલ Cut કરી દીધો!")
                } else {
                    jsonResult(false, "કોઈ સક્રિય SIM કોલ મળ્યો નથી.")
                }
            } else {
                jsonResult(false, "Call Cut ફીચર માટે Android 9+ જરૂરી છે.")
            }
        } catch (e: Exception) {
            jsonResult(false, "કોલ Cut થઈ શક્યો નથી: ${e.message ?: "Error"}")
        }
    }
}
