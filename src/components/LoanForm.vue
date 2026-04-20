<script setup lang="ts">
import { reactive, watch, computed } from 'vue';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons-vue';
import type { LoanParams } from '../composables/useLoanCalculator';

const props = defineProps<{
  initialParams: LoanParams;
}>();

const emit = defineEmits<{
  (e: 'calculate', params: LoanParams): void;
}>();

const params = reactive<LoanParams>({ ...props.initialParams });

watch(() => props.initialParams, (newVal) => {
  Object.assign(params, JSON.parse(JSON.stringify(newVal)));
}, { deep: true });

const totalMonths = computed(() => params.years * 12 + params.months);

const handleCalculate = () => {
  if (params.interestStages.length > 0) {
     params.interestStages[params.interestStages.length - 1].endMonth = totalMonths.value;
  }
  
  const cleanParams = JSON.parse(JSON.stringify(params));
  
  let currentStart = 1;
  for (let i = 0; i < cleanParams.interestStages.length; i++) {
    cleanParams.interestStages[i].startMonth = currentStart;
    currentStart = cleanParams.interestStages[i].endMonth + 1;
  }
  
  emit('calculate', cleanParams);
};

watch(totalMonths, (newTotal) => {
  if (params.interestStages.length > 0) {
    params.interestStages[params.interestStages.length - 1].endMonth = newTotal;
  }
});

const getStartMonth = (index: number) => {
  if (index === 0) return 1;
  return params.interestStages[index - 1].endMonth + 1;
};

const addStage = () => {
  const currentTotal = totalMonths.value;
  const lastStage = params.interestStages[params.interestStages.length - 1];
  const start = getStartMonth(params.interestStages.length - 1);
  
  if (lastStage.endMonth >= currentTotal && start >= currentTotal) return;

  if (lastStage.endMonth === currentTotal) {
    lastStage.endMonth = Math.max(start, currentTotal - 12);
  }
  
  params.interestStages.push({
    startMonth: lastStage.endMonth + 1, 
    endMonth: currentTotal,
    annualRate: lastStage.annualRate
  });
};

const removeStage = (index: number) => {
  if (params.interestStages.length > 1) {
    params.interestStages.splice(index, 1);
    params.interestStages[params.interestStages.length - 1].endMonth = totalMonths.value;
  }
};
</script>

<template>
  <a-card title="輸入貸款條件" :bordered="false" class="w-full shadow-sm rounded-lg overflow-hidden">
    <a-form layout="vertical">
      
      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8">
        <a-form-item label="貸款金額">
          <a-input-number 
            v-model:value="params.amount" 
            class="w-full" 
            placeholder="請輸入金額" 
            addon-after="萬元" 
            :min="0"
          />
        </a-form-item>

        <a-form-item label="還款方式">
          <a-select v-model:value="params.repaymentMethod" class="w-full">
            <a-select-option value="EQUAL_INSTALLMENT">本息平均攤還法</a-select-option>
            <a-select-option value="EQUAL_PRINCIPAL">本金平均攤還法</a-select-option>
          </a-select>
        </a-form-item>

        <a-form-item label="貸款年限">
          <div class="flex gap-4">
            <a-input-number v-model:value="params.years" class="flex-1" addon-after="年" :min="0" />
            <a-input-number v-model:value="params.months" class="flex-1" addon-after="月" :min="0" />
          </div>
        </a-form-item>

        <a-form-item label="寬限期">
          <div class="flex gap-4">
            <a-input-number v-model:value="params.graceYears" class="flex-1" addon-after="年" :min="0" />
            <a-input-number v-model:value="params.graceMonths" class="flex-1" addon-after="月" :min="0" />
          </div>
        </a-form-item>

        <a-form-item label="相關費用">
          <a-input-number v-model:value="params.fees" class="w-full" addon-after="元" :min="0" />
        </a-form-item>
      </div>

      <a-form-item label="利率方式">
        <div class="border border-gray-200 p-4 sm:p-5 rounded-md bg-gray-50 space-y-3">
          <div v-for="(stage, index) in params.interestStages" :key="index" class="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 w-full">
            <div class="text-gray-600 w-12 sm:w-[15%] font-medium text-right sm:text-center shrink-0">{{ getStartMonth(index) }} ~</div>
            <a-input-number 
              v-model:value="stage.endMonth" 
              :disabled="index === params.interestStages.length - 1"
              class="flex-1 min-w-[100px]" 
              placeholder="結束期數"
              :min="getStartMonth(index)"
            />
            <div class="flex-1 min-w-[120px] flex items-center">
              <a-input-number 
                v-model:value="stage.annualRate" 
                :step="0.01" 
                class="w-full" 
                addon-after="%" 
              />
            </div>
            <a-button 
              v-if="params.interestStages.length > 1" 
              type="text" 
              danger 
              @click="removeStage(index)"
              class="flex shrink-0 px-2"
            >
              <template #icon><DeleteOutlined /></template>
            </a-button>
            <div v-else class="w-[32px] shrink-0 hidden sm:block"></div>
          </div>
          
          <a-button type="dashed" block @click="addStage" class="mt-4">
            <template #icon><PlusOutlined /></template>
            新增段數
          </a-button>
        </div>
      </a-form-item>

      <div class="mt-8 flex justify-center">
        <a-button type="primary" size="large" @click="handleCalculate" class="font-semibold text-lg h-12 w-full sm:w-1/2">
          開始試算
        </a-button>
      </div>
    </a-form>
  </a-card>
</template>

<style scoped>
.dashed-button {
  border-style: dashed !important;
}
</style>
