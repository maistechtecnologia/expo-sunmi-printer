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

## npm organization and first publication

The intended package is `@maistechtecnologia/expo-sunmi-printer`, version `0.1.0`,
published publicly to `https://registry.npmjs.org/`.
The GitHub organization and npm organization have separate membership settings.

1. Sign in at https://www.npmjs.com/ and confirm that the `maistechtecnologia`
   organization exists and that your npm account has permission to publish under
   its scope. An organization owner can manage membership and team permissions.
2. Authenticate the CLI with `npm login --registry=https://registry.npmjs.org/`.
   Complete the browser login and any required two-factor authentication locally;
   never commit npm tokens or paste them into issues.
3. Check the active account and organization access:

   ```sh
   npm whoami --registry=https://registry.npmjs.org/
   npm org ls maistechtecnologia --registry=https://registry.npmjs.org/
   ```

   A `403` means these credentials cannot perform that organization query; it does
   not prove publishing access. Resolve account, membership, or credential scope
   with an organization owner before publishing.
4. Complete the checks above and preview the publish operation:

   ```sh
   npm publish --dry-run --access public --registry=https://registry.npmjs.org/
   ```

   Dry run checks packaging; it does not verify publishing authorization or upload
   the package. Inspect the output before proceeding.
5. When publication is explicitly approved, run:

   ```sh
   npm publish --access public --registry=https://registry.npmjs.org/
   npm view @maistechtecnologia/expo-sunmi-printer@0.1.0 version dist.tarball --registry=https://registry.npmjs.org/
   ```

   Follow npm's authentication prompts. Do not store an OTP in scripts. Verify a
   clean Expo application can install the published version, then create the
   `v0.1.0` Git tag on the exact published commit and push it.

Official reference: https://docs.npmjs.com/creating-and-publishing-an-organization-scoped-package/
