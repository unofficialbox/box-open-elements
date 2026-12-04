/**
 * `@unofficialbox/box-open-elements-react` — optional React wrappers for box-open-elements
 * Web Components. Core stays framework-agnostic; this package is an adapter
 * layer only.
 */

export { createWebComponent, type WebComponentProps } from "./create-web-component.js";
export type { CustomEventHandler, ValueChangedDetail } from "./events.js";
export { Button, type ButtonProps } from "./button.js";
export { Dialog, type DialogProps, type DialogActions, type DialogConfirmTone, type DialogSize } from "./dialog.js";
export {
  ExplorerSelectionController,
  useExplorerSelectionController,
  type ExplorerSelectionState,
} from "./explorer-selection.js";
export { Select, type SelectOption, type SelectProps } from "./select.js";
export { Combobox, type ComboboxOption, type ComboboxProps } from "./combobox.js";
export { TextField, type TextFieldProps } from "./text-field.js";
export { NumberInput, type NumberInputProps, type NumberInputRef } from "./number-input.js";
export { Checkbox, type CheckboxProps, type CheckboxRef } from "./checkbox.js";
export { Tabs, type TabsProps, type TabsRef } from "./tabs.js";
export { Card, type CardProps, type CardRef } from "./card.js";
export { Alert, type AlertProps, type AlertRef } from "./alert.js";
export { Toast, type ToastProps, type ToastRef } from "./toast.js";
export { Drawer, type DrawerProps, type DrawerRef } from "./drawer.js";
export { CodeBlock, type CodeBlockProps, type CodeBlockRef } from "./code-block.js";
export { FolderTree, type FolderTreeProps, type FolderTreeRef, type FolderTreeNode } from "./folder-tree.js";
export { FolderTreeDiff, type FolderTreeDiffProps, type FolderTreeDiffRef, type FolderTreeDiffNode } from "./folder-tree-diff.js";
export {
  SplitView,
  type SplitViewProps,
  type SplitViewRef,
  type SplitViewCollapsed,
  type SplitViewCollapsedChangedDetail,
  type SplitViewDetailDismissedDetail,
  type SplitViewPane,
  type SplitViewRatioChangedDetail,
  type SplitViewSizeChangedDetail,
} from "./split-view.js";
export {
  SidebarToggleButton,
  type SidebarToggleButtonProps,
  type SidebarToggleButtonRef,
  type SidebarToggleDetail,
} from "./sidebar-toggle-button.js";
export { EmptyState, type EmptyStateProps, type EmptyStateRef, type EmptyStateActionDetail } from "./empty-state.js";
