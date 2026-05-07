<template>
  <div class="mcs-card overflow-hidden">
    <!-- Progress bar -->
    <div class="h-0.5 w-full bg-white/[.04]">
      <div
        class="h-full bg-mcs-positive transition-[width] duration-300"
        :style="{ width: `${progress}%` }"
      />
    </div>

    <div class="p-5 md:p-8">
      <!-- Step badge + skip -->
      <div class="mb-3 flex items-center justify-between gap-3">
        <div class="mcs-label">
          {{
            $t("wizard.stepBadge", {
              current: step + 1,
              total: STEPS.length,
              title: STEPS[step].title,
            })
          }}
        </div>
        <div class="flex items-center gap-3">
          <button
            v-if="step === 0"
            type="button"
            class="whitespace-nowrap text-[11px] text-mcs-text-3 hover:text-mcs-text-2"
            :disabled="loadingDemo"
            @click="onLoadDemo"
          >
            <Sparkles v-if="!loadingDemo" :size="11" :stroke-width="2" class="-mt-px mr-1 inline" />
            <Loader2 v-else :size="11" class="-mt-px mr-1 inline animate-spin" />
            {{ loadingDemo ? $t("wizard.loadingDemo") : $t("wizard.loadDemo") }}
          </button>
          <button
            v-if="step < STEPS.length - 1"
            type="button"
            class="text-[11px] text-mcs-text-3 hover:text-mcs-text-2"
            @click="onSkip"
          >
            {{ $t("wizard.skipToCurve") }}
          </button>
        </div>
      </div>

      <!-- Step body -->
      <Transition mode="out-in" name="step">
        <!-- ─── Step 0: pick template ─── -->
        <div v-if="step === 0" key="0">
          <h1
            class="font-display text-[26px] font-semibold leading-tight tracking-tight md:text-[36px]"
          >
            {{ $t("wizard.step0.title1")
            }}<span class="text-mcs-positive">{{
              $t("wizard.step0.titleHighlight")
            }}</span
            >{{ $t("wizard.step0.title2") }}
          </h1>
          <p class="mt-2 max-w-xl text-[12.5px] leading-relaxed text-mcs-text-2 md:text-[13.5px]">
            {{ $t("wizard.step0.subtitle") }}
          </p>

          <div
            class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            <button
              v-for="t in SCENARIO_TEMPLATES"
              :key="t.id"
              type="button"
              class="group flex flex-col items-start gap-3 rounded-mcs border bg-white/[.02] p-4 text-left transition hover:bg-white/[.05]"
              :class="
                state.templateId === t.id
                  ? 'border-mcs-positive/50 bg-white/[.06]'
                  : 'border-mcs-stroke hover:border-white/20'
              "
              @click="onPickTemplate(t.id)"
            >
              <div class="flex h-9 w-9 items-center justify-center rounded-full bg-white/[.06] text-[16px]">
                {{ t.emoji }}
              </div>
              <div>
                <div class="text-[13.5px] font-semibold tracking-tight text-mcs-text">
                  {{ t.title }}
                </div>
                <div class="mt-0.5 text-[10.5px] text-mcs-text-3">
                  {{ t.subtitle }}
                </div>
              </div>
              <div class="text-[11px] leading-relaxed text-mcs-text-2">
                {{ t.description }}
              </div>
            </button>
          </div>
        </div>

        <!-- ─── Step 1: customize key numbers ─── -->
        <div v-else-if="step === 1" key="1">
          <h1
            class="font-display text-[26px] font-semibold leading-tight tracking-tight md:text-[36px]"
          >
            {{ $t("wizard.step1.title1")
            }}<span class="text-mcs-positive">{{
              $t("wizard.step1.titleHighlight")
            }}</span
            >{{ $t("wizard.step1.title2") }}
          </h1>
          <p class="mt-2 max-w-xl text-[12.5px] leading-relaxed text-mcs-text-2 md:text-[13.5px]">
            {{ $t("wizard.step1.subtitle") }}
          </p>

          <div class="mt-5 space-y-5">
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label class="mcs-label mb-2 block">
                  {{ $t("wizard.step1.monthlyIncome") }}
                </label>
                <MoneyInput v-model="state.monthlyIncome" prefix="€" />
                <div class="mt-1.5 text-[10.5px] text-mcs-text-3">
                  {{ $t("wizard.step1.monthlyIncomeHint") }}
                </div>
              </div>

              <div>
                <label class="mcs-label mb-2 block">
                  {{ $t("wizard.step1.monthlyRent") }}
                </label>
                <MoneyInput v-model="state.monthlyRent" prefix="€" />
                <div class="mt-1.5 text-[10.5px] text-mcs-text-3">
                  {{ $t("wizard.step1.monthlyRentHint") }}
                </div>
              </div>

              <div>
                <label class="mcs-label mb-2 block">
                  {{ $t("wizard.step1.monthlyLiving") }}
                </label>
                <MoneyInput v-model="state.monthlyLiving" prefix="€" />
                <div class="mt-1.5 text-[10.5px] text-mcs-text-3">
                  {{ $t("wizard.step1.monthlyLivingHint") }}
                </div>
              </div>

              <div>
                <label class="mcs-label mb-2 block">
                  {{ $t("wizard.step1.cashBalance") }}
                </label>
                <MoneyInput v-model="state.cashBalance" prefix="€" />
                <div class="mt-1.5 text-[10.5px] text-mcs-text-3">
                  {{ $t("wizard.step1.cashBalanceHint") }}
                </div>
              </div>

              <div class="sm:col-span-2">
                <label class="mcs-label mb-2 block">
                  {{ $t("wizard.step1.savingsBalance") }}
                </label>
                <MoneyInput v-model="state.savingsBalance" prefix="€" />
                <div class="mt-1.5 text-[10.5px] text-mcs-text-3">
                  {{ $t("wizard.step1.savingsBalanceHint") }}
                </div>
              </div>
            </div>

            <div class="rounded-mcs bg-white/[.03] px-3 py-2.5 text-[11.5px] text-mcs-text-2">
              {{ $t("wizard.step1.estimatedMonthly") }}
              <span class="mcs-num text-mcs-text">
                {{ formatMoney(monthlySavingsCents, { signed: true }) }}
              </span>
              <span v-if="monthlySavingsCents < 0" class="ml-1 text-mcs-warning">
                · {{ $t("wizard.step1.negativeHint") }}
              </span>
            </div>
          </div>
        </div>

        <!-- ─── Step 2: question + horizon ─── -->
        <div v-else-if="step === 2" key="2">
          <h1
            class="font-display text-[26px] font-semibold leading-tight tracking-tight md:text-[36px]"
          >
            {{ $t("wizard.step2.title1")
            }}<span class="text-mcs-positive">{{
              $t("wizard.step2.titleHighlight")
            }}</span
            >{{ $t("wizard.step2.title2") }}
          </h1>
          <p class="mt-2 max-w-xl text-[12.5px] leading-relaxed text-mcs-text-2 md:text-[13.5px]">
            {{ $t("wizard.step2.subtitle") }}
          </p>

          <div class="mt-5 space-y-4">
            <div>
              <label class="mcs-label mb-2 block">
                {{ $t("wizard.step2.horizonLabel") }}
              </label>
              <HorizonSelector
                :model-value="state.horizonMonths"
                @update:model-value="state.horizonMonths = $event"
              />
            </div>

            <div class="rounded-mcs bg-white/[.03] p-4">
              <div class="mcs-label mb-2">
                {{ $t("wizard.step2.questionsLabel") }}
              </div>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="q in SUGGESTED_QUESTIONS"
                  :key="q.label"
                  type="button"
                  class="mcs-pill"
                  @click="state.horizonMonths = q.months"
                >
                  {{ q.label }}
                </button>
              </div>
            </div>

            <div class="rounded-mcs bg-mcs-positive/10 p-4 text-[12px] text-mcs-text">
              <div class="mb-1 font-medium">
                {{ $t("wizard.step2.previewTitle") }}
              </div>
              <ul class="space-y-0.5 text-mcs-text-2">
                <li>
                  {{ $t("wizard.step2.previewCard", { count: accountCount }) }}
                </li>
                <li>
                  {{
                    $t("wizard.step2.previewWorkflows", {
                      count: workflowCount,
                    })
                  }}
                </li>
                <li>
                  {{ $t("wizard.step2.previewHorizon", { horizon: horizonLabel }) }}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </Transition>

      <!-- Nav -->
      <div class="mt-6 flex items-center justify-between gap-3">
        <button
          v-if="step > 0"
          type="button"
          class="mcs-pill"
          @click="step--"
        >
          <ChevronLeft :size="13" :stroke-width="2" />
          {{ $t("wizard.prev") }}
        </button>
        <span v-else />

        <button
          v-if="step < STEPS.length - 1"
          type="button"
          class="mcs-pill mcs-pill-primary"
          :disabled="!canProceed"
          @click="step++"
        >
          {{ $t("wizard.next") }}
          <ChevronRight :size="13" :stroke-width="2.5" />
        </button>
        <button
          v-else
          type="button"
          class="mcs-pill mcs-pill-primary"
          :disabled="applying"
          @click="onFinish"
        >
          <Loader2 v-if="applying" :size="13" class="animate-spin" />
          <Check v-else :size="13" :stroke-width="2.5" />
          {{ applying ? $t("wizard.buildingModel") : $t("wizard.seeCurve") }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Sparkles,
} from "lucide-vue-next";
import { loadDemoData, hasDemoData } from "~/utils/demo-data";
import MoneyInput from "~/modules/ui/components/MoneyInput.vue";
import HorizonSelector from "~/modules/ui/components/HorizonSelector.vue";
import {
  SCENARIO_TEMPLATES,
  findScenarioTemplate,
} from "~/utils/scenario-templates";
import { eurToCents, formatMoney } from "~/utils/money";

const emit = defineEmits<{ done: [] }>();
const { t } = useI18n();

const STEPS = computed(() => [
  { title: t("wizard.stepTitles.pickTemplate") },
  { title: t("wizard.stepTitles.tuneNumbers") },
  { title: t("wizard.stepTitles.pickHorizon") },
]);

const SUGGESTED_QUESTIONS = computed(() => [
  { label: t("wizard.step2.q1"), months: 12 },
  { label: t("wizard.step2.q2"), months: 60 },
  { label: t("wizard.step2.q3"), months: 180 },
]);

interface WizardState {
  step: number;
  templateId: string | null;
  monthlyIncome: number | null;
  monthlyRent: number | null;
  monthlyLiving: number | null;
  cashBalance: number | null;
  savingsBalance: number | null;
  horizonMonths: number;
}

const state = useState<WizardState>("onboarding:state", () => ({
  step: 0,
  templateId: null,
  monthlyIncome: 3000,
  monthlyRent: 1100,
  monthlyLiving: 800,
  cashBalance: 2500,
  savingsBalance: 8000,
  horizonMonths: 60,
}));

const step = computed({
  get: () => state.value.step,
  set: (v) => {
    state.value.step = v;
  },
});

const progress = computed(() =>
  Math.round(((step.value + 1) / STEPS.value.length) * 100),
);

const template = useTemplate();
const projection = useProjection();
const totals = useTotals();
const scenario = useScenario();
const router = useRouter();
const applying = ref(false);
const loadingDemo = ref(false);

async function onLoadDemo() {
  if (loadingDemo.value) return;
  loadingDemo.value = true;
  try {
    await scenario.boot();
    const sid = scenario.activeScenarioId.value;
    if (!sid) return;
    if (!(await hasDemoData())) {
      await loadDemoData(sid);
    }
    projection.setHorizon(60);
    await totals.refresh();
    emit("done");
    if (router.currentRoute.value.path !== "/projection") {
      await router.push("/projection");
    }
  } finally {
    loadingDemo.value = false;
  }
}

function onPickTemplate(id: string) {
  state.value.templateId = id;
  const tpl = findScenarioTemplate(id);
  if (!tpl) return;
  const incomeSeed = tpl.workflows.find((w) => w.role === "income");
  const rentSeed = tpl.workflows.find((w) => w.role === "rent");
  const livingSeed = tpl.workflows.find((w) => w.role === "living");
  const cashSeed = tpl.accounts.find((a) => a.role === "cash");
  const savingsSeed = tpl.accounts.find((a) => a.role === "savings");
  if (incomeSeed && incomeSeed.amount.type === "FIXED") {
    state.value.monthlyIncome = incomeSeed.amount.cents / 100;
  }
  if (rentSeed && rentSeed.amount.type === "FIXED") {
    state.value.monthlyRent = rentSeed.amount.cents / 100;
  }
  if (livingSeed && livingSeed.amount.type === "FIXED") {
    state.value.monthlyLiving = livingSeed.amount.cents / 100;
  }
  if (cashSeed) state.value.cashBalance = cashSeed.balanceCents / 100;
  if (savingsSeed) state.value.savingsBalance = savingsSeed.balanceCents / 100;
}

const canProceed = computed(() => {
  if (step.value === 0) return !!state.value.templateId;
  return true;
});

const monthlySavingsCents = computed(() => {
  const inc = (state.value.monthlyIncome ?? 0) * 100;
  const rent = (state.value.monthlyRent ?? 0) * 100;
  const liv = (state.value.monthlyLiving ?? 0) * 100;
  return Math.round(inc - rent - liv);
});

const accountCount = computed(() => {
  if (!state.value.templateId) return 0;
  const tpl = findScenarioTemplate(state.value.templateId);
  return tpl?.accounts.length ?? 0;
});

const workflowCount = computed(() => {
  if (!state.value.templateId) return 0;
  const tpl = findScenarioTemplate(state.value.templateId);
  return tpl?.workflows.length ?? 0;
});

const horizonLabel = computed(() => {
  const m = state.value.horizonMonths;
  const monthUnit = t("projection.horizon.monthUnit");
  const yearUnit = t("projection.horizon.yearUnit");
  if (m % 12 === 0) return `${m / 12} ${yearUnit}`;
  return `${m} ${monthUnit}`;
});

async function onSkip() {
  if (!state.value.templateId) {
    state.value.templateId = "salarie";
  }
  await onFinish();
}

async function onFinish() {
  if (!state.value.templateId) return;
  applying.value = true;
  try {
    await template.apply(state.value.templateId, {
      monthlyIncomeCents:
        state.value.monthlyIncome !== null
          ? eurToCents(state.value.monthlyIncome)
          : undefined,
      monthlyRentCents:
        state.value.monthlyRent !== null
          ? eurToCents(state.value.monthlyRent)
          : undefined,
      monthlyLivingCents:
        state.value.monthlyLiving !== null
          ? eurToCents(state.value.monthlyLiving)
          : undefined,
      cashBalanceCents:
        state.value.cashBalance !== null
          ? eurToCents(state.value.cashBalance)
          : undefined,
      savingsBalanceCents:
        state.value.savingsBalance !== null
          ? eurToCents(state.value.savingsBalance)
          : undefined,
    });
    projection.setHorizon(state.value.horizonMonths);
    await totals.refresh();
    state.value = {
      step: 0,
      templateId: null,
      monthlyIncome: 3000,
      monthlyRent: 1100,
      monthlyLiving: 800,
      cashBalance: 2500,
      savingsBalance: 8000,
      horizonMonths: 60,
    };
    emit("done");
    if (router.currentRoute.value.path !== "/projection") {
      await router.push("/projection");
    }
  } finally {
    applying.value = false;
  }
}
</script>

<style scoped>
.step-enter-active,
.step-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.step-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.step-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
