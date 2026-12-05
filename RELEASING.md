# Release checklist

The package is intended for public npm distribution. Publishing is a separate,
manual maintainer action; CI does not publish packages.

Before the first release:

- Confirm the npm organization and publishing permissions for
  `@maistechtecnologia/expo-sunmi-printer`.
- Confirm the version and CHANGELOG describe the actual release.
- Run `npm ci`, lint, typecheck, tests, and build.
- Run `npm pack --dry-run` and inspect every included file. Ensure native Android
  sources, the Expo module configuration, JavaScript, declarations, license, and
  documentation are present, with no secrets, logs, keys, or example build output.
- Run `npm pack`, install the resulting tarball in a separate Expo application,
  rebuild Android, and verify module autolinking and printing on real hardware.
- Recheck built-in printing, error reporting, and Bluetooth printing; record the
  device and runtime versions. Unit tests do not replace these checks.
- Confirm README compatibility claims match those tests.
- Check third-party dependencies and required license notices in distributed
  artifacts, including the SUNMI SDK.

When the maintainer decides to publish, use the public scoped-package access
setting in package.json, verify the published package can be installed in a clean
app, and tag the exact released commit. Update both READMEs to remove the
unpublished-package notice only after npm availability is confirmed.
