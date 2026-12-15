/*
 * WebLibre Lite changelog
 * v0.5.0: new. Per-container identity: stores one JSON identity per container
 * id in SharedPreferences, serves it to Dart over a hand-written MethodChannel
 * (no Pigeon), and pushes the whole set to the built-in identity extension.
 *
 * Licensed under the same terms as the rest of this package.
 */
package eu.weblibre.flutter_mozilla_components.feature

import android.content.Context
import io.flutter.plugin.common.BinaryMessenger
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel
import mozilla.components.concept.engine.webextension.MessageHandler
import mozilla.components.concept.engine.webextension.Port
import mozilla.components.concept.engine.webextension.WebExtensionRuntime
import mozilla.components.support.base.log.logger.Logger
import mozilla.components.support.webextensions.BuiltInWebExtensionController
import org.json.JSONObject

object IdentityFeature {
    private val logger = Logger("identity")

    private const val EXTENSION_ID = "identity@esha.eu"
    private const val EXTENSION_URL = "resource://android/assets/extensions/identity/"
    private const val MESSAGING_ID = "eshaIdentity"
    private const val CHANNEL = "eu.esha/identity"
    private const val PREFS = "esha_identity"
    private const val KEY = "identities"

    private var appContext: Context? = null

    private val extensionController = BuiltInWebExtensionController(
        EXTENSION_ID,
        EXTENSION_URL,
        MESSAGING_ID,
    )

    /** The identities as one JSON object keyed by container id. */
    @Synchronized
    private fun load(): JSONObject {
        val raw = appContext
            ?.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            ?.getString(KEY, null)
        return try {
            if (raw == null) JSONObject() else JSONObject(raw)
        } catch (e: Exception) {
            logger.error("Stored identities are unreadable, starting empty", e)
            JSONObject()
        }
    }

    @Synchronized
    private fun save(all: JSONObject) {
        appContext
            ?.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            ?.edit()
            ?.putString(KEY, all.toString())
            ?.apply()
        push(all)
    }

    private fun push(all: JSONObject) {
        val message = JSONObject()
        message.put("action", "setAll")
        message.put("args", JSONObject().put("identities", all))
        try {
            extensionController.sendBackgroundMessage(message)
        } catch (e: Exception) {
            // Not connected yet: onPortConnected pushes the stored set.
            logger.debug("identity push skipped: ${e.message}")
        }
    }

    private class Handler : MessageHandler {
        override fun onPortConnected(port: Port) {
            push(load())
        }

        override fun onPortMessage(message: Any, port: Port) = Unit
    }

    /** Called from the plugin's onAttachedToEngine. */
    fun attachChannel(messenger: BinaryMessenger, context: Context) {
        appContext = context.applicationContext
        MethodChannel(messenger, CHANNEL).setMethodCallHandler { call, result ->
            onMethodCall(call, result)
        }
    }

    private fun onMethodCall(call: MethodCall, result: MethodChannel.Result) {
        try {
            when (call.method) {
                "getAll" -> result.success(load().toString())

                "set" -> {
                    val id = call.argument<String>("contextId")
                    val json = call.argument<String>("identity")
                    if (id.isNullOrEmpty() || json == null) {
                        result.error("invalid_argument", "contextId and identity are required", null)
                        return
                    }
                    val all = load()
                    all.put(id, JSONObject(json))
                    save(all)
                    result.success(null)
                }

                "delete" -> {
                    val id = call.argument<String>("contextId")
                    if (id.isNullOrEmpty()) {
                        result.error("invalid_argument", "contextId is required", null)
                        return
                    }
                    val all = load()
                    all.remove(id)
                    save(all)
                    result.success(null)
                }

                "copy" -> {
                    val from = call.argument<String>("from")
                    val to = call.argument<String>("to")
                    if (from.isNullOrEmpty() || to.isNullOrEmpty()) {
                        result.error("invalid_argument", "from and to are required", null)
                        return
                    }
                    val all = load()
                    val source = all.optJSONObject(from)
                    if (source != null) {
                        // A copy gets its own fingerprint seed: two accounts that
                        // share one seed share one canvas and audio fingerprint.
                        val clone = JSONObject(source.toString())
                        clone.put("seed", (System.nanoTime() and 0x7fffffffL).toInt())
                        all.put(to, clone)
                        save(all)
                    }
                    result.success(null)
                }

                else -> result.notImplemented()
            }
        } catch (e: Exception) {
            result.error("identity_failed", e.message, null)
        }
    }

    /** Installs the extension; called where the other built-in ones are. */
    fun install(runtime: WebExtensionRuntime) {
        extensionController.registerBackgroundMessageHandler(Handler())
        BuiltInExtensionInstalls.install(
            EXTENSION_ID,
            extensionController,
            runtime,
            onSuccess = { logger.debug("Installed identity webextension: ${it.id}") },
            onError = { logger.error("Failed to install identity webextension: ", it) },
        )
    }
}
