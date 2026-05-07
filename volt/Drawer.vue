<template>
    <Drawer
        unstyled
        block-scroll
        :pt="theme"
        :ptOptions="{
            mergeProps: ptViewMerge
        }"
        v-bind="$attrs"
    >
        <template #closebutton="{ closeCallback }">
            <SecondaryButton variant="text" rounded @click="closeCallback" autofocus>
                <template #icon>
                    <TimesIcon />
                </template>
            </SecondaryButton>
        </template>
        <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
            <slot :name="slotName" v-bind="slotProps ?? {}" />
        </template>
    </Drawer>
</template>

<script setup lang="ts">
import TimesIcon from '@primevue/icons/times';
import Drawer, { type DrawerPassThroughOptions, type DrawerProps } from 'primevue/drawer';
import { computed } from 'vue';
import SecondaryButton from './SecondaryButton.vue';
import { ptViewMerge } from './utils';

/**
 * Local size prop — picks one of three width literals so Tailwind can
 * statically generate them at build time. Width applies to side drawers
 * (left / right). Top / bottom drawers are unaffected.
 */
type DrawerSize = 'default' | 'wide' | 'extra';

interface Props extends /* @vue-ignore */ DrawerProps {
    size?: DrawerSize;
}
const props = defineProps<Props>();

defineOptions({
    inheritAttrs: false,
});

const SIZE_CLASS: Record<DrawerSize, string> = {
    default: 'p-left:w-[600px] p-right:w-[600px]',
    wide: 'p-left:w-[880px] p-right:w-[880px]',
    extra: 'p-left:w-[1100px] p-right:w-[1100px]',
};

const theme = computed<DrawerPassThroughOptions>(() => ({
    root: `flex flex-col pointer-events-auto relative
        border-surface-200 dark:border-surface-700
        bg-surface-0 dark:bg-surface-900
        text-surface-700 dark:text-surface-0
        shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.1)]
        p-left:max-w-[95vw] p-left:h-full p-left:border-r
        p-right:max-w-[95vw] p-right:h-full p-right:border-s
        p-top:h-40 p-top:w-full p-top:border-b
        p-bottom:h-40 p-bottom:w-full p-bottom:border-t
        p-full-screen:transition-opacity p-full-screen:transform-none p-full-screen:w-screen p-full-screen:h-screen p-full-screen:max-h-full p-full-screen:top-0 p-full-screen:left-0
        p-left:pt-[env(safe-area-inset-top)] p-left:pb-[env(safe-area-inset-bottom)]
        p-right:pt-[env(safe-area-inset-top)] p-right:pb-[env(safe-area-inset-bottom)]
        max-md:p-left:!w-screen max-md:p-left:!max-w-none
        max-md:p-right:!w-screen max-md:p-right:!max-w-none
        ${SIZE_CLASS[props.size ?? 'default']}`,
    header: `flex items-center justify-between flex-shrink-0 p-5`,
    title: `font-semibold text-2xl`,
    content: `overflow-y-auto flex-grow pt-0 pb-5 px-5`,
    footer: `p-5`,
    mask: `p-modal:bg-black/50`,
    transition: {
        enterFromClass: `p-left:-translate-x-full p-right:translate-x-full p-top:-translate-y-full p-bottom:translate-y-full p-full-screen:opacity-0`,
        enterActiveClass: `transition-transform duration-400 ease-out p-full-screen:transition-opacity`,
        leaveActiveClass: `transition-transform duration-200 ease-in p-full-screen:transition-opacity`,
        leaveToClass: `p-left:-translate-x-full p-right:translate-x-full p-top:-translate-y-full p-bottom:translate-y-full p-full-screen:opacity-0`
    }
}));
</script>
