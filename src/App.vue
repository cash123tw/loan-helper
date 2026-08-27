// 新增註解文字

<script setup lang="ts">
import { ref, computed, nextTick, watch, onMounted, onUnmounted } from 'vue';
import LoanForm from './components/LoanForm.vue';
import LoanResult from './components/LoanResult.vue';
import { useLoanCalculator, type LoanParams, type AmortizationRow } from './composables/useLoanCalculator';
import { PlusOutlined, DeleteOutlined, EditOutlined, TableOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons-vue';

interface Loan {
  id: string;
  name: string;
  params: LoanParams;
  schedule: AmortizationRow[];
  fees: number;
  hasCalculated: boolean;
  startMonthOffset: number;
}

const { calculate } = useLoanCalculator();

const createDefaultParams = (): LoanParams => ({
  amount: 1000,
  years: 20,
  months: 0,
  graceYears: 0,
  graceMonths: 0,
  repaymentMethod: 'EQUAL_INSTALLMENT',
  fees: 0,
  interestStages: [
    { startMonth: 1, endMonth: 240, annualRate: 2.1 }
  ]
});

const loans = ref<Loan[]>([
  {
    id: crypto.randomUUID(),
    name: '貸款 1',
    params: createDefaultParams(),
    schedule: [],
    fees: 0,
    hasCalculated: false,
    startMonthOffset: 1
  }
]);

const activeLoanIndex = ref(0);
const scrollContainer = ref<HTMLElement | null>(null);
const slideRefs = ref<HTMLElement[]>([]);
const sliderHeight = ref<string>('auto');
let resizeObserver: ResizeObserver | null = null;

const addLoan = () => {
  const newLoan: Loan = {
    id: crypto.randomUUID(),
    name: `貸款 ${loans.value.length + 1}`,
    params: createDefaultParams(),
    schedule: [],
    fees: 0,
    hasCalculated: false,
    startMonthOffset: 1
  };
  loans.value.push(newLoan);
  
  // Navigate to new loan
  nextTick(() => {
    activeLoanIndex.value = loans.value.length - 1;
    scrollToActive();
  });
};

const deleteLoan = (index: number) => {
  if (loans.value.length <= 1) return;
  loans.value.splice(index, 1);
  if (activeLoanIndex.value >= loans.value.length) {
    activeLoanIndex.value = loans.value.length - 1;
  }
  nextTick(() => {
    scrollToActive();
  });
};

const handleCalculate = (params: LoanParams) => {
  const currentLoan = loans.value[activeLoanIndex.value];
  currentLoan.schedule = calculate(params);
  currentLoan.params = JSON.parse(JSON.stringify(params));
  currentLoan.fees = params.fees;
  currentLoan.hasCalculated = true;
};

const scrollToActive = () => {
  if (scrollContainer.value) {
    scrollContainer.value.scrollTo({
      left: activeLoanIndex.value * scrollContainer.value.clientWidth,
      behavior: 'smooth'
    });
  }
};

const scrollPrev = () => {
  if (activeLoanIndex.value > 0) {
    activeLoanIndex.value--;
    scrollToActive();
  }
};

const scrollNext = () => {
  if (activeLoanIndex.value < loans.value.length - 1) {
    activeLoanIndex.value++;
    scrollToActive();
  }
};

// Setup height observer to prevent blank space
const setupHeightObserver = () => {
  if (resizeObserver) {
    resizeObserver.disconnect();
  }
  
  nextTick(() => {
    const el = slideRefs.value[activeLoanIndex.value];
    if (el) {
      sliderHeight.value = `${el.offsetHeight}px`;
      resizeObserver = new ResizeObserver(() => {
        sliderHeight.value = `${el.offsetHeight}px`;
      });
      resizeObserver.observe(el);
    }
  });
};

watch(activeLoanIndex, setupHeightObserver);
watch(() => loans.value, setupHeightObserver, { deep: true });

onMounted(() => {
  setupHeightObserver();
  window.addEventListener('resize', scrollToActive);
});

onUnmounted(() => {
  if (resizeObserver) {
    resizeObserver.disconnect();
  }
  window.removeEventListener('resize', scrollToActive);
});

// Rename Modal
const isRenameModalVisible = ref(false);
const editingLoanName = ref('');
const editingLoanIndex = ref(-1);

const openRenameModal = (index: number) => {
  editingLoanIndex.value = index;
  editingLoanName.value = loans.value[index].name;
  isRenameModalVisible.value = true;
};

const handleRename = () => {
  if (editingLoanName.value.trim()) {
    loans.value[editingLoanIndex.value].name = editingLoanName.value.trim();
  }
  isRenameModalVisible.value = false;
};

// Summary Modal
const isSummaryModalVisible = ref(false);
const summaryColumns = computed(() => {
  const cols = [
    { title: '期數', dataIndex: 'period', key: 'period', align: 'center', width: 80, fixed: 'left' }
  ];
  
  loans.value.forEach((loan, idx) => {
    cols.push({
      title: `${loan.name} (月付)`,
      dataIndex: `loan_${idx}`,
      key: `loan_${idx}`,
      align: 'center'
    } as any);
  });

  cols.push({
    title: '還款總和',
    dataIndex: 'total',
    key: 'total',
    align: 'center'
  } as any);

  return cols;
});

const summaryDataSource = computed(() => {
  if (!loans.value.some(l => l.hasCalculated)) return [];

  const maxPeriod = Math.max(...loans.value.map(l => {
    if (!l.hasCalculated) return 0;
    return l.schedule.length + l.startMonthOffset - 1;
  }));

  const data = [];
  for (let p = 1; p <= maxPeriod; p++) {
    const row: any = { key: p, period: p };
    let rowTotal = 0;
    
    loans.value.forEach((loan, idx) => {
      if (loan.hasCalculated && p >= loan.startMonthOffset && p < loan.startMonthOffset + loan.schedule.length) {
        const amount = loan.schedule[p - loan.startMonthOffset].totalRepayment;
        row[`loan_${idx}`] = amount.toLocaleString();
        rowTotal += amount;
      } else {
        row[`loan_${idx}`] = '-';
      }
    });
    
    row.total = rowTotal.toLocaleString();
    data.push(row);
  }
  return data;
});

</script>

<template>
  <div class="min-h-screen bg-gray-100 py-12 px-4 sm:px-6 lg:px-8 flex flex-col items-center overflow-x-hidden">
    <div class="w-full max-w-4xl space-y-8">
      <header class="text-center w-full mb-6">
        <h1 class="text-4xl font-bold text-gray-900 mb-0 text-center">多筆貸款綜合試算器</h1>
        <p class="text-gray-500 mt-1">同時試算多筆貸款，掌握您的還款壓力</p>
      </header>

      <main class="w-full space-y-6">
        <!-- Shared Form -->
        <div class="relative">
          <LoanForm 
            :initial-params="loans[activeLoanIndex].params" 
            @calculate="handleCalculate" 
          />
          <div class="mt-4 flex justify-between items-center">
             <a-button type="dashed" @click="addLoan" class="flex items-center">
              <template #icon><PlusOutlined /></template>
              新增貸款
            </a-button>

            <a-button type="primary" ghost @click="isSummaryModalVisible = true" :disabled="!loans.some(l => l.hasCalculated)">
              <template #icon><TableOutlined /></template>
              查看還款總覽
            </a-button>
          </div>
        </div>

        <!-- Result Slider Container -->
        <div class="w-full relative mt-8">
          <!-- Left Navigation Button -->
          <div class="fixed left-4 md:left-8 top-1/2 -translate-y-1/2 z-50 transition-opacity duration-300" :class="activeLoanIndex === 0 ? 'opacity-50 pointer-events-none' : 'opacity-100'">
            <a-button shape="circle" size="large" @click="scrollPrev" class="shadow-lg bg-white/90 hover:bg-white backdrop-blur-sm border-gray-200">
              <template #icon><LeftOutlined /></template>
            </a-button>
          </div>

          <!-- Main Slider Area -->
          <div class="w-full overflow-hidden transition-all duration-300 rounded-lg" :style="{ height: sliderHeight }">
            <div 
              ref="scrollContainer"
              class="flex overflow-hidden items-start w-full h-full pb-4"
            >
              <div 
                v-for="(loan, index) in loans" 
                :key="loan.id"
                :ref="(el) => { if(el) slideRefs[index] = el as HTMLElement }"
                class="min-w-full"
              >
                <div v-if="loan.hasCalculated" class="bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col overflow-hidden mx-0">
                  <!-- Inline Header (Fixes Mobile Overlap) -->
                  <div class="flex flex-wrap justify-between items-center bg-blue-50/40 p-4 border-b border-gray-100">
                    <div class="text-xl font-bold text-gray-800">{{ loan.name }}</div>
                    <div class="flex gap-2 mt-2 sm:mt-0">
                      <a-button size="small" @click="openRenameModal(index)">
                        <template #icon><EditOutlined /></template>更名
                      </a-button>
                      <a-button size="small" danger @click="deleteLoan(index)" :disabled="loans.length <= 1">
                        <template #icon><DeleteOutlined /></template>刪除
                      </a-button>
                    </div>
                  </div>
                  
                  <!-- Result Component -->
                  <div class="p-0">
                    <LoanResult :schedule="loan.schedule" :fees="loan.fees" />
                  </div>
                </div>
                
                <div v-else class="h-64 flex flex-col items-center justify-center bg-white rounded-lg border-2 border-dashed border-gray-300 mx-0">
                  <p class="text-gray-400 mb-2 font-medium">{{ loan.name }} 尚未計算</p>
                  <p class="text-sm text-gray-300">請在上方輸入條件後點擊「開始試算」</p>
                  <a-button v-if="loans.length > 1" size="small" danger class="mt-4" @click="deleteLoan(index)">
                    刪除此貸款
                  </a-button>
                </div>
              </div>
            </div>
          </div>

          <!-- Right Navigation Button -->
          <div class="fixed right-4 md:right-8 top-1/2 -translate-y-1/2 z-50 transition-opacity duration-300" :class="activeLoanIndex === loans.length - 1 ? 'opacity-50 pointer-events-none' : 'opacity-100'">
            <a-button shape="circle" size="large" @click="scrollNext" class="shadow-lg bg-white/90 hover:bg-white backdrop-blur-sm border-gray-200">
              <template #icon><RightOutlined /></template>
            </a-button>
          </div>
        </div>

        <!-- Pagination Dots -->
        <div class="flex justify-center gap-2 mt-2">
          <div 
            v-for="(_, index) in loans" 
            :key="index"
            class="w-2 h-2 rounded-full transition-all duration-300"
            :class="index === activeLoanIndex ? 'bg-blue-500 w-4' : 'bg-gray-300'"
          ></div>
        </div>
      </main>

      <footer class="text-center text-gray-400 text-sm w-full pt-8">
        <p>© 2024 貸款試算工具 - 僅供參考，實際還款金額以銀行合約為準</p>
      </footer>
    </div>

    <!-- Rename Modal -->
    <a-modal
      v-model:open="isRenameModalVisible"
      title="變更貸款名稱"
      @ok="handleRename"
    >
      <a-input v-model:value="editingLoanName" placeholder="請輸入貸款名稱" @pressEnter="handleRename" />
    </a-modal>

    <!-- Summary Modal -->
    <a-modal
      v-model:open="isSummaryModalVisible"
      title="還款總覽"
      width="95%"
      :footer="null"
      centered
      class="summary-modal"
      :bodyStyle="{ padding: '0', display: 'flex', flexDirection: 'column', height: '85vh' }"
    >
      <div class="flex flex-col h-full gap-0 bg-gray-50">
        <!-- Start Period Inputs -->
        <div class="p-4 flex-shrink-0 border-b border-gray-200">
          <h3 class="text-sm font-medium text-gray-700 mb-3">設定各筆貸款開始期數：</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <div v-for="loan in loans" :key="loan.id" class="flex flex-col gap-1">
              <span class="text-xs text-gray-500 truncate">{{ loan.name }}</span>
              <a-input-number 
                v-model:value="loan.startMonthOffset" 
                :min="1" 
                class="w-full"
                placeholder="開始期數"
                addon-before="第"
                addon-after="期開始"
              />
            </div>
          </div>
        </div>

        <!-- Summary Table (Always Sticky Header, No Pagination) -->
        <div class="flex-1 min-h-0 bg-white overflow-hidden relative">
          <div class="w-full h-full overflow-x-hidden">
            <a-table 
              :columns="summaryColumns" 
              :data-source="summaryDataSource" 
              :pagination="false"
              bordered
              size="middle"
              :scroll="{ x: 'max-content', y: 'calc(85vh - 180px)' }"
              class="summary-table h-full"
            />
          </div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<style>
@import './style.css';

.summary-table th, 
.summary-table td {
  text-align: center !important;
  white-space: nowrap; /* Forces dynamic fit-content sizing */
}

/* Ensure Ant Design table body takes remaining height and scrolls */
.summary-table .ant-table-wrapper,
.summary-table .ant-spin-nested-loading,
.summary-table .ant-spin-container,
.summary-table .ant-table,
.summary-table .ant-table-container {
  height: 100%;
}

.summary-modal .ant-modal-content {
  height: 95vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.summary-modal .ant-modal-body {
  flex: 1;
  overflow: hidden;
  overscroll-behavior-x: none;
}

/* Prevent horizontal scroll on the entire body due to absolute positioned buttons */
:root {
  overflow-x: hidden;
  overscroll-behavior-x: none;
}
</style>