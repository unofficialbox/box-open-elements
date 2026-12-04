import { EmptyState as EmptyStateRef } from "@unofficialbox/box-open-elements/empty-state";
import { createWebComponent, type WebComponentProps } from "./create-web-component.js";
import type { CustomEventHandler } from "./events.js";

export type { EmptyStateRef };

/** Detail of the element's `action` event. */
export type EmptyStateActionDetail = { action: "primary"; label: string };

/**
 * `box-empty-state` renders its copy from properties and has no slots, so the
 * wrapper takes no children.
 */
export type EmptyStateProps = WebComponentProps & {
  heading?: string;
  message?: string;
  description?: string;
  /** Shows the action button when non-empty. */
  actionLabel?: string;
  onAction?: CustomEventHandler<EmptyStateRef, EmptyStateActionDetail>;
};

/** Omitted props preserve imperative state; supplied props are synchronized. */
export const EmptyState = createWebComponent<EmptyStateRef, EmptyStateProps>({
  tagName: EmptyStateRef.tagName,
  displayName: "EmptyState",
  propertyNames: ["heading", "message", "description", "actionLabel"],
  events: [{ propName: "onAction", eventName: "action" }],
  sync: (element, props) => {
    if (props.heading !== undefined) element.heading = props.heading;
    if (props.message !== undefined) element.message = props.message;
    if (props.description !== undefined) element.description = props.description;
    if (props.actionLabel !== undefined) element.actionLabel = props.actionLabel;
  },
});
