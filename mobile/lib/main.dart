import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';

const apiBaseUrl = String.fromEnvironment('API_BASE_URL');

void main() {
  runApp(const FuelSenseApp());
}

class FuelSenseApp extends StatelessWidget {
  const FuelSenseApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'FuelSense',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF176B58),
          brightness: Brightness.light,
        ),
        useMaterial3: true,
      ),
      home: const FuelDashboard(),
    );
  }
}

class FuelForecast {
  const FuelForecast({
    required this.fuelType,
    required this.adjustmentDate,
    required this.currentPrice,
    required this.predictedPrice,
    required this.source,
  });

  final String fuelType;
  final String adjustmentDate;
  final double currentPrice;
  final double predictedPrice;
  final String source;

  factory FuelForecast.fromJson(Map<String, dynamic> json) => FuelForecast(
        fuelType: json['fuel_type'] as String,
        adjustmentDate: json['adjustment_date'] as String,
        currentPrice: double.parse(json['current_price_per_liter'].toString()),
        predictedPrice:
            double.parse(json['predicted_price_per_liter'].toString()),
        source: json['source'] as String,
      );
}

class FuelApi {
  FuelApi(this.baseUrl);

  final String baseUrl;

  Future<List<FuelForecast>> forecasts() async {
    final response = await http.get(Uri.parse('$baseUrl/api/v1/forecasts'));
    if (response.statusCode != 200) {
      throw Exception('Forecast request failed (${response.statusCode})');
    }
    final body = jsonDecode(response.body) as Map<String, dynamic>;
    return (body['forecasts'] as List<dynamic>)
        .map((item) => FuelForecast.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<Map<String, dynamic>> guidance({
    required String fuelType,
    required double availableLiters,
    required double tankCapacityLiters,
    required double dailyUseLiters,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/api/v1/guidance'),
      headers: {'content-type': 'application/json'},
      body: jsonEncode({
        'fuel_type': fuelType,
        'available_liters': availableLiters,
        'tank_capacity_liters': tankCapacityLiters,
        'daily_use_liters': dailyUseLiters,
      }),
    );
    final body = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode != 200) {
      throw Exception(body['error'] ?? 'Guidance request failed');
    }
    return body;
  }
}

class FuelDashboard extends StatefulWidget {
  const FuelDashboard({super.key});

  @override
  State<FuelDashboard> createState() => _FuelDashboardState();
}

class _FuelDashboardState extends State<FuelDashboard> {
  final _availableController = TextEditingController(text: '30');
  final _capacityController = TextEditingController(text: '80');
  final _dailyUseController = TextEditingController(text: '12');
  String _fuelType = 'diesel';
  Future<List<FuelForecast>>? _forecastRequest;
  String? _guidance;

  FuelApi? get _api =>
      apiBaseUrl.isEmpty ? null : FuelApi(apiBaseUrl.replaceAll(RegExp(r'/$'), ''));

  @override
  void initState() {
    super.initState();
    _loadForecasts();
  }

  void _loadForecasts() {
    final api = _api;
    if (api != null) {
      _forecastRequest = api.forecasts();
    }
  }

  Future<void> _getGuidance() async {
    final api = _api;
    if (api == null) return;
    setState(() => _guidance = 'Loading refueling guidance…');
    try {
      final result = await api.guidance(
        fuelType: _fuelType,
        availableLiters: double.parse(_availableController.text),
        tankCapacityLiters: double.parse(_capacityController.text),
        dailyUseLiters: double.parse(_dailyUseController.text),
      );
      if (!mounted) return;
      final action = (result['action'] as String).replaceAll('_', ' ');
      final liters = result['recommendedLiters'] as num;
      setState(() {
        _guidance =
            'Recommendation: $action · ${liters.toStringAsFixed(1)} L before ${result['adjustment_date']}';
      });
    } catch (error) {
      if (!mounted) return;
      setState(() => _guidance = error.toString().replaceFirst('Exception: ', ''));
    }
  }

  @override
  void dispose() {
    _availableController.dispose();
    _capacityController.dispose();
    _dailyUseController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final apiConfigured = _api != null;
    return Scaffold(
      appBar: AppBar(
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('FuelSense'),
            Text(
              'Davao City · Weekly fuel outlook',
              style: TextStyle(fontSize: 12),
            ),
          ],
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            'Plan your next refuel',
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          const SizedBox(height: 8),
          const Text(
            'Localized price forecasts and practical guidance for your vehicle.',
          ),
          const SizedBox(height: 20),
          if (!apiConfigured)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Text(
                  'Set API_BASE_URL when building the app to connect to the FuelSense API.',
                ),
              ),
            )
          else
            FutureBuilder<List<FuelForecast>>(
              future: _forecastRequest,
              builder: (context, snapshot) {
                if (snapshot.hasError) {
                  return Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Text('Forecasts unavailable: ${snapshot.error}'),
                    ),
                  );
                }
                if (!snapshot.hasData) {
                  return const Card(
                    child: Padding(
                      padding: EdgeInsets.all(16),
                      child: Center(child: CircularProgressIndicator()),
                    ),
                  );
                }
                final forecasts = snapshot.data!;
                if (forecasts.isEmpty) {
                  return const Card(
                    child: Padding(
                      padding: EdgeInsets.all(16),
                      child: Text(
                        'No verified Davao City forecasts have been published yet.',
                      ),
                    ),
                  );
                }
                return Column(
                  children: forecasts
                      .map(
                        (forecast) => Card(
                          child: ListTile(
                            title: Text(forecast.fuelType.toUpperCase()),
                            subtitle: Text(
                              'Adjustment ${forecast.adjustmentDate} · ${forecast.source}',
                            ),
                            trailing: Text(
                              '₱${forecast.predictedPrice.toStringAsFixed(2)}/L',
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                          ),
                        ),
                      )
                      .toList(),
                );
              },
            ),
          const SizedBox(height: 20),
          Text('Your fuel use', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            initialValue: _fuelType,
            decoration: const InputDecoration(labelText: 'Fuel type'),
            items: const [
              DropdownMenuItem(value: 'diesel', child: Text('Diesel')),
              DropdownMenuItem(value: 'gasoline', child: Text('Gasoline')),
            ],
            onChanged: (value) => setState(() => _fuelType = value ?? 'diesel'),
          ),
          const SizedBox(height: 12),
          _numberField(_availableController, 'Fuel currently available (L)'),
          const SizedBox(height: 12),
          _numberField(_capacityController, 'Tank capacity (L)'),
          const SizedBox(height: 12),
          _numberField(_dailyUseController, 'Average daily use (L)'),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: apiConfigured ? _getGuidance : null,
            child: const Text('Get my refueling plan'),
          ),
          if (_guidance != null) ...[
            const SizedBox(height: 12),
            Text(_guidance!),
          ],
          const SizedBox(height: 16),
          const Text(
            'Guidance is based on the latest published forecast and the fuel-use values you enter. '
            'Your inputs are not stored.',
            style: TextStyle(fontSize: 12),
          ),
        ],
      ),
    );
  }

  Widget _numberField(TextEditingController controller, String label) {
    return TextField(
      controller: controller,
      keyboardType: const TextInputType.numberWithOptions(decimal: true),
      decoration: InputDecoration(labelText: label),
    );
  }
}
