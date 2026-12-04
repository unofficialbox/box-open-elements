import { SidebarToggleButton as SidebarToggleButtonRef } from "@unofficialbox/box-open-elements/sidebar-toggle-button";
import { createWebComponent, type WebComponentProps } from "./create-web-component.js";
import type { CustomEventHandler } from "./events.js";

export type { SidebarToggleButtonRef };

/** Detail of the element's `toggle` event. */
export type SidebarToggleDetail = { expanded: boolean };

// React's own `onToggle` (a native `ToggleEvent` for popovers and <details>)
// comes off before the custom-event signature is declared: an intersection
// of two function types is an overload no single handler satisfies.
export type SidebarToggleButtonProps = Omit<WebComponentProps, "onToggle"> & {
  /** Defaults to `true` on the element. */
  expanded?: boolean;
  /** Id of the region the button operates; reflected to `aria-controls`. */
  controls?: string;
  /** Side the companion pane sits on; `right` mirrors the glyph. */
  direction?: "left" | "right";
  label?: string;
  disabled?: boolean;
  /** The button flipped its own `expanded`; `detail.expanded` is the new state. */
  onToggle?: CustomEventHandler<SidebarToggleButtonRef, SidebarToggleDetail>;
};

/** Omitted props preserve imperative state; supplied props are synchronized. */
export const SidebarToggleButton = createWebComponent<SidebarToggleButtonRef, SidebarToggleButtonProps>({
  tagName: SidebarToggleButtonRef.tagName,
  displayName: "SidebarToggleButton",
  propertyNames: ["expanded", "controls", "direction", "label", "disabled"],
  events: [{ propName: "onToggle", eventName: "toggle" }],
  sync: (element, props) => {
    if (props.expanded !== undefined) element.expanded = props.expanded;
    if (props.controls !== undefined) element.controls = props.controls;
    if (props.direction !== undefined) element.direction = props.direction;
    if (props.label !== undefined) element.label = props.label;
    if (props.disabled !== undefined) element.disabled = props.disabled;
  },
});
