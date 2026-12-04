# Framework Adapter Progress

This is the canonical progress tracker for consuming `box-open-elements` from
React, Angular, Vue, Svelte, SolidJS, and Preact. The core package remains framework-agnostic;
framework work lives in optional packages, examples, and integration tests.

> Looking for **how to use the components** in your framework? See
> [Using with React, Angular, Vue, and Svelte](./frameworks.md) for setup and
> working examples. This page tracks adapter *maturity*, not usage.

## Status model

| Status | Completion | Meaning |
| --- | ---: | --- |
| **Tracked** | **0%** | Framework is in the roadmap; no validated integration yet |
| **PoC** | **20%** | A reusable adapter decision or factory exists with one representative component |
| **Validated** | **40%** | A real app or focused test proves the shared custom-element interop checklist |
| **Beta** | **70%** | Representative controls, overlays, and one pattern/controller composition are covered |
| **Supported** | **100%** | Published at the core's version, peer-pinned to it, and verified by a clean registry install |

Do not mark a framework supported because its runtime can render an arbitrary
custom element. Each status requires the evidence described above.

Completion measures progress through these support milestones, not the
percentage of catalog components wrapped. This keeps the metric meaningful as
the component catalog changes.

## Current progress

| Framework | Completion | Direct custom-element interop | Typed adapter foundation | Representative components | Pattern/controller proof | SSR/hydration guidance | Overall |
| --- | ---: | --- | --- | --- | --- | --- | --- |
| React 19 | **90%** | **Validated**: properties, native/composed events, latest handlers, refs | `createWebComponent` | **15**: existing four plus NumberInput, Checkbox, Tabs, Card, Alert, Toast, Drawer, CodeBlock, SplitView, SidebarToggleButton, EmptyState | `useExplorerSelectionController` | Next.js 16 prerender, hydration, upgrade, and events | **Supported** |
| Angular 20 | **90%** | **Validated**: strict templates, properties, typed outputs, element access | Standalone directives | **4**: `Button`, `TextField`, `Select`, `Dialog` | `createExplorerSelectionSignal` | Server-safe package import; browser upgrade and focus validated | **Supported** |
| Vue 3 | **90%** | **Validated**: property sync, typed emits, exposed refs | Typed Vue wrappers | **4**: `Button`, `TextField`, `Select`, `Dialog` | `useExplorerSelectionController` | Vue SSR host rendering; browser upgrade and focus validated | **Supported** |
| Svelte 5 | **90%** | **Validated**: structured properties, callback events, bindable refs | Typed Svelte wrappers | **4**: `Button`, `TextField`, `Select`, `Dialog` | `createExplorerSelectionStore` | Svelte SSR host rendering; browser upgrade and focus validated | **Supported** |
| SolidJS 1.9 | **100%** | Native properties and exact events; reactive signals | `createWebComponent` | **6**: Button, TextField, Select, Dialog, Combobox, Drawer | Owner-scoped selection accessor | Solid SSR hosts and real hydration fixture; SolidStart unverified | **Supported — published 0.42.3; OIDC verified** |
| Preact 11 | **100%** | Native Preact runtime, committed props, exact events | `createWebComponent` | **6**: Button, TextField, Select, Dialog, Combobox, Drawer | Native selection hook | Preact SSR hosts and real hydration fixture | **Supported — published 0.42.3; OIDC verified** |

## Framework lanes

### React

Current implementation: [`packages/react`](../../packages/react) exposes
`@unofficialbox/box-open-elements-react`, `Button`, `TextField`, `Select`, `Dialog`,
`createWebComponent`, and `useExplorerSelectionController`.

Validation evidence:

- `TextField` proves value/boolean/form-property updates, typed composed
  `value-changed`, latest-handler routing, and forwarded element refs.
- `Select` proves structured option arrays are assigned as properties rather
  than passed through React's host-attribute spread.
- `Button` keeps native `onClick` forwarding covered.
- `Dialog` proves controlled `open` state, typed close events, slotted children,
  focus entry/restoration, and underlying element refs.
- `useExplorerSelectionController` proves React can subscribe to a headless
  controller without copying its state machine into a framework store.
- Node-environment server rendering proves adapter imports and inert custom
  element hosts do not require DOM globals.
- The Next.js 16 fixture proves server prerendering, browser hydration,
  custom-element upgrade, controller events, dialog focus entry, and Escape
  close without visible runtime errors. Focus restoration is covered by the
  focused adapter test above.

Shared **Supported** proof set:

The original four frameworks met both halves of the Supported proof set at `0.7.0`:

1. all four packages published in lockstep with the core;
2. a clean consumer install from npm resolves every one of them and loads its
   entry point — `react` and `vue` expose 7 exports each, `angular` 6 (its
   partially-compiled APF build needs the consumer's compiler, as designed), and
   `svelte` ships `.svelte` sources with declarations under the `svelte` export
   condition.

The bootstrap publish was local, so the `0.7.0` adapters carry no provenance
attestation. The trusted publishers have since been configured, and subsequent releases of those original four adapters are OIDC-published
with provenance. SolidJS and Preact joined through human `0.42.2` bootstrap,
verified separately without OIDC provenance. All six adapters are now published
at `0.42.3` with signed provenance; this release completed the first successful
OIDC publication of SolidJS and Preact. See
[RELEASING.md](../../RELEASING.md#sub-packages).

Do not wrap the whole catalog mechanically. Continue by interaction family so
the factory is proven against distinct property, event, focus, and lifecycle
shapes.

### Angular

[`packages/angular`](../../packages/angular) exposes standalone `Button`,
`TextField`, `Select`, and `Dialog` directives with typed inputs/outputs and
underlying element access. `createExplorerSelectionSignal` maps the shared
controller into Angular change detection without duplicating its state.

The production fixture in
[`examples/frameworks/angular`](../../examples/frameworks/angular) compiles
with strict templates and no `CUSTOM_ELEMENTS_SCHEMA`, proving the directives'
actual template contract.

### Vue

[`packages/vue`](../../packages/vue) exposes typed wrapper components with
structured property synchronization, custom-event emits, and exposed element
refs. `useExplorerSelectionController` returns a scoped readonly Vue ref.

The Vue fixture validates `vue-tsc`, a production browser build, controller
updates, dialog behavior, and structured options. Focused tests cover Vue SSR.

### Svelte

[`packages/svelte`](../../packages/svelte) exposes typed wrapper components
with explicit structured property synchronization, callback event props, and
bindable element refs. `createExplorerSelectionStore` maps the controller to a
standard readable store.

The browser fixture validates `svelte-check` and a production build. A separate
SSR fixture compiles the packaged components and renders inert custom-element
hosts with `svelte/server`.

## Shared validation checklist

Every framework must prove the following before moving from **PoC** to
**Validated**:

- register an element idempotently
- assign booleans, arrays, and structured objects as properties
- receive native and composed custom events with typed payloads
- expose the underlying element ref for imperative pattern/controller wiring
- apply design-system tokens without framework-specific core code
- run a focused integration test in `bun run verify`

Before moving from **Validated** to **Beta**, also cover representative value and
overlay components, compose one headless controller without copying its state
machine, and document client rendering plus SSR/hydration behavior.

## Decision rules

- Keep React, Angular, Vue, Svelte, SolidJS, and Preact dependencies out of `src/`.
- Start with native custom-element consumption; introduce wrappers only for a
  demonstrated typing, event, ref, or lifecycle gap.
- Share behavior through headless controllers, not framework-specific stores.
- Prefer a small representative proof set over shallow full-catalog wrappers.
- Track framework versions once a runnable integration exists; do not claim a
  version from documentation-only examples.
- Keep the adapters' versions identical **to the core package**, not merely to
  each other, and peer-depend on exactly `^<core version>`. Pre-1.0 a breaking
  change can land in a minor release, so an adapter built against 0.6 has no
  business claiming to work with 0.7. The `adapters:version` gate fails the
  build on either kind of drift; the `adapters-vX.Y.Z` release train ships
  them together.
- The gate used to compare the adapters only with each other. Four manifests
  agreeing on a range that excluded the published core version is exactly the
  shape the 0.6.0 release shipped in — agreement is not correctness.

## Updating this tracker

When a framework milestone lands, update:

1. the progress table and framework lane above
2. the owning package/example README
3. CI/typecheck commands if a new workspace package or example app is added

Related: [React Adapter](./react.md), [Architecture](../architecture.md), and
[API Guidelines](../api-guidelines.md).

## SolidJS and Preact implementation lanes

[`packages/solid`](../../packages/solid) supports Solid 1.9.17 and later 1.x.
[`packages/preact`](../../packages/preact) supports native Preact 11.0.1 and later
11.x, without `preact/compat` or a React peer. Six typed wrappers and the public
factory cover property/event/ref gaps; a controller bridge preserves the shared
selection state machine. Both packages were independently reviewed in #591 and
human-published at `0.42.2` from merged commit
`03fa63b33105dbcef9a6c1e6eed770db2e554cb4`. Those bootstrap artifacts have no
OIDC provenance.

**All six frameworks have published adapters at `0.42.3`.** The
[adapter publication run](https://github.com/unofficialbox/box-open-elements/actions/runs/38465771066)
published all six packages with signed provenance on 2026-10-13 from
`0fdd3ccfd282933ef183e80186375b74343e35a8`. This completed the first successful
OIDC publication of SolidJS and Preact. Authoritative registry metadata,
tarball integrity and byte-for-byte content, core/framework peer ranges, normal
isolated registry installs, public types, SSR and 48 Chrome/Chromium/Firefox
consumer routes were verified for `0.42.3`. The required post-publication core
pin refresh was completed in [PR #593](https://github.com/unofficialbox/box-open-elements/pull/593),
merged at `424998eb587bafe2c9d90e3b0ccb2606744ad731`, with successful
[final main CI](https://github.com/unofficialbox/box-open-elements/actions/runs/38469504127)
and [docs deployment](https://github.com/unofficialbox/box-open-elements/actions/runs/38469504146).
See [the completed release record](../../RELEASING.md#completed-0423-release-and-first-oidc-publication).

Production JSX fixtures in `examples/frameworks/solid` and `preact` compile with
the real framework runtime. Node SSR fixtures render inert hosts; browser tests
hydrate the actual server output and assert original host identity. Signals/state,
structured object/array props, exact-case native events, handler replacement and
removal, cancellation, repeated updates, reconnect, owner disposal, slots, form
submission, disabled state, field focus, initial-open overlay event delivery, and dialog focus entry/restoration are
covered by `frameworks:jsx:browser`. SSR does not render BOE shadow DOM or serialize
controlled properties. Solid's server response must include its hydration script.
SolidStart, streaming/async hydration, Safari, and human screen-reader acceptance
are not verified by this addition.

`adapters:pack-check` installs tarballs into a fresh npm consumer and validates
public JSX declarations, server-safe exports, production builds, and SSR. CI runs
native browser contracts with pinned Chromium and Firefox. Local current Chrome
and pinned Firefox results are reported separately from CI and screenshot review.
