/**
 * The URL start forms and the `[data-go]` wiring (31 §2.3, §3). Two consumers: the hero
 * (`features/site/hero`) and `#tonight` at the foot of the page.
 */
export { UrlStartForm, type UrlStartFormProps } from "./UrlStartForm";
export { StartLink } from "./StartLink";
export {
  START_COPY,
  START_FORMS,
  type StartInstance,
  type StartInstanceSpec,
} from "./start.copy";
