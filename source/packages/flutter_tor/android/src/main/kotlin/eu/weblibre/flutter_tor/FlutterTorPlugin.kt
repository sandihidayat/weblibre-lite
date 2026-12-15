// WebLibre Lite changelog
// v0.4.0 (stage 1): Tor and IPtProxy removed. This is a stub that keeps the
// Pigeon channels alive so the Dart side still compiles. Starting Tor or a
// pluggable transport always fails, status is always "not running".
package eu.weblibre.flutter_tor

import eu.weblibre.flutter_tor.generated.IPtProxyController
import eu.weblibre.flutter_tor.generated.TorApi
import eu.weblibre.flutter_tor.generated.TorComponentVersions
import eu.weblibre.flutter_tor.generated.TorConfiguration
import eu.weblibre.flutter_tor.generated.TorStatus
import eu.weblibre.flutter_tor.generated.TransportType
import io.flutter.embedding.engine.plugins.FlutterPlugin

class FlutterTorPlugin : FlutterPlugin, TorApi, IPtProxyController {

    private var logStreamHandler: LogStreamHandler? = null

    override fun onAttachedToEngine(flutterPluginBinding: FlutterPlugin.FlutterPluginBinding) {
        logStreamHandler = LogStreamHandler().also {
            it.register(flutterPluginBinding.binaryMessenger)
        }
        TorApi.setUp(flutterPluginBinding.binaryMessenger, this)
        IPtProxyController.setUp(flutterPluginBinding.binaryMessenger, this)
    }

    override fun onDetachedFromEngine(binding: FlutterPlugin.FlutterPluginBinding) {
        TorApi.setUp(binding.binaryMessenger, null)
        IPtProxyController.setUp(binding.binaryMessenger, null)
        logStreamHandler = null
    }

    override suspend fun startTor(config: TorConfiguration): Long =
        throw UnsupportedOperationException("Tor is not included in WebLibre Lite")

    override suspend fun stopTor() {}

    override fun getStatus(): TorStatus = TorStatus(isRunning = false, socksPort = null, bootstrapProgress = 0)

    override fun requestNewIdentity() {
        throw UnsupportedOperationException("Tor is not included in WebLibre Lite")
    }

    override fun getComponentVersions(): TorComponentVersions = TorComponentVersions(tor = "")

    override fun start(proxyType: TransportType, proxy: String): Long =
        throw UnsupportedOperationException("Pluggable transports are not included in WebLibre Lite")

    override fun stop(proxyType: TransportType) {}
}
