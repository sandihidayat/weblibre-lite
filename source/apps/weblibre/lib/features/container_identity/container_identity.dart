// WebLibre Lite changelog
// v0.5.1: ContainerIdentityListScreen (Settings entry point).
// v0.5.0: new. Per-container identity: data model, MethodChannel repository
// (talks to IdentityFeature.kt) and the settings screen. Hand-written on
// purpose: no code generation, no l10n keys, plain strings.
import 'dart:convert';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_hooks/flutter_hooks.dart';
import 'package:hooks_riverpod/hooks_riverpod.dart';
import 'package:weblibre/features/geckoview/features/tabs/domain/providers.dart';

const _channel = MethodChannel('eu.esha/identity');

/// One country bundle: timezone, language and geolocation that belong together.
class CountryBundle {
  const CountryBundle(
    this.name,
    this.tz,
    this.langs,
    this.lat,
    this.lon,
  );

  final String name;
  final String tz;
  final List<String> langs;
  final double lat;
  final double lon;

  String get acceptLanguage {
    final parts = <String>[];
    for (var i = 0; i < langs.length; i++) {
      final q = (1 - i * 0.1).clamp(0.1, 1.0);
      parts.add(i == 0 ? langs[i] : '${langs[i]};q=${q.toStringAsFixed(1)}');
    }
    return parts.join(',');
  }
}

const countryBundles = <CountryBundle>[
  CountryBundle('Japan', 'Asia/Tokyo', ['ja-JP', 'ja', 'en-US'], 35.6762, 139.6503),
  CountryBundle('Indonesia', 'Asia/Jakarta', ['id-ID', 'id', 'en-US'], -6.2088, 106.8456),
  CountryBundle('Singapore', 'Asia/Singapore', ['en-SG', 'en', 'zh-SG'], 1.3521, 103.8198),
  CountryBundle('United States (New York)', 'America/New_York', ['en-US', 'en'], 40.7128, -74.006),
  CountryBundle('United Kingdom', 'Europe/London', ['en-GB', 'en'], 51.5072, -0.1276),
  CountryBundle('Germany', 'Europe/Berlin', ['de-DE', 'de', 'en-US'], 52.52, 13.405),
];

class ContainerIdentity {
  ContainerIdentity({
    this.enabled = true,
    this.country,
    this.useGeolocation = false,
    this.webrtc = 'default',
    this.ua,
    this.seed,
  });

  bool enabled;
  String? country;
  bool useGeolocation;

  /// 'default', 'relay' (no local or server-reflexive candidates) or 'off'.
  String webrtc;

  /// Optional user agent override. Must match the engine to stay unremarkable.
  String? ua;
  int? seed;

  CountryBundle? get bundle {
    for (final b in countryBundles) {
      if (b.name == country) return b;
    }
    return null;
  }

  Map<String, Object?> toJson() {
    final b = bundle;
    return {
      'enabled': enabled,
      'country': country,
      'useGeolocation': useGeolocation,
      'webrtc': webrtc,
      'seed': seed,
      if (ua != null && ua!.isNotEmpty) 'ua': ua,
      if (b != null) ...{
        'tz': b.tz,
        'langs': b.langs,
        'acceptLanguage': b.acceptLanguage,
        if (useGeolocation) 'geo': {'lat': b.lat, 'lon': b.lon, 'acc': 50},
      },
    };
  }

  factory ContainerIdentity.fromJson(Map<String, dynamic> json) {
    return ContainerIdentity(
      enabled: json['enabled'] as bool? ?? true,
      country: json['country'] as String?,
      useGeolocation: json['useGeolocation'] as bool? ?? false,
      webrtc: json['webrtc'] as String? ?? 'default',
      ua: json['ua'] as String?,
      seed: (json['seed'] as num?)?.toInt(),
    );
  }
}

class ContainerIdentityRepository {
  const ContainerIdentityRepository();

  Future<ContainerIdentity?> get(String contextId) async {
    final raw = await _channel.invokeMethod<String>('getAll');
    if (raw == null) return null;
    final all = jsonDecode(raw) as Map<String, dynamic>;
    final one = all[contextId];
    return one is Map<String, dynamic> ? ContainerIdentity.fromJson(one) : null;
  }

  Future<void> set(String contextId, ContainerIdentity identity) {
    return _channel.invokeMethod<void>('set', {
      'contextId': contextId,
      'identity': jsonEncode(identity.toJson()),
    });
  }

  Future<void> reset(String contextId) {
    return _channel.invokeMethod<void>('delete', {'contextId': contextId});
  }

  Future<void> copy({required String from, required String to}) {
    return _channel.invokeMethod<void>('copy', {'from': from, 'to': to});
  }
}

int newSeed() => Random.secure().nextInt(0x7fffffff) + 1;

class ContainerIdentityScreen extends HookWidget {
  const ContainerIdentityScreen({
    super.key,
    required this.contextId,
    required this.containerName,
  });

  final String contextId;
  final String containerName;

  @override
  Widget build(BuildContext context) {
    const repo = ContainerIdentityRepository();
    final identity = useState<ContainerIdentity?>(null);
    final error = useState<String?>(null);
    final uaController = useTextEditingController();

    useEffect(() {
      () async {
        try {
          final stored = await repo.get(contextId);
          final value = stored ?? ContainerIdentity(seed: newSeed());
          value.seed ??= newSeed();
          uaController.text = value.ua ?? '';
          identity.value = value;
        } on PlatformException catch (e) {
          error.value = e.message ?? e.code;
        }
      }();
      return null;
    }, [contextId]);

    Future<void> save(ContainerIdentity next) async {
      identity.value = next;
      try {
        await repo.set(contextId, next);
      } on PlatformException catch (e) {
        error.value = e.message ?? e.code;
      }
    }

    final current = identity.value;

    return Scaffold(
      appBar: AppBar(title: Text('Identity: $containerName')),
      body: current == null
          ? Center(
              child: error.value == null
                  ? const CircularProgressIndicator()
                  : Text(error.value!),
            )
          : ListView(
              children: [
                SwitchListTile.adaptive(
                  title: const Text('Use identity in this container'),
                  subtitle: const Text(
                    'Off keeps the real values. Settings below are kept.',
                  ),
                  value: current.enabled,
                  onChanged: (v) =>
                      save(ContainerIdentity.fromJson(current.toJson())..enabled = v),
                ),
                const Divider(height: 1),
                ListTile(
                  title: const Text('Country bundle'),
                  subtitle: Text(
                    current.bundle == null
                        ? 'Real timezone and language'
                        : '${current.bundle!.name}: ${current.bundle!.tz}, '
                              '${current.bundle!.langs.first}',
                  ),
                  trailing: DropdownButton<String?>(
                    value: current.country,
                    hint: const Text('None'),
                    items: [
                      const DropdownMenuItem<String?>(
                        value: null,
                        child: Text('None'),
                      ),
                      for (final b in countryBundles)
                        DropdownMenuItem<String?>(
                          value: b.name,
                          child: Text(b.name),
                        ),
                    ],
                    onChanged: (v) => save(
                      ContainerIdentity.fromJson(current.toJson())
                        ..country = v
                        ..useGeolocation = v == null ? false : current.useGeolocation,
                    ),
                  ),
                ),
                SwitchListTile.adaptive(
                  title: const Text('Report a location in that country'),
                  subtitle: const Text(
                    'Sites that ask for location get the bundle city. '
                    'The permission prompt still applies.',
                  ),
                  value: current.useGeolocation,
                  onChanged: current.bundle == null
                      ? null
                      : (v) => save(
                            ContainerIdentity.fromJson(current.toJson())
                              ..useGeolocation = v,
                          ),
                ),
                ListTile(
                  title: const Text('WebRTC'),
                  subtitle: const Text(
                    'Relay only hides local and public addresses from pages.',
                  ),
                  trailing: DropdownButton<String>(
                    value: current.webrtc,
                    items: const [
                      DropdownMenuItem(value: 'default', child: Text('Default')),
                      DropdownMenuItem(value: 'relay', child: Text('Relay only')),
                      DropdownMenuItem(value: 'off', child: Text('Off')),
                    ],
                    onChanged: (v) => save(
                      ContainerIdentity.fromJson(current.toJson())
                        ..webrtc = v ?? 'default',
                    ),
                  ),
                ),
                ListTile(
                  title: const Text('Fingerprint seed'),
                  subtitle: Text('Canvas and audio noise seed: ${current.seed}'),
                  trailing: TextButton(
                    onPressed: () => save(
                      ContainerIdentity.fromJson(current.toJson())..seed = newSeed(),
                    ),
                    child: const Text('Reset'),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                  child: TextField(
                    controller: uaController,
                    decoration: const InputDecoration(
                      labelText: 'User agent override (advanced)',
                      helperText:
                          'Leave empty unless you know the exact engine version.',
                    ),
                    onSubmitted: (text) => save(
                      ContainerIdentity.fromJson(current.toJson())
                        ..ua = text.trim().isEmpty ? null : text.trim(),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                ListTile(
                  leading: const Icon(Icons.restart_alt),
                  title: const Text('Reset identity'),
                  onTap: () async {
                    await repo.reset(contextId);
                    final fresh = ContainerIdentity(seed: newSeed());
                    uaController.text = '';
                    await save(fresh);
                  },
                ),
              ],
            ),
    );
  }
}

/// Settings entry point: every container that has its own identity scope.
class ContainerIdentityListScreen extends ConsumerWidget {
  const ContainerIdentityListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final containers = ref.watch(watchContainersProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Container identity')),
      body: containers.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('$e')),
        data: (list) {
          if (list.isEmpty) {
            return const Center(child: Text('No containers yet.'));
          }
          return ListView(
            children: [
              for (final c in list)
                ListTile(
                  leading: Icon(Icons.circle, color: c.color),
                  title: Text(c.name ?? 'Container'),
                  subtitle: Text(
                    c.metadata.contextualIdentity == null
                        ? 'Needs cookie isolation (container settings)'
                        : 'Timezone, language, WebRTC, fingerprint',
                  ),
                  trailing: const Icon(Icons.chevron_right),
                  enabled: c.metadata.contextualIdentity != null,
                  onTap: () => Navigator.of(context).push<void>(
                    MaterialPageRoute<void>(
                      builder: (_) => ContainerIdentityScreen(
                        contextId: c.metadata.contextualIdentity!,
                        containerName: c.name ?? 'Container',
                      ),
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}
