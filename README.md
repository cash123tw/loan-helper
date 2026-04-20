# Loan Helper 貸款試算小幫手

這是一個使用 Vue 3 + TypeScript 建立的貸款試算網頁應用程式。旨在提供使用者一個簡單、快速的方式來計算房屋貸款或一般貸款的每月還款金額及相關明細。

## 專案技術棧

- **前端框架**: [Vue 3](https://vuejs.org/) (Composition API)
- **建置工具**: [Vite](https://vitejs.dev/)
- **型別檢查**: [TypeScript](https://www.typescriptlang.org/)
- **UI 元件庫**: [Ant Design Vue](https://www.antdv.com/)
- **CSS 框架**: [Tailwind CSS](https://tailwindcss.com/)

## 主要功能

- **貸款表單輸入**：支援輸入貸款金額、年利率、貸款期數等參數。
- **即時試算結果**：利用內建的計算邏輯（`useLoanCalculator`）快速呈現每月應繳金額、總利息等試算結果。
- **響應式設計**：支援桌機與行動裝置的友善瀏覽體驗。

## 本地開發指南

1. **安裝依賴套件**:
   ```bash
   npm install
   ```

2. **啟動開發伺服器**:
   ```bash
   npm run dev
   ```

3. **建置正式環境檔案**:
   ```bash
   npm run build
   ```

## 部署說明

本專案已設定 GitHub Actions 工作流 (`.github/workflows/deploy.yml`)。
只要將程式碼推送到 GitHub 儲存庫的 `main` 分支，系統便會自動觸發工作流，將專案編譯並部署至 **GitHub Pages** 上。
