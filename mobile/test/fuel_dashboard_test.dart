import 'package:flutter_test/flutter_test.dart';
import 'package:fuelsense_mobile/main.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('shows setup guidance when the API URL is not configured', (
    tester,
  ) async {
    await tester.pumpWidget(const FuelSenseApp());

    expect(
      find.text(
        'Set API_BASE_URL when building the app to connect to the FuelSense API.',
      ),
      findsOneWidget,
    );
    expect(find.text('Get my refueling plan'), findsOneWidget);
    expect(
      tester.widget<FilledButton>(find.byType(FilledButton)).onPressed,
      isNull,
    );
  });
}
