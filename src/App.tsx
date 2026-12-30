import { useMemo, useRef, useState } from 'react';
import { WeeklyBudgetSheet } from './components/budget/WeeklyBudgetSheet';
import { EnvelopeDetailSheet } from './components/envelopes/EnvelopeDetailSheet';
import { EnvelopeFormSheet } from './components/envelopes/EnvelopeFormSheet';
import { AppShell } from './components/layout/AppShell';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { PaymentConfirmSheet } from './components/spend/PaymentConfirmSheet';
import { QrScannerSheet } from './components/spend/QrScannerSheet';
import { ScannedEnvelopePickerSheet } from './components/spend/ScannedEnvelopePickerSheet';
import { SpendSheet } from './components/spend/SpendSheet';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { ToastStack } from './components/ui/Toast';
import { ActivityView } from './components/views/ActivityView';
import { EnvelopesView } from './components/views/EnvelopesView';
import { HomeView } from './components/views/HomeView';
import { SettingsView } from './components/views/SettingsView';
import { useAppStore } from './hooks/useAppStore';
import { Envelope, NavTab } from './types';
import { ParsedUpiQr } from './utils/upi';

export function App() {
  const store = useAppStore();
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [detailEnvelopeId, setDetailEnvelopeId] = useState<string | null>(null);
  const [spendEnvelopeId, setSpendEnvelopeId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [budgetSheetOpen, setBudgetSheetOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [pendingScanForPicker, setPendingScanForPicker] = useState<ParsedUpiQr | null>(null);
  const [scannedQr, setScannedQr] = useState<{ data: ParsedUpiQr; id: number } | null>(null);
  const scanCounterRef = useRef(0);
  const [editingEnvelope, setEditingEnvelope] = useState<Envelope | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const detailMetrics = detailEnvelopeId ? store.metricsById.get(detailEnvelopeId) ?? null : null;
  const spendMetrics = spendEnvelopeId ? store.metricsById.get(spendEnvelopeId) ?? null : null;

  const detailTransactions = useMemo(() => {
    if (!detailEnvelopeId) return [];
    return store.transactionsByEnvelope.get(detailEnvelopeId) ?? [];
  }, [detailEnvelopeId, store.transactionsByEnvelope]);

  const deleteTarget = useMemo(() => {
    if (!deleteTargetId) return null;
    const metrics = store.metricsById.get(deleteTargetId);
    if (!metrics) return null;
    const txCount = (store.transactionsByEnvelope.get(deleteTargetId) ?? []).length;
    return { envelope: metrics.envelope, txCount };
  }, [deleteTargetId, store.metricsById, store.transactionsByEnvelope]);

  const openCreateEnvelope = () => {
    setEditingEnvelope(null);
    setFormOpen(true);
  };

  const openEditEnvelope = (envelopeId: string) => {
    const metrics = store.metricsById.get(envelopeId);
    if (!metrics) return;
    setDetailEnvelopeId(null);
    setEditingEnvelope(metrics.envelope);
    setFormOpen(true);
  };

  const openSpendFlow = (envelopeId: string) => {
    const metrics = store.metricsById.get(envelopeId);
    if (!metrics || metrics.status === 'empty') return;
    setDetailEnvelopeId(null);
    setScannedQr(null);
    setSpendEnvelopeId(envelopeId);
  };

  const handleQrScanned = (data: ParsedUpiQr) => {
    setScannerOpen(false);
    scanCounterRef.current += 1;
    const payload = { data, id: scanCounterRef.current };

    if (spendEnvelopeId) {
      // Launched from inside SpendSheet — prefill right back into that envelope
      setScannedQr(payload);
      return;
    }

    // Launched globally from Home — let user pick which envelope to spend from
    setScannedQr(payload);
    setPendingScanForPicker(data);
  };

  const handleSelectEnvelopeForScan = (envelopeId: string) => {
    const metrics = store.metricsById.get(envelopeId);
    if (!metrics || metrics.status === 'empty') return;
    setPendingScanForPicker(null);
    setSpendEnvelopeId(envelopeId);
  };

  const requestDeleteEnvelope = (envelopeId: string) => {
    setDeleteTargetId(envelopeId);
  };

  const confirmDeleteEnvelope = () => {
    if (!deleteTargetId) return;
    if (detailEnvelopeId === deleteTargetId) setDetailEnvelopeId(null);
    if (spendEnvelopeId === deleteTargetId) setSpendEnvelopeId(null);
    store.deleteEnvelope(deleteTargetId);
    setDeleteTargetId(null);
  };

  if (!store.state.onboardingComplete) {
    return (
      <>
        <ToastStack toasts={store.toasts} onDismiss={store.dismissToast} />
        <OnboardingFlow onComplete={store.completeOnboarding} />
      </>
    );
  }

  return (
    <>
      <ToastStack toasts={store.toasts} onDismiss={store.dismissToast} />

      <AppShell
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onQuickCreate={openCreateEnvelope}
      >
        {activeTab === 'home' && (
          <HomeView
            now={store.now}
            summary={store.summary}
            envelopeMetrics={store.envelopeMetrics}
            carryOverEnabled={store.state.settings.carryOver}
            onOpenEnvelope={setDetailEnvelopeId}
            onCreateEnvelope={openCreateEnvelope}
            onEditWeeklyBudget={() => setBudgetSheetOpen(true)}
            onScanToPay={() => setScannerOpen(true)}
            onLoadDemo={store.loadDemoData}
          />
        )}

        {activeTab === 'activity' && (
          <ActivityView
            transactions={store.state.transactions}
            envelopes={store.state.envelopes}
            now={store.now}
          />
        )}

        {activeTab === 'envelopes' && (
          <EnvelopesView
            envelopeMetrics={store.envelopeMetrics}
            totalWeeklyBudget={store.summary.totalWeeklyBudget}
            weeklyBudgetTarget={store.summary.weeklyBudgetTarget}
            unallocatedBudget={store.summary.unallocatedBudget}
            onCreate={openCreateEnvelope}
            onEdit={openEditEnvelope}
            onDelete={requestDeleteEnvelope}
            onSpend={openSpendFlow}
            onOpenDetail={setDetailEnvelopeId}
            onEditWeeklyBudget={() => setBudgetSheetOpen(true)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={store.state.settings}
            totalWeeklyBudget={store.summary.totalWeeklyBudget}
            envelopeCount={store.state.envelopes.length}
            transactionCount={store.state.transactions.length}
            onUpdateSettings={store.updateSettings}
            onEditWeeklyBudget={() => setBudgetSheetOpen(true)}
            onExportData={store.exportData}
            onLoadDemo={store.loadDemoData}
            onResetAll={store.resetAllData}
            onShowToast={store.pushToast}
          />
        )}
      </AppShell>

      {/* Envelope Detail Sheet */}
      <EnvelopeDetailSheet
        open={Boolean(detailMetrics)}
        metrics={detailMetrics}
        transactions={detailTransactions}
        onClose={() => setDetailEnvelopeId(null)}
        onSpend={openSpendFlow}
        onEdit={openEditEnvelope}
        onDelete={requestDeleteEnvelope}
      />

      {/* Create / Edit Envelope Sheet */}
      <EnvelopeFormSheet
        open={formOpen}
        editingEnvelope={editingEnvelope}
        onClose={() => {
          setFormOpen(false);
          setEditingEnvelope(null);
        }}
        onSubmit={(data) => {
          if (editingEnvelope) {
            store.updateEnvelope(editingEnvelope.id, data);
          } else {
            store.createEnvelope(data);
          }
        }}
      />

      {/* Spend Money Sheet */}
      <SpendSheet
        open={Boolean(spendMetrics) && !scannerOpen}
        metrics={spendMetrics}
        settings={store.state.settings}
        scannedQr={scannedQr}
        onClose={() => {
          setSpendEnvelopeId(null);
          setScannedQr(null);
        }}
        onOpenScanner={() => setScannerOpen(true)}
        onSaveDefaultUpi={(upiId, payeeName) =>
          store.updateSettings({ defaultUpiId: upiId, defaultPayeeName: payeeName })
        }
        onLaunchUpi={({ amount, note, upiId, payeeName }) => {
          if (!spendMetrics) return;
          store.launchUpiPayment({
            envelope: spendMetrics.envelope,
            amount,
            note,
            upiId,
            payeeName,
          });
        }}
        onRecordManual={({ amount, note }) => {
          if (!spendMetrics) return;
          store.recordPaymentDirectly({
            envelope: spendMetrics.envelope,
            amount,
            note,
          });
        }}
      />

      {/* UPI QR Code Scanner Sheet */}
      <QrScannerSheet
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={handleQrScanned}
      />

      {/* Pick Envelope after scanning QR from Home */}
      <ScannedEnvelopePickerSheet
        open={Boolean(pendingScanForPicker)}
        scannedQr={pendingScanForPicker}
        envelopeMetrics={store.envelopeMetrics}
        onClose={() => {
          setPendingScanForPicker(null);
          setScannedQr(null);
        }}
        onSelectEnvelope={handleSelectEnvelopeForScan}
      />

      {/* Post-UPI Confirmation & Success Sheet */}
      <PaymentConfirmSheet
        open={
          store.showConfirmPayment &&
          Boolean(store.state.pendingPayment || store.lastCompletedTx)
        }
        pendingPayment={store.state.pendingPayment}
        completedInfo={store.lastCompletedTx}
        onConfirm={store.confirmPendingPayment}
        onCancel={store.cancelPendingPayment}
        onDone={store.closeConfirmPaymentSheet}
      />

      {/* Weekly Budget Editor Sheet */}
      <WeeklyBudgetSheet
        open={budgetSheetOpen}
        envelopes={store.state.envelopes}
        allocatedTotal={store.summary.totalWeeklyBudget}
        currentTarget={store.state.settings.weeklyBudgetTarget}
        onClose={() => setBudgetSheetOpen(false)}
        onSave={store.setWeeklyBudget}
      />

      {/* Delete Envelope Confirmation (preserves history) */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDeleteEnvelope}
        destructive
        title={deleteTarget ? `Delete "${deleteTarget.envelope.name}"?` : 'Delete envelope?'}
        description={
          deleteTarget && deleteTarget.txCount > 0
            ? `This envelope has ${deleteTarget.txCount} ${
                deleteTarget.txCount === 1 ? 'transaction' : 'transactions'
              }. Deleting the envelope removes it from your weekly budget, while keeping all past transactions safely in Activity.`
            : 'This envelope will be removed from your weekly budget.'
        }
        confirmLabel="Delete envelope"
      />
    </>
  );
}

export default App;
