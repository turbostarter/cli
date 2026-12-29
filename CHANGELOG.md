# @turbostarter/cli

## 1.12.0

### Minor Changes

- [#37](https://github.com/turbostarter/cli/pull/37) [`445ed03`](https://github.com/turbostarter/cli/commit/445ed03b03f654a8df7a315f6eb6edd7b32f0039) Thanks [@Bartek532](https://github.com/Bartek532)! - Add Creem to the web billing providers

## 1.11.0

### Minor Changes

- [#36](https://github.com/turbostarter/cli/pull/36) [`97b3dfc`](https://github.com/turbostarter/cli/commit/97b3dfc501f2f763625b4d4141f40f81a6baaa9b) Thanks [@Bartek532](https://github.com/Bartek532)! - Add Autumn as a web billing provider for Core Kit projects

## 1.10.3

### Patch Changes

- [#34](https://github.com/turbostarter/cli/pull/34) [`74b2450`](https://github.com/turbostarter/cli/commit/74b2450ec1eee0e37909391c0382f86d666cc825) Thanks [@Bartek532](https://github.com/Bartek532)! - Configure Edge Kit through `cloudflare.config.ts` (the `cf` CLI replaced Wrangler).

## 1.10.2

### Patch Changes

- [#32](https://github.com/turbostarter/cli/pull/32) [`2c086c6`](https://github.com/turbostarter/cli/commit/2c086c6bebef63aa44de0f8299e18fb3bd2b8a05) Thanks [@Bartek532](https://github.com/Bartek532)! - Remove Lemon Squeezy from the web billing providers, since the core kit no longer ships it

## 1.10.1

### Patch Changes

- [#30](https://github.com/turbostarter/cli/pull/30) [`e62d945`](https://github.com/turbostarter/cli/commit/e62d9455e3f8dc4b7fbfd8c6934cc6d9254912b3) Thanks [@Bartek532](https://github.com/Bartek532)! - Run service setup with `turbo run setup` so newer turbo versions don't treat `setup` as a built-in command that rejects `--filter`

## 1.10.0

### Minor Changes

- [#28](https://github.com/turbostarter/cli/pull/28) [`c27be05`](https://github.com/turbostarter/cli/commit/c27be059b32c6190f316052ad3d0c96e978e718b) Thanks [@Bartek532](https://github.com/Bartek532)! - Let AI Kit projects choose their chat model gateway (Vercel AI Gateway, Neon AI Gateway or OpenRouter), prompt only for that gateway's credentials and switch the gateway exports in the generated project.

## 1.9.2

### Patch Changes

- [#24](https://github.com/turbostarter/cli/pull/24) [`c2b20b4`](https://github.com/turbostarter/cli/commit/c2b20b4f7db256ca42b2a140f05d65da6ab057e3) Thanks [@Bartek532](https://github.com/Bartek532)! - Improve project setup by writing all configured Core provider environment values, reporting template JSON shape drift without stopping bootstrap, and preserving comments when updating Edge Wrangler JSONC.

## 1.9.1

### Patch Changes

- [#25](https://github.com/turbostarter/cli/pull/25) [`8c28ef3`](https://github.com/turbostarter/cli/commit/8c28ef3f5aa71b3cd2a86ed72d9c7125e7583875) Thanks [@Bartek532](https://github.com/Bartek532)! - Correct the published license metadata and package entry point.

## 1.9.0

### Minor Changes

- [#18](https://github.com/turbostarter/cli/pull/18) [`675e5b0`](https://github.com/turbostarter/cli/commit/675e5b096f4565ef71a56b9fa8a48a2d9a01f19b) Thanks [@Bartek532](https://github.com/Bartek532)! - Add AI Kit and Edge Kit project creation to the `new` command, with kit-specific local setup and upstream updates.

## 1.8.0

### Minor Changes

- [`b91365c`](https://github.com/turbostarter/cli/commit/b91365c8e28d93211054e083e5932b5d1c46f4d1) Thanks [@Bartek532](https://github.com/Bartek532)! - Add feature flags provider configuration (In Memory, PostHog, GrowthBook) to the `new` project bootstrap flow, including env setup and removing unused flags packages when mobile or extension apps are not selected. Also remove the unused `react-native-ios-utilities` pnpm patch when mobile is not selected so install succeeds.

## 1.7.0

### Minor Changes

- [`47588f0`](https://github.com/turbostarter/cli/commit/47588f07c4a21305cd0aa5d5b82645c5529c9c6f) Thanks [@Bartek532](https://github.com/Bartek532)! - Add product upsell prompts for Core, AI, and OpenClaw kits, restructure product config, and update dependencies (pnpm 11 with minimum release age).

## 1.6.0

### Minor Changes

- [`ad4d330`](https://github.com/turbostarter/cli/commit/ad4d330eac25dcee2be075757e0457087598689f) Thanks [@Bartek532](https://github.com/Bartek532)! - Add Mailgun as an email provider option and remove app-specific CI workflows when mobile or extension is not selected during project setup.

## 1.5.0

### Minor Changes

- [`97fc656`](https://github.com/turbostarter/cli/commit/97fc6566770c631f90b6390a75ae5a6640c79a78) Thanks [@Bartek532](https://github.com/Bartek532)! - Improve `new` command setup with product name configuration, shared environment prefill across provider prompts, and Dodo Payments as a web billing provider option.

## 1.4.0

### Minor Changes

- [`2e8dd67`](https://github.com/turbostarter/cli/commit/2e8dd67e4bc7ebebc8d01ebead966150d96885a3) Thanks [@Bartek532](https://github.com/Bartek532)! - feat: add project management commands

## 1.3.2

### Patch Changes

- [`99814e0`](https://github.com/turbostarter/cli/commit/99814e07bf5192878bef8e389edbc002bdbf0ca8) Thanks [@Bartek532](https://github.com/Bartek532)! - feat: enhance file modification logic for configured apps

## 1.3.1

### Patch Changes

- [`fc62183`](https://github.com/turbostarter/cli/commit/fc62183d3382332434867a43fdddbfe9e211b2d4) Thanks [@Bartek532](https://github.com/Bartek532)! - fix: make removing files available cross-platform

## 1.3.0

### Minor Changes

- [`dce95ae`](https://github.com/turbostarter/cli/commit/dce95ae4ae55f6e037aeba60199ca76edd8c07c9) Thanks [@Bartek532](https://github.com/Bartek532)! - introduce support for mobile billing setup

## 1.2.1

### Patch Changes

- [#7](https://github.com/turbostarter/cli/pull/7) [`49e5510`](https://github.com/turbostarter/cli/commit/49e551002c5b4abd14931670c612cd5b5e6e82ae) Thanks [@Bartek532](https://github.com/Bartek532)! - fix services packages names

## 1.2.0

### Minor Changes

- [#5](https://github.com/turbostarter/cli/pull/5) [`f29a802`](https://github.com/turbostarter/cli/commit/f29a802f5c8c8fcba99001d18a325c71c74d9f5e) Thanks [@Bartek532](https://github.com/Bartek532)! - monitoring configuration in `new` command

## 1.1.0

### Minor Changes

- [`43388f5`](https://github.com/turbostarter/cli/commit/43388f5a9a5fdec53bef96d0c5d8baafdc112266) Thanks [@Bartek532](https://github.com/Bartek532)! - feat: add analytics configuration to new command

## 1.0.7

### Patch Changes

- [#2](https://github.com/turbostarter/cli/pull/2) [`e09f243`](https://github.com/turbostarter/cli/commit/e09f243cb6038a811cb7470ea17af8031c8759c7) Thanks [@Bartek532](https://github.com/Bartek532)! - fix "new" command for new starter structure

## 1.0.6

### Patch Changes

- [`c395b41`](https://github.com/turbostarter/cli/commit/c395b4133251b4cea09e300740c1d0537531c1b8) Thanks [@Bartek532](https://github.com/Bartek532)! - add polar as billing provider for new project bootstrap
