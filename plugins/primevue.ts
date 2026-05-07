import PrimeVue from "primevue/config";
import StyleClass from "primevue/styleclass";
import ToastService from "primevue/toastservice";
import { Dropdown, Menu, Tooltip, vClosePopper, vTooltip } from "floating-vue";

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(PrimeVue, {
    unstyled: true,
  });
  nuxtApp.vueApp.use(ToastService);
  nuxtApp.vueApp.directive("styleclass", StyleClass);
  nuxtApp.vueApp.directive("tooltip", vTooltip);
  nuxtApp.vueApp.directive("close-popper", vClosePopper);
  nuxtApp.vueApp.component("VDropdown", Dropdown);
  nuxtApp.vueApp.component("VTooltip", Tooltip);
  nuxtApp.vueApp.component("VMenu", Menu);
});
