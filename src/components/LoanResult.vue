<script setup lang="ts">
import { computed } from 'vue';
import type { AmortizationRow } from '../composables/useLoanCalculator';
import type { TableColumnsType } from 'ant-design-vue';

const props = defineProps<{
  schedule: AmortizationRow[];
  fees: number;
}>();

const totalInterest = computed(() => {
  return props.schedule.reduce((sum, row) => sum + row.interestRepayment, 0);
});

const totalRepayment = computed(() => {
  return props.schedule.reduce((sum, row) => sum + row.totalRepayment, 0) + props.fees;
});

const formatNumber = (num: number) => {
  return new Intl.NumberFormat('zh-TW').format(num);
};

const columns: TableColumnsType = [
  {
    title: '期數',
    dataIndex: 'period',
    key: 'period',
    align: 'center',
    width: '10%'
  },
  {
    title: '還本金額',
    dataIndex: 'principalRepayment',
    key: 'principalRepayment',
    align: 'center',
    customRender: ({ text }) => formatNumber(text as number)
  },
  {
    title: '利息金額',
    dataIndex: 'interestRepayment',
    key: 'interestRepayment',
    align: 'center',
    customRender: ({ text }) => formatNumber(text as number)
  },
  {
    title: '合計',
    dataIndex: 'totalRepayment',
    key: 'totalRepayment',
    align: 'center',
    customRender: ({ text }) => formatNumber(text as number)
  },
  {
    title: '貸款餘額',
    dataIndex: 'remainingBalance',
    key: 'remainingBalance',
    align: 'center',
    customRender: ({ text }) => formatNumber(text as number)
  }
];
</script>

<template>
  <a-card :bordered="false" class="w-full shadow-sm rounded-lg overflow-hidden">
    <!-- Summary Cards -->
    <div class="flex flex-col md:flex-row gap-4 md:gap-6 mb-8">
      <a-card size="small" class="flex-1 bg-blue-50 border-blue-100">
        <a-statistic 
          title="總利息支出" 
          :value="totalInterest" 
          suffix="元" 
          :value-style="{ color: '#1e3a8a', fontWeight: 'bold' }"
        />
      </a-card>
      <a-card size="small" class="flex-1 bg-green-50 border-green-100">
        <a-statistic 
          title="總還款金額 (含費用)" 
          :value="totalRepayment" 
          suffix="元" 
          :value-style="{ color: '#14532d', fontWeight: 'bold' }"
        />
      </a-card>
      <a-card size="small" class="flex-1 bg-orange-50 border-orange-100">
        <a-statistic 
          title="平均每月還款" 
          :value="Math.round((totalRepayment - fees) / schedule.length)" 
          suffix="元" 
          :value-style="{ color: '#7c2d12', fontWeight: 'bold' }"
        />
      </a-card>
    </div>

    <!-- Table -->
    <a-table 
      :columns="columns" 
      :data-source="schedule" 
      :row-key="(record: AmortizationRow) => record.period"
      :pagination="false"
      bordered
      size="middle"
      class="w-full"
    />
  </a-card>
</template>
