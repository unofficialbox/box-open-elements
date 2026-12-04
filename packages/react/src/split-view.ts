import type { ReactNode } from "react";
import {
  SplitView as SplitViewRef,
  type SplitViewCollapsed,
  type SplitViewCollapsedChangedDetail,
  type SplitViewDetailDismissedDetail,
  type SplitViewPane,
  type SplitViewRatioChangedDetail,
  type SplitViewSizeChangedDetail,
} from "@unofficialbox/box-open-elements/split-view";
import { createWebComponent, type WebComponentProps } from "./create-web-component.js";
import type { CustomEventHandler } from "./events.js";

export type {
  SplitViewRef,
  SplitViewCollapsed,
  SplitViewCollapsedChangedDetail,
  SplitViewDetailDismissedDetail,
  SplitViewPane,
  SplitViewRatioChangedDetail,
  SplitViewSizeChangedDetail,
};

export type SplitViewProps = WebComponentProps & {
  /** Put the primary pane in an element with `slot="primary"`; everything else fills the secondary pane. */
  children?: ReactNode;
  label?: string;
  /** Primary-pane ratio, 0.2–0.8. Ignored when `sizedPane` is set. */
  ratio?: number;
  resizable?: boolean;
  /** `"auto"` collapses to master-detail below a 640px container. */
  collapse?: "auto" | "";
  detailOpen?: boolean;
  /** Pane collapsed to a rail, or `""`. Leave it out to keep the element's (or persisted) state. */
  collapsed?: SplitViewCollapsed;
  /** Sizes this pane in px instead of the ratio. */
  sizedPane?: SplitViewPane | "";
  /** Sized-pane width in px. Controlled: every render that supplies it wins over a drag or persisted value. */
  size?: number;
  minSize?: number;
  maxSize?: number;
  /** Smallest width in px the other pane may shrink to. */
  minOther?: number;
  /** Initial sized-pane width and the Enter reset target. Prefer this over `size` with `persistKey`. */
  defaultSize?: number;
  /**
   * Remembers size and collapsed state in `localStorage`. Applied before the
   * element first lays out. Leave `size` and `collapsed` out so the restored
   * state isn't overwritten; read it from `onCollapsedChanged` or the ref.
   */
  persistKey?: string;
  onRatioChanged?: CustomEventHandler<SplitViewRef, SplitViewRatioChangedDetail>;
  onSizeChanged?: CustomEventHandler<SplitViewRef, SplitViewSizeChangedDetail>;
  onCollapsedChanged?: CustomEventHandler<SplitViewRef, SplitViewCollapsedChangedDetail>;
  onDetailDismissed?: CustomEventHandler<SplitViewRef, SplitViewDetailDismissedDetail>;
};

/** Omitted props preserve imperative state; supplied props are synchronized. */
export const SplitView = createWebComponent<SplitViewRef, SplitViewProps>({
  tagName: SplitViewRef.tagName,
  displayName: "SplitView",
  propertyNames: [
    "label", "ratio", "resizable", "collapse", "detailOpen", "collapsed", "sizedPane",
    "size", "minSize", "maxSize", "minOther", "defaultSize", "persistKey",
  ],
  // The element reads these as it connects: sizing mode and default decide the
  // first layout, and persist-key restores before it, so nothing flashes.
  initialAttributes: props => ({
    "sized-pane": props.sizedPane || undefined,
    "default-size": props.defaultSize === undefined ? undefined : String(props.defaultSize),
    "persist-key": props.persistKey || undefined,
  }),
  events: [
    { propName: "onRatioChanged", eventName: "ratio-changed" },
    { propName: "onSizeChanged", eventName: "size-changed" },
    { propName: "onCollapsedChanged", eventName: "collapsed-changed" },
    { propName: "onDetailDismissed", eventName: "detail-dismissed" },
  ],
  sync: (element, props) => {
    if (props.label !== undefined) element.label = props.label;
    if (props.ratio !== undefined) element.ratio = props.ratio;
    if (props.resizable !== undefined) element.resizable = props.resizable;
    if (props.collapse !== undefined) element.collapse = props.collapse;
    if (props.detailOpen !== undefined) element.detailOpen = props.detailOpen;
    if (props.sizedPane !== undefined) element.sizedPane = props.sizedPane;
    if (props.minSize !== undefined) element.minSize = props.minSize;
    if (props.maxSize !== undefined) element.maxSize = props.maxSize;
    if (props.minOther !== undefined) element.minOther = props.minOther;
    if (props.defaultSize !== undefined) element.defaultSize = props.defaultSize;
    if (props.persistKey !== undefined) element.persistKey = props.persistKey;
    if (props.size !== undefined) element.size = props.size;
    if (props.collapsed !== undefined) element.collapsed = props.collapsed;
  },
});
