# Contributing

Thank you for helping improve expo-sunmi-printer. Bug reports, documentation fixes,
printer compatibility reports, and pull requests are welcome.

## Set up

Use Node.js 22 and npm. Fork the repository, clone your fork, and create a branch.

```sh
npm ci
npm run build
npm run lint
npm run typecheck
npm test -- --runInBand
```

To run the Android example, build the library first, then:

```sh
cd example
npm install
npx expo run:android
```

You need an Android development environment and a physical printer to validate
printing. Expo Go cannot load this native module. The example uses the library
from `file:..`; rebuild the library after TypeScript changes and rebuild the
Android app after native changes.

## Scope and compatibility

The library supports Android, built-in SUNMI printers, and paired Bluetooth
Classic SPP ESC/POS printers. See the README for tested devices and limitations.
The current development baseline is Expo SDK 58 / React Native 0.88; other
versions are not yet verified. A successful JavaScript test does not establish
hardware compatibility.

Preserve existing receipt formats and API behavior. Discuss breaking changes and
new printer transports in an issue before implementing them. Add meaningful tests
for behavior changes; report which hardware paths you could and could not test.

## Pull requests

- Keep each PR focused and describe the problem and resulting behavior.
- Write public API documentation and commit messages in English. Update both
  READMEs when user-facing behavior changes; ask for translation help if needed.
- Run lint, typecheck, tests, build, and `npm pack --dry-run`.
- For native or printing changes, include device model, Android version, printer
  service version, transport, paper width, and observed output. Never claim a
  device was tested unless someone actually tested it.
- Do not include logs containing credentials, customer receipts, payment data,
  device identifiers, generated APKs, or signing keys.
- Use descriptive commits such as `fix: handle an empty printer list`.

Contributions are distributed under the repository's MIT license.
Please be respectful, provide reproducible reports, and keep feedback focused on
technical decisions. Maintainers review contributions as time permits.

## Reporting bugs

Search existing issues first. Include a minimal reproduction, package and Expo
versions, expected and actual results, and sanitized logs. For compatibility
reports, include the tested device and printed features rather than assuming all
printers from a vendor behave alike.

For suspected security vulnerabilities, use the repository's **Security → Report
a vulnerability** option if available. Do not post exploit details or secrets in
public issues. If private reporting is unavailable, open an issue requesting a
private contact without disclosing the vulnerability.
