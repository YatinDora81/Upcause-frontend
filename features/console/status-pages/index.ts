/** The Status pages (admin) slice (54 §12.1). One barrel per directory (§2). */

export { StatusPagesView } from "./StatusPagesView";
export { StatusPageCard, type StatusPageCardProps } from "./StatusPageCard";
export { PagePreview, type PagePreviewProps } from "./PagePreview";
export {
  PageForm,
  openEditPage,
  openNewPage,
  type PageFormProps,
  type PageTarget,
} from "./PageForm";
export {
  UpdateForm,
  openUpdateForm,
  type UpdateFormProps,
  type UpdateIncident,
} from "./UpdateForm";
export {
  DnsRecord,
  DomainForm,
  openDomainForm,
  type DnsRecordProps,
  type DomainFormProps,
} from "./DomainForm";
export { COPY as STATUS_PAGES_COPY, UPDATE_STATES } from "./status-pages.copy";
